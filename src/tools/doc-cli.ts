#!/usr/bin/env node
/**
 * 文档 CLI 工具
 * 为 AI 提供类似文件系统的接口来操作数据库中的文档
 *
 * 使用方式：
 *   node src/tools/doc-cli.ts list [knowledgeBaseId]
 *   node src/tools/doc-cli.ts tree [knowledgeBaseId]
 *   node src/tools/doc-cli.ts search <query>
 *   node src/tools/doc-cli.ts read <docId>
 *   node src/tools/doc-cli.ts write <docId> <content>
 *   node src/tools/doc-cli.ts create <title> [parentId] [knowledgeBaseId]
 *   node src/tools/doc-cli.ts export <outputDir> [knowledgeBaseId]
 *   node src/tools/doc-cli.ts sync <inputDir>
 */

import {
  queryDocuments,
  queryDocumentById,
  insertDocument,
  updateDocument,
  type DbDocument
} from '../core/data/db/document-repository';
import * as fs from 'fs/promises';
import * as path from 'path';

// ============ 工具函数 ============

/**
 * 清理文件名
 */
function sanitizeFileName(title: string): string {
  return title
    .replace(/[/\\?%*:|"<>]/g, '-')
    .replace(/\s+/g, '-')
    .substring(0, 50);
}

/**
 * 将文档转换为 Markdown 格式
 */
function toMarkdown(doc: DbDocument): string {
  const frontmatter = {
    id: doc.id,
    title: doc.title,
    knowledge_base_id: doc.knowledge_base_id,
    parent_id: doc.parent_id || null,
    sort: doc.sort,
    document_status: doc.document_status,
    created: doc.create_time,
    updated: doc.update_time,
    word_count: doc.word_count
  };

  const yaml = Object.entries(frontmatter)
    .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
    .join('\n');

  const content = doc.content_md || doc.content || '';

  return `---\n${yaml}\n---\n\n${content}`;
}

/**
 * 从 Markdown 解析文档
 */
function fromMarkdown(content: string): { frontmatter: any; body: string } {
  const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) {
    return { frontmatter: {}, body: content };
  }

  const frontmatter: any = {};
  match[1].split('\n').forEach(line => {
    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) return;

    const key = line.substring(0, colonIndex).trim();
    const value = line.substring(colonIndex + 1).trim();

    try {
      frontmatter[key] = JSON.parse(value);
    } catch {
      frontmatter[key] = value;
    }
  });

  return { frontmatter, body: match[2].trim() };
}

/**
 * 计算文档层级深度
 */
async function getDocumentLevel(doc: DbDocument): Promise<number> {
  let level = 0;
  let currentParentId = doc.parent_id;

  while (currentParentId) {
    level++;
    const parent = await queryDocumentById(currentParentId);
    if (!parent) break;
    currentParentId = parent.parent_id;
  }

  return level;
}

/**
 * 构建树形结构
 */
async function buildTree(
  docs: DbDocument[],
  parentId: string | null = null,
  level: number = 0
): Promise<string> {
  const children = docs.filter(doc => doc.parent_id === parentId);
  let output = '';

  for (const doc of children) {
    const indent = '  '.repeat(level);
    const fileName = `${doc.id}-${sanitizeFileName(doc.title)}.md`;
    output += `${indent}${fileName}\n`;

    // 递归处理子文档
    const subTree = await buildTree(docs, doc.id, level + 1);
    output += subTree;
  }

  return output;
}

// ============ 命令实现 ============

/**
 * 列出所有文档（扁平列表）
 */
async function cmdList(knowledgeBaseId?: string): Promise<void> {
  const docs = await queryDocuments({
    knowledgeBaseId,
    deleted: false
  });

  for (const doc of docs) {
    const level = await getDocumentLevel(doc);
    const indent = '  '.repeat(level);
    const fileName = `${doc.id}-${sanitizeFileName(doc.title)}.md`;
    console.log(`${indent}${fileName}`);
  }
}

/**
 * 显示树形结构
 */
async function cmdTree(knowledgeBaseId?: string): Promise<void> {
  const docs = await queryDocuments({
    knowledgeBaseId,
    deleted: false
  });

  const tree = await buildTree(docs);
  console.log(tree);
}

/**
 * 搜索文档
 */
async function cmdSearch(query: string): Promise<void> {
  const docs = await queryDocuments({ deleted: false });

  const results = docs.filter(doc =>
    doc.title.toLowerCase().includes(query.toLowerCase()) ||
    (doc.content && doc.content.toLowerCase().includes(query.toLowerCase())) ||
    (doc.content_md && doc.content_md.toLowerCase().includes(query.toLowerCase()))
  );

  for (const doc of results) {
    const fileName = `${doc.id}-${sanitizeFileName(doc.title)}.md`;
    console.log(fileName);
  }
}

/**
 * 读取文档内容
 */
async function cmdRead(docId: string): Promise<void> {
  const doc = await queryDocumentById(docId);

  if (!doc) {
    console.error(`Error: Document ${docId} not found`);
    process.exit(1);
  }

  const markdown = toMarkdown(doc);
  console.log(markdown);
}

/**
 * 写入/更新文档内容
 */
async function cmdWrite(docId: string, content: string): Promise<void> {
  const doc = await queryDocumentById(docId);

  if (!doc) {
    console.error(`Error: Document ${docId} not found`);
    process.exit(1);
  }

  const { frontmatter, body } = fromMarkdown(content);

  await updateDocument(docId, {
    title: frontmatter.title || doc.title,
    contentMd: body,
    content: body,
    wordCount: body.length,
    documentStatus: frontmatter.document_status
  });

  console.log(`Document ${docId} updated successfully`);
}

/**
 * 创建新文档
 */
async function cmdCreate(
  title: string,
  parentId?: string,
  knowledgeBaseId?: string
): Promise<void> {
  const docId = await insertDocument({
    title,
    parentId: parentId || null,
    knowledgeBaseId: knowledgeBaseId || '',
    content: '',
    contentMd: ''
  });

  console.log(`Document created: ${docId}-${sanitizeFileName(title)}.md`);
  console.log(`ID: ${docId}`);
}

/**
 * 导出文档到文件系统
 */
async function cmdExport(outputDir: string, knowledgeBaseId?: string): Promise<void> {
  const docs = await queryDocuments({
    knowledgeBaseId,
    deleted: false
  });

  // 创建输出目录
  await fs.mkdir(outputDir, { recursive: true });

  let exportedCount = 0;

  for (const doc of docs) {
    // 确定文件路径
    let filePath: string;
    const fileName = `${doc.id}-${sanitizeFileName(doc.title)}.md`;

    if (!doc.parent_id) {
      // 顶层文档
      filePath = path.join(outputDir, fileName);
    } else {
      // 子文档：放在父文档的文件夹里
      const parent = await queryDocumentById(doc.parent_id);
      if (!parent) continue;

      const parentFolderName = `${parent.id}-${sanitizeFileName(parent.title)}`;
      const parentFolderPath = path.join(outputDir, parentFolderName);

      // 创建父文件夹
      await fs.mkdir(parentFolderPath, { recursive: true });

      filePath = path.join(parentFolderPath, fileName);
    }

    // 写入文件
    const markdown = toMarkdown(doc);
    await fs.writeFile(filePath, markdown, 'utf-8');
    exportedCount++;
  }

  console.log(`Exported ${exportedCount} documents to ${outputDir}`);
}

/**
 * 从文件系统同步文档
 */
async function cmdSync(inputDir: string): Promise<void> {
  // 递归读取所有 .md 文件
  async function readMdFiles(dir: string): Promise<string[]> {
    const files: string[] = [];
    const entries = await fs.readdir(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        const subFiles = await readMdFiles(fullPath);
        files.push(...subFiles);
      } else if (entry.isFile() && entry.name.endsWith('.md')) {
        files.push(fullPath);
      }
    }

    return files;
  }

  const files = await readMdFiles(inputDir);
  let syncedCount = 0;

  for (const file of files) {
    const content = await fs.readFile(file, 'utf-8');
    const { frontmatter, body } = fromMarkdown(content);

    if (!frontmatter.id) {
      console.warn(`Skipping ${file}: no id in frontmatter`);
      continue;
    }

    // 更新文档
    await updateDocument(frontmatter.id, {
      title: frontmatter.title,
      contentMd: body,
      content: body,
      wordCount: body.length
    });

    syncedCount++;
  }

  console.log(`Synced ${syncedCount} documents from ${inputDir}`);
}

// ============ 主程序 ============

async function main() {
  const command = process.argv[2];
  const args = process.argv.slice(3);

  if (!command) {
    console.log(`
文档 CLI 工具 - 为 AI 提供类似文件系统的接口

使用方式：
  node src/tools/doc-cli.ts list [knowledgeBaseId]
    列出所有文档（带缩进显示层级）

  node src/tools/doc-cli.ts tree [knowledgeBaseId]
    显示树形结构

  node src/tools/doc-cli.ts search <query>
    搜索文档（按标题和内容）

  node src/tools/doc-cli.ts read <docId>
    读取文档内容（Markdown 格式）

  node src/tools/doc-cli.ts write <docId> <content>
    更新文档内容（content 可以是文件路径或直接内容）

  node src/tools/doc-cli.ts create <title> [parentId] [knowledgeBaseId]
    创建新文档

  node src/tools/doc-cli.ts export <outputDir> [knowledgeBaseId]
    导出文档到文件系统

  node src/tools/doc-cli.ts sync <inputDir>
    从文件系统同步文档回数据库

示例：
  node src/tools/doc-cli.ts list
  node src/tools/doc-cli.ts search "产品设计"
  node src/tools/doc-cli.ts read doc-001
  node src/tools/doc-cli.ts create "新文档" doc-001 kb-001
  node src/tools/doc-cli.ts export /tmp/docs
  node src/tools/doc-cli.ts sync /tmp/docs
`);
    process.exit(0);
  }

  try {
    switch (command) {
      case 'list':
        await cmdList(args[0]);
        break;

      case 'tree':
        await cmdTree(args[0]);
        break;

      case 'search':
        if (!args[0]) {
          console.error('Error: search query required');
          process.exit(1);
        }
        await cmdSearch(args[0]);
        break;

      case 'read':
        if (!args[0]) {
          console.error('Error: document ID required');
          process.exit(1);
        }
        await cmdRead(args[0]);
        break;

      case 'write':
        if (!args[0] || !args[1]) {
          console.error('Error: document ID and content required');
          process.exit(1);
        }
        // 如果 args[1] 是文件路径，读取文件内容
        let content = args[1];
        try {
          const stats = await fs.stat(content);
          if (stats.isFile()) {
            content = await fs.readFile(content, 'utf-8');
          }
        } catch {
          // 不是文件路径，直接使用内容
        }
        await cmdWrite(args[0], content);
        break;

      case 'create':
        if (!args[0]) {
          console.error('Error: title required');
          process.exit(1);
        }
        await cmdCreate(args[0], args[1], args[2]);
        break;

      case 'export':
        if (!args[0]) {
          console.error('Error: output directory required');
          process.exit(1);
        }
        await cmdExport(args[0], args[1]);
        break;

      case 'sync':
        if (!args[0]) {
          console.error('Error: input directory required');
          process.exit(1);
        }
        await cmdSync(args[0]);
        break;

      default:
        console.error(`Error: Unknown command '${command}'`);
        process.exit(1);
    }
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

// 运行主程序
main();

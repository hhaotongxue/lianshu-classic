/**
 * 文件系统操作工具
 * 负责读写 Markdown 文件和 meta.json
 */

import { readTextFile, writeTextFile, exists, mkdir, readDir } from '@tauri-apps/plugin-fs';
import { join } from '@tauri-apps/api/path';
import * as yaml from 'js-yaml';

// ============ 类型定义 ============

export interface Frontmatter {
  id: string;
  title: string;
  knowledge_base_id: string;
  parent_id?: string | null;
  document_status: string;
  word_count: number;
  sort: number;
  create_time: string;
  update_time: string;
  cultivate_type?: string | null;
  cover?: string | null;
  summary?: string | null;
  deleted?: number;
  delete_time?: string | null;
}

export interface MetaJson {
  id: string;
  name: string;
  description?: string;
  cover?: string;
  knowledge_base_status: string;
  sort: number;
  frequent: number;
  create_time: string;
  update_time: string;
}

// ============ Frontmatter 操作 ============

/**
 * 解析 Markdown 文件，提取 frontmatter 和内容
 */
export function parseMarkdown(content: string): { frontmatter: Frontmatter; markdown: string } {
  const lines = content.split('\n');

  if (lines[0] !== '---') {
    throw new Error('Invalid frontmatter: missing opening ---');
  }

  const endIndex = lines.slice(1).findIndex(line => line === '---');
  if (endIndex === -1) {
    throw new Error('Invalid frontmatter: missing closing ---');
  }

  const frontmatterLines = lines.slice(1, endIndex + 1);
  const markdownLines = lines.slice(endIndex + 2);

  const frontmatter = yaml.load(frontmatterLines.join('\n')) as Frontmatter;
  const markdown = markdownLines.join('\n').trim();

  return { frontmatter, markdown };
}

/**
 * 生成带 frontmatter 的 Markdown 内容
 */
export function stringifyMarkdown(frontmatter: Frontmatter, markdown: string): string {
  const yamlContent = yaml.dump(frontmatter, {
    lineWidth: -1,  // 不自动换行
    noRefs: true,   // 不使用引用
  });

  return `---\n${yamlContent}---\n\n${markdown}`;
}

// ============ 文件路径操作 ============

/**
 * 获取工作空间根目录
 * dev 环境使用 dev-workspace，生产环境使用 workspace
 */
export async function getWorkspaceRoot(): Promise<string> {
  const { appDataDir } = await import('@tauri-apps/api/path');
  const appData = await appDataDir();

  // 根据环境区分目录
  const isDev = import.meta.env.DEV;
  const workspaceName = isDev ? 'dev-workspace' : 'workspace';

  return await join(appData, workspaceName);
}

/**
 * 将绝对路径转为相对于 workspace 的路径
 */
export async function toRelativePath(absolutePath: string): Promise<string> {
  const root = (await getWorkspaceRoot()).replace(/\\/g, '/').replace(/\/$/, '');
  const normalized = absolutePath.replace(/\\/g, '/');
  if (normalized.startsWith(root + '/')) {
    return normalized.slice(root.length + 1);
  }
  return absolutePath;
}

/**
 * 将相对路径转为绝对路径
 */
export async function toAbsolutePath(relativePath: string): Promise<string> {
  return await join(await getWorkspaceRoot(), relativePath);
}

/**
 * 获取知识库根目录
 */
export async function getKnowledgeBasesRoot(): Promise<string> {
  const workspace = await getWorkspaceRoot();
  return await join(workspace, 'knowledge-bases');
}

/**
 * 清理文件名中的非法字符
 */
export function sanitizeFileName(name: string): string {
  return name
    .replace(/[<>:"/\\|?*]/g, '-')  // 替换非法字符
    .replace(/\s+/g, '-')            // 空格替换为横线
    .replace(/-+/g, '-')             // 多个横线合并为一个
    .replace(/^-|-$/g, '')           // 去除首尾横线
    .slice(0, 100);                  // 限制长度
}

/**
 * 获取知识库目录路径（纯 ID）
 */
export async function getKnowledgeBasePath(kbId: string, _kbName?: string): Promise<string> {
  const kbRoot = await getKnowledgeBasesRoot();
  return await join(kbRoot, kbId);
}

/**
 * 获取文档文件路径（纯 ID）
 */
export async function getDocumentPath(kbId: string, _kbName: string, docId: string, _docTitle?: string): Promise<string> {
  const kbPath = await getKnowledgeBasePath(kbId);
  return await join(kbPath, `${docId}.md`);
}

/**
 * 通过 ID 查找文档文件
 */
export async function findDocumentPathById(kbId: string, _kbName: string, docId: string): Promise<string | null> {
  const kbPath = await getKnowledgeBasePath(kbId);
  const targetPath = await join(kbPath, `${docId}.md`);
  if (await exists(targetPath)) {
    return targetPath;
  }
  return null;
}

/**
 * 获取 meta.json 路径
 */
export async function getMetaJsonPath(kbId: string, _kbName?: string): Promise<string> {
  const kbPath = await getKnowledgeBasePath(kbId);
  return await join(kbPath, 'meta.json');
}

// ============ 文档文件操作 ============

/**
 * 读取文档文件
 */
export async function readDocumentFile(filePath: string): Promise<{ frontmatter: Frontmatter; markdown: string }> {
  const content = await readTextFile(filePath);
  return parseMarkdown(content);
}

/**
 * 写入文档文件
 */
export async function writeDocumentFile(
  filePath: string,
  frontmatter: Frontmatter,
  markdown: string
): Promise<void> {
  const content = stringifyMarkdown(frontmatter, markdown);
  await writeTextFile(filePath, content);
}

/**
 * 删除文档文件
 */
export async function deleteDocumentFile(filePath: string): Promise<void> {
  const { remove } = await import('@tauri-apps/plugin-fs');
  if (await exists(filePath)) {
    await remove(filePath);
  }
}

// ============ meta.json 操作 ============

/**
 * 读取 meta.json（不存在则返回空结构）
 */
export async function readMetaJson(metaPath: string): Promise<MetaJson> {
  if (!(await exists(metaPath))) {
    // meta.json 不存在，返回空结构
    return {
      id: '',
      name: '',
      knowledge_base_status: 'IN_PROGRESS',
      sort: 0,
      frequent: 1,
      create_time: new Date().toISOString(),
      update_time: new Date().toISOString(),
    };
  }
  const content = await readTextFile(metaPath);
  return JSON.parse(content);
}

/**
 * 写入 meta.json
 */
export async function writeMetaJson(metaPath: string, meta: MetaJson): Promise<void> {
  const content = JSON.stringify(meta, null, 2);
  await writeTextFile(metaPath, content);
}

// ============ 目录操作 ============

/**
 * 确保目录存在
 */
export async function ensureDir(dirPath: string): Promise<void> {
  if (!(await exists(dirPath))) {
    await mkdir(dirPath, { recursive: true });
  }
}

/**
 * 扫描知识库目录，读取所有文档
 */
export async function scanKnowledgeBase(kbPath: string): Promise<Frontmatter[]> {
  const entries = await readDir(kbPath);
  const documents: Frontmatter[] = [];

  for (const entry of entries) {
    if (entry.name.endsWith('.md') && !entry.name.startsWith('.')) {
      const filePath = await join(kbPath, entry.name);
      try {
        const { frontmatter } = await readDocumentFile(filePath);
        documents.push(frontmatter);
      } catch (error) {
        console.error(`Failed to read document: ${entry.name}`, error);
      }
    }
  }

  return documents;
}

/**
 * Skills 加载器
 * 负责从 ZIP 文件导入 Skills
 */

import AdmZip from 'adm-zip';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join, basename } from 'path';
import { getSkillsDir } from '../workspace/storage';
import type { SkillItem, SkillScope } from './types';

/**
 * 从 ZIP 文件导入 Skill
 * @param zipBuffer ZIP 文件的 Buffer
 * @param scope 作用域
 * @param projectPath 项目路径 (scope 为 'project' 时必需)
 * @returns 导入的 Skill 信息
 */
export function importSkillFromZip(
  zipBuffer: Buffer,
  scope: SkillScope,
  projectPath?: string
): SkillItem {
  const zip = new AdmZip(zipBuffer);
  const zipEntries = zip.getEntries();

  // 查找 SKILL.md 文件
  let skillMdEntry: AdmZip.IZipEntry | null = null;
  let skillFolderName = '';

  for (const entry of zipEntries) {
    if (entry.entryName.endsWith('SKILL.md') && !entry.isDirectory) {
      skillMdEntry = entry;
      // 获取文件夹名称 (SKILL.md 的父目录)
      const parts = entry.entryName.split('/');
      if (parts.length > 1) {
        skillFolderName = parts[parts.length - 2];
      } else {
        skillFolderName = 'imported-skill';
      }
      break;
    }
  }

  if (!skillMdEntry) {
    throw new Error('ZIP 文件中没有找到 SKILL.md 文件');
  }

  // 获取目标目录
  const skillsDir = getSkillsDir(scope, projectPath);
  const targetDir = join(skillsDir, skillFolderName);

  if (existsSync(targetDir)) {
    throw new Error(`Skill "${skillFolderName}" 已存在`);
  }

  // 创建目标目录
  mkdirSync(targetDir, { recursive: true });

  // 解压所有文件到目标目录
  // 找到 SKILL.md 所在的根目录
  const skillRootPrefix = skillMdEntry.entryName.substring(
    0,
    skillMdEntry.entryName.lastIndexOf('/')
  );

  for (const entry of zipEntries) {
    if (entry.isDirectory) continue;

    // 只解压 SKILL.md 所在目录及其子目录的文件
    if (entry.entryName.startsWith(skillRootPrefix)) {
      const relativePath = entry.entryName.substring(skillRootPrefix.length + 1);
      if (relativePath) {
        const targetPath = join(targetDir, relativePath);
        const targetDirPath = join(targetPath, '..');

        if (!existsSync(targetDirPath)) {
          mkdirSync(targetDirPath, { recursive: true });
        }

        writeFileSync(targetPath, entry.getData());
      }
    }
  }

  // 读取 SKILL.md 内容解析信息
  const skillMdContent = skillMdEntry.getData().toString('utf-8');
  const { frontmatter } = parseFrontmatter(skillMdContent);

  return {
    id: `${scope}-${skillFolderName}`,
    name: frontmatter.name || skillFolderName,
    description: frontmatter.description || '',
    version: frontmatter.version || '1.0.0',
    author: frontmatter.author,
    enabled: true,
    scope,
    path: join(targetDir, 'SKILL.md'),
    folderName: skillFolderName,
    createTime: Date.now()
  };
}

/**
 * 简单的 frontmatter 解析
 */
function parseFrontmatter(content: string): {
  frontmatter: Record<string, string>;
  body: string;
} {
  const frontmatterRegex = /^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/;
  const match = content.match(frontmatterRegex);

  if (!match) {
    return {
      frontmatter: {},
      body: content
    };
  }

  const frontmatterText = match[1];
  const body = match[2];
  const frontmatter: Record<string, string> = {};

  const lines = frontmatterText.split('\n');
  for (const line of lines) {
    const colonIndex = line.indexOf(':');
    if (colonIndex > 0) {
      const key = line.substring(0, colonIndex).trim();
      const value = line.substring(colonIndex + 1).trim();
      if (key && value) {
        frontmatter[key] = value;
      }
    }
  }

  return { frontmatter, body };
}
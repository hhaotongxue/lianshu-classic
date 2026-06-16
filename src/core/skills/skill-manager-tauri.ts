/**
 * Skills 管理器 (Tauri 版本)
 * 使用 Tauri API 进行文件系统操作
 */

import { join, basename } from '@tauri-apps/api/path';
import {
  exists,
  mkdir,
  readTextFile,
  writeTextFile,
  remove,
  readDir
} from '@tauri-apps/plugin-fs';
import { getSkillsDir } from '../workspace/storage';
import type {
  SkillItem,
  SkillDetail,
  SkillFrontmatter,
  CreateSkillParams,
  SkillScope
} from './types';

/**
 * 解析 SKILL.md 的 frontmatter
 */
function parseFrontmatter(content: string): { frontmatter: Partial<SkillFrontmatter>; body: string } {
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
  const frontmatter: Partial<SkillFrontmatter> = {};

  // 简单的 YAML 解析 (仅支持基本的 key: value 格式)
  const lines = frontmatterText.split('\n');
  for (const line of lines) {
    const colonIndex = line.indexOf(':');
    if (colonIndex > 0) {
      const key = line.substring(0, colonIndex).trim();
      const value = line.substring(colonIndex + 1).trim();
      if (key && value) {
        (frontmatter as any)[key] = value;
      }
    }
  }

  return { frontmatter, body };
}

/**
 * 生成 SKILL.md 内容
 */
function generateSkillContent(params: {
  name: string;
  description: string;
  version?: string;
  author?: string;
}): string {
  const { name, description, version = '1.0.0', author } = params;

  let frontmatter = `---
name: ${name}
description: ${description}
version: ${version}`;

  if (author) {
    frontmatter += `\nauthor: ${author}`;
  }

  frontmatter += `\n---\n\n`;

  const body = `# ${name}

${description}

## 使用方法

描述如何使用这个技能...

## 示例

\`\`\`
示例代码或命令
\`\`\`
`;

  return frontmatter + body;
}

/**
 * 验证 Skill 名称
 */
function validateSkillName(name: string): void {
  if (!name || name.trim().length === 0) {
    throw new Error('Skill 名称不能为空');
  }

  // 允许中文、英文、数字、连字符和下划线
  if (!/^[\u4e00-\u9fa5a-zA-Z0-9_-]+$/.test(name)) {
    throw new Error('Skill 名称只能包含中文、英文、数字、连字符和下划线');
  }
}

/**
 * 列出所有 Skills
 */
export async function listSkills(scope: SkillScope, projectPath?: string): Promise<SkillItem[]> {
  const skillsDir = await getSkillsDir(scope, projectPath);

  const dirExists = await exists(skillsDir);
  if (!dirExists) {
    return [];
  }

  const entries = await readDir(skillsDir);
  const skills: SkillItem[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory) continue;

    const folderName = entry.name;
    const skillPath = await join(skillsDir, folderName, 'SKILL.md');

    const skillExists = await exists(skillPath);
    if (!skillExists) continue;

    try {
      const content = await readTextFile(skillPath);
      const { frontmatter } = parseFrontmatter(content);

      const skill: SkillItem = {
        id: `${scope}-${folderName}`,
        name: frontmatter.name || folderName,
        description: frontmatter.description || '',
        version: frontmatter.version || '1.0.0',
        author: frontmatter.author,
        enabled: true,  // TODO: 从配置读取
        scope,
        path: skillPath,
        folderName,
        createTime: Date.now()  // Tauri 的 readDir 不返回创建时间
      };

      skills.push(skill);
    } catch (error) {
      console.error(`Failed to read skill ${folderName}:`, error);
    }
  }

  return skills.sort((a, b) => b.createTime - a.createTime);
}

/**
 * 获取 Skill 详情
 */
export async function getSkillDetail(
  folderName: string,
  scope: SkillScope,
  projectPath?: string
): Promise<SkillDetail | null> {
  const skillsDir = await getSkillsDir(scope, projectPath);
  const skillPath = await join(skillsDir, folderName, 'SKILL.md');

  const skillExists = await exists(skillPath);
  if (!skillExists) {
    return null;
  }

  try {
    const content = await readTextFile(skillPath);
    const { frontmatter, body } = parseFrontmatter(content);

    const skill: SkillDetail = {
      id: `${scope}-${folderName}`,
      name: frontmatter.name || folderName,
      description: frontmatter.description || '',
      version: frontmatter.version || '1.0.0',
      author: frontmatter.author,
      enabled: true,  // TODO: 从配置读取
      scope,
      path: skillPath,
      folderName,
      createTime: Date.now(),
      frontmatter: frontmatter as SkillFrontmatter,
      body
    };

    return skill;
  } catch (error) {
    console.error(`Failed to read skill detail ${folderName}:`, error);
    return null;
  }
}

/**
 * 创建新 Skill
 */
export async function createSkill(params: CreateSkillParams): Promise<SkillItem> {
  const { name, description, scope, projectPath, content } = params;

  validateSkillName(name);

  const skillsDir = await getSkillsDir(scope, projectPath);
  const folderName = name.toLowerCase().replace(/\s+/g, '-');
  const skillDir = await join(skillsDir, folderName);

  const dirExists = await exists(skillDir);
  if (dirExists) {
    throw new Error(`Skill "${name}" 已存在`);
  }

  await mkdir(skillDir, { recursive: true });

  const skillContent = content || generateSkillContent({
    name,
    description,
    version: '1.0.0'
  });

  const skillPath = await join(skillDir, 'SKILL.md');
  await writeTextFile(skillPath, skillContent);

  return {
    id: `${scope}-${folderName}`,
    name,
    description,
    version: '1.0.0',
    enabled: true,
    scope,
    path: skillPath,
    folderName,
    createTime: Date.now()
  };
}

/**
 * 更新 Skill 内容
 */
export async function updateSkillContent(
  folderName: string,
  content: string,
  scope: SkillScope,
  projectPath?: string
): Promise<SkillItem> {
  const skillsDir = await getSkillsDir(scope, projectPath);
  const skillPath = await join(skillsDir, folderName, 'SKILL.md');

  const skillExists = await exists(skillPath);
  if (!skillExists) {
    throw new Error('Skill 不存在');
  }

  await writeTextFile(skillPath, content);

  const { frontmatter } = parseFrontmatter(content);

  return {
    id: `${scope}-${folderName}`,
    name: frontmatter.name || folderName,
    description: frontmatter.description || '',
    version: frontmatter.version || '1.0.0',
    author: frontmatter.author,
    enabled: true,
    scope,
    path: skillPath,
    folderName,
    createTime: Date.now()
  };
}

/**
 * 删除 Skill
 */
export async function deleteSkill(
  folderName: string,
  scope: SkillScope,
  projectPath?: string
): Promise<void> {
  const skillsDir = await getSkillsDir(scope, projectPath);
  const skillDir = await join(skillsDir, folderName);

  const dirExists = await exists(skillDir);
  if (!dirExists) {
    throw new Error('Skill 不存在');
  }

  await remove(skillDir, { recursive: true });
}
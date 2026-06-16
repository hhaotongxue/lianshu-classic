/**
 * Skills 管理器
 * 负责 Skills 的 CRUD 操作
 */

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
  rmSync,
  statSync,
  cpSync
} from 'fs';
import { join, basename } from 'path';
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
export function listSkills(scope: SkillScope, projectPath?: string): SkillItem[] {
  const skillsDir = getSkillsDir(scope, projectPath);

  if (!existsSync(skillsDir)) {
    return [];
  }

  const folders = readdirSync(skillsDir).filter(name => {
    const fullPath = join(skillsDir, name);
    return statSync(fullPath).isDirectory();
  });

  const skills: SkillItem[] = [];

  for (const folderName of folders) {
    const skillPath = join(skillsDir, folderName, 'SKILL.md');

    if (!existsSync(skillPath)) {
      continue;
    }

    try {
      const content = readFileSync(skillPath, 'utf-8');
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
        createTime: statSync(skillPath).birthtimeMs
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
export function getSkillDetail(
  folderName: string,
  scope: SkillScope,
  projectPath?: string
): SkillDetail | null {
  const skillsDir = getSkillsDir(scope, projectPath);
  const skillPath = join(skillsDir, folderName, 'SKILL.md');

  if (!existsSync(skillPath)) {
    return null;
  }

  try {
    const content = readFileSync(skillPath, 'utf-8');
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
      createTime: statSync(skillPath).birthtimeMs,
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
export function createSkill(params: CreateSkillParams): SkillItem {
  const { name, description, scope, projectPath, content } = params;

  validateSkillName(name);

  const skillsDir = getSkillsDir(scope, projectPath);
  const folderName = name.toLowerCase().replace(/\s+/g, '-');
  const skillDir = join(skillsDir, folderName);

  if (existsSync(skillDir)) {
    throw new Error(`Skill "${name}" 已存在`);
  }

  mkdirSync(skillDir, { recursive: true });

  const skillContent = content || generateSkillContent({
    name,
    description,
    version: '1.0.0'
  });

  const skillPath = join(skillDir, 'SKILL.md');
  writeFileSync(skillPath, skillContent, 'utf-8');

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
export function updateSkillContent(
  folderName: string,
  content: string,
  scope: SkillScope,
  projectPath?: string
): SkillItem {
  const skillsDir = getSkillsDir(scope, projectPath);
  const skillPath = join(skillsDir, folderName, 'SKILL.md');

  if (!existsSync(skillPath)) {
    throw new Error('Skill 不存在');
  }

  writeFileSync(skillPath, content, 'utf-8');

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
    createTime: statSync(skillPath).birthtimeMs
  };
}

/**
 * 删除 Skill
 */
export function deleteSkill(
  folderName: string,
  scope: SkillScope,
  projectPath?: string
): void {
  const skillsDir = getSkillsDir(scope, projectPath);
  const skillDir = join(skillsDir, folderName);

  if (!existsSync(skillDir)) {
    throw new Error('Skill 不存在');
  }

  rmSync(skillDir, { recursive: true, force: true });
}

/**
 * 从文件夹导入 Skill
 */
export function importSkillFromFolder(
  sourcePath: string,
  scope: SkillScope,
  projectPath?: string
): SkillItem {
  const skillMdPath = join(sourcePath, 'SKILL.md');

  if (!existsSync(skillMdPath)) {
    throw new Error('所选文件夹中没有找到 SKILL.md 文件');
  }

  const folderName = basename(sourcePath);
  const skillsDir = getSkillsDir(scope, projectPath);
  const targetDir = join(skillsDir, folderName);

  if (existsSync(targetDir)) {
    throw new Error(`Skill "${folderName}" 已存在`);
  }

  // 复制整个文件夹
  cpSync(sourcePath, targetDir, { recursive: true });

  // 读取 Skill 信息
  const content = readFileSync(join(targetDir, 'SKILL.md'), 'utf-8');
  const { frontmatter } = parseFrontmatter(content);

  return {
    id: `${scope}-${folderName}`,
    name: frontmatter.name || folderName,
    description: frontmatter.description || '',
    version: frontmatter.version || '1.0.0',
    author: frontmatter.author,
    enabled: true,
    scope,
    path: join(targetDir, 'SKILL.md'),
    folderName,
    createTime: Date.now()
  };
}
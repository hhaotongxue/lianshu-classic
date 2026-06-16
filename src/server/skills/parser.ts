/**
 * Skill frontmatter 解析工具
 */

import { load as yamlLoad } from 'js-yaml';

export interface SkillFrontmatter {
  name: string;
  description: string;
  author?: string;
}

/**
 * 解析 Skill frontmatter（参考 MyAgents）
 * 从 SKILL.md 文件中提取 YAML frontmatter
 */
export function parseSkillFrontmatter(content: string): SkillFrontmatter {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    return { name: '', description: '' };
  }

  try {
    const parsed = yamlLoad(match[1]) as Record<string, unknown>;
    return {
      name: typeof parsed.name === 'string' ? parsed.name : '',
      description: typeof parsed.description === 'string' ? parsed.description : '',
      author: typeof parsed.author === 'string' ? parsed.author : undefined,
    };
  } catch {
    return { name: '', description: '' };
  }
}

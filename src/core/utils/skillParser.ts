/**
 * Skills 解析工具
 * 参考 MyAgents 的实现，支持 YAML frontmatter
 */

import { load as yamlLoad } from 'js-yaml';

/**
 * Skill Frontmatter 接口
 * 符合 Agent Skills Open Standard 规范
 */
export interface SkillFrontmatter {
  name: string;
  description: string;
  author?: string;
  version?: string;
  // 高级选项
  'disable-model-invocation'?: boolean;
  'user-invocable'?: boolean;
  'allowed-tools'?: string;
  context?: 'fork' | string;
  agent?: 'Explore' | 'Plan' | 'general-purpose' | string;
  'argument-hint'?: string;
}

/**
 * 解析后的 Skill 内容
 */
export interface ParsedSkill {
  frontmatter: SkillFrontmatter;
  body: string;
}

/**
 * 提取 YAML frontmatter 字符串
 */
function extractFrontmatter(content: string): { frontmatterStr: string; body: string } | null {
  if (!content || typeof content !== 'string') {
    return null;
  }
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return null;
  }
  return {
    frontmatterStr: match[1],
    body: match[2] || ''
  };
}

/**
 * 从解析的 YAML 对象中提取 author
 * 检查顶层和嵌套的 metadata
 */
function extractAuthor(parsed: Record<string, unknown>): string | undefined {
  // 检查顶层 author/Author
  if (typeof parsed.author === 'string') return parsed.author;
  if (typeof parsed.Author === 'string') return parsed.Author;

  // 检查嵌套的 metadata.author/Author
  const metadata = parsed.metadata as Record<string, unknown> | undefined;
  if (metadata && typeof metadata === 'object') {
    if (typeof metadata.author === 'string') return metadata.author;
    if (typeof metadata.Author === 'string') return metadata.Author;
  }

  return undefined;
}

/**
 * 解析 Skill 的 YAML frontmatter
 */
export function parseSkillFrontmatter(content: string): SkillFrontmatter | null {
  try {
    const extracted = extractFrontmatter(content);
    if (!extracted) {
      return null;
    }

    const parsed = yamlLoad(extracted.frontmatterStr) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }

    // 提取必需字段
    const name = typeof parsed.name === 'string' ? parsed.name : undefined;
    const description = typeof parsed.description === 'string' ? parsed.description : undefined;

    if (!name || !description) {
      return null;
    }

    // 构建 frontmatter 对象
    const frontmatter: SkillFrontmatter = {
      name,
      description,
      author: extractAuthor(parsed),
      version: typeof parsed.version === 'string' ? parsed.version : undefined,
      'disable-model-invocation': typeof parsed['disable-model-invocation'] === 'boolean'
        ? parsed['disable-model-invocation']
        : undefined,
      'user-invocable': typeof parsed['user-invocable'] === 'boolean'
        ? parsed['user-invocable']
        : undefined,
      'allowed-tools': typeof parsed['allowed-tools'] === 'string'
        ? parsed['allowed-tools']
        : undefined,
      context: typeof parsed.context === 'string' ? parsed.context : undefined,
      agent: typeof parsed.agent === 'string' ? parsed.agent : undefined,
      'argument-hint': typeof parsed['argument-hint'] === 'string'
        ? parsed['argument-hint']
        : undefined,
    };

    return frontmatter;
  } catch (error) {
    console.error('Failed to parse skill frontmatter:', error);
    return null;
  }
}

/**
 * 解析完整的 Skill 内容（frontmatter + body）
 */
export function parseFullSkillContent(content: string): ParsedSkill | null {
  const extracted = extractFrontmatter(content);
  if (!extracted) {
    return null;
  }

  const frontmatter = parseSkillFrontmatter(content);
  if (!frontmatter) {
    return null;
  }

  return {
    frontmatter,
    body: extracted.body
  };
}

/**
 * 序列化 Skill 内容（frontmatter + body）
 */
export function serializeSkillContent(frontmatter: SkillFrontmatter, body: string): string {
  const yamlObj: Record<string, unknown> = {
    name: frontmatter.name,
    description: frontmatter.description,
  };

  // 添加可选字段
  if (frontmatter.author) yamlObj.author = frontmatter.author;
  if (frontmatter.version) yamlObj.version = frontmatter.version;
  if (frontmatter['disable-model-invocation'] !== undefined) {
    yamlObj['disable-model-invocation'] = frontmatter['disable-model-invocation'];
  }
  if (frontmatter['user-invocable'] !== undefined) {
    yamlObj['user-invocable'] = frontmatter['user-invocable'];
  }
  if (frontmatter['allowed-tools']) yamlObj['allowed-tools'] = frontmatter['allowed-tools'];
  if (frontmatter.context) yamlObj.context = frontmatter.context;
  if (frontmatter.agent) yamlObj.agent = frontmatter.agent;
  if (frontmatter['argument-hint']) yamlObj['argument-hint'] = frontmatter['argument-hint'];

  // 手动构建 YAML（简单格式）
  const yamlLines = Object.entries(yamlObj).map(([key, value]) => {
    if (typeof value === 'boolean') {
      return `${key}: ${value}`;
    }
    return `${key}: ${JSON.stringify(value)}`;
  });

  return `---\n${yamlLines.join('\n')}\n---\n\n${body}`;
}

/**
 * 从 Markdown 内容提取描述（fallback）
 * 当没有 frontmatter 时使用
 */
export function extractDescriptionFromBody(content: string): string {
  if (!content || typeof content !== 'string') {
    return '暂无描述';
  }
  const lines = content.split('\n').filter(line => line.trim());
  for (const line of lines) {
    if (!line.startsWith('#') && line.trim().length > 0) {
      return line.trim().substring(0, 100);
    }
  }
  return '暂无描述';
}

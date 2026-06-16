/**
 * Skills 相关类型定义
 */

/**
 * Skill 作用域
 */
export type SkillScope = 'user' | 'project';

/**
 * Skill Frontmatter (SKILL.md 头部元数据)
 */
export interface SkillFrontmatter {
  name: string;
  description: string;
  version?: string;
  author?: string;
  tags?: string[];
  dependencies?: string[];
}

/**
 * Skill 列表项
 */
export interface SkillItem {
  id: string;
  name: string;
  description: string;
  version: string;
  author?: string;
  enabled: boolean;
  scope: SkillScope;
  path: string;
  folderName: string;
  createTime: number;
}

/**
 * Skill 详情
 */
export interface SkillDetail extends SkillItem {
  frontmatter: SkillFrontmatter;
  body: string;  // SKILL.md 的正文内容
  files?: string[];  // Skill 目录下的其他文件
}

/**
 * Skill 创建参数
 */
export interface CreateSkillParams {
  name: string;
  description: string;
  scope: SkillScope;
  projectPath?: string;
  content?: string;
}

/**
 * Skill 导入参数
 */
export interface ImportSkillParams {
  scope: SkillScope;
  projectPath?: string;
  zipFile?: File;
  folderPath?: string;
}

/**
 * API 响应类型
 */
export interface SkillsListResponse {
  success: boolean;
  skills: SkillItem[];
  error?: string;
}

export interface SkillDetailResponse {
  success: boolean;
  skill: SkillDetail;
  error?: string;
}

export interface SkillOperationResponse {
  success: boolean;
  error?: string;
  skill?: SkillItem;
  folderName?: string;
}
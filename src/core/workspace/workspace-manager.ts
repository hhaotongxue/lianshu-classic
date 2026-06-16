/**
 * 工作区管理器
 * 负责管理工作区的配置和状态
 */

import { existsSync, readFileSync, writeFileSync } from 'fs';
import {
  getUserConfigPath,
  getProjectWorkspaceConfigPath,
  getLianshuDir,
  getProjectLianshuDir
} from './storage';

/**
 * 用户级配置
 */
export interface UserConfig {
  version: string;
  lastUsedProject?: string;
  preferences?: {
    defaultModel?: string;
    theme?: string;
  };
}

/**
 * 项目级工作区配置
 */
export interface WorkspaceConfig {
  version: string;
  projectName: string;
  projectPath: string;
  createdAt: number;
  updatedAt: number;
  settings?: {
    enabledSkills?: string[];
    customPrompt?: string;
  };
}

/**
 * 获取用户配置
 */
export function getUserConfig(): UserConfig {
  const configPath = getUserConfigPath();
  if (!existsSync(configPath)) {
    const defaultConfig: UserConfig = {
      version: '1.0.0'
    };
    saveUserConfig(defaultConfig);
    return defaultConfig;
  }

  try {
    const content = readFileSync(configPath, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    console.error('Failed to read user config:', error);
    return { version: '1.0.0' };
  }
}

/**
 * 保存用户配置
 */
export function saveUserConfig(config: UserConfig): void {
  const configPath = getUserConfigPath();
  writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
}

/**
 * 获取项目工作区配置
 */
export function getWorkspaceConfig(projectPath: string): WorkspaceConfig | null {
  const configPath = getProjectWorkspaceConfigPath(projectPath);
  if (!existsSync(configPath)) {
    return null;
  }

  try {
    const content = readFileSync(configPath, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    console.error('Failed to read workspace config:', error);
    return null;
  }
}

/**
 * 初始化项目工作区
 */
export function initWorkspace(projectPath: string, projectName: string): WorkspaceConfig {
  // 确保目录存在
  getProjectLianshuDir(projectPath);

  const config: WorkspaceConfig = {
    version: '1.0.0',
    projectName,
    projectPath,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  saveWorkspaceConfig(projectPath, config);
  return config;
}

/**
 * 保存项目工作区配置
 */
export function saveWorkspaceConfig(projectPath: string, config: WorkspaceConfig): void {
  const configPath = getProjectWorkspaceConfigPath(projectPath);
  config.updatedAt = Date.now();
  writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
}

/**
 * 更新最后使用的项目
 */
export function updateLastUsedProject(projectPath: string): void {
  const config = getUserConfig();
  config.lastUsedProject = projectPath;
  saveUserConfig(config);
}

/**
 * 检查工作区是否已初始化
 */
export function isWorkspaceInitialized(projectPath: string): boolean {
  return existsSync(getProjectWorkspaceConfigPath(projectPath));
}

/**
 * 初始化用户目录结构
 */
export function initUserDirectories(): void {
  getLianshuDir();
  console.log('User directories initialized at:', getLianshuDir());
}
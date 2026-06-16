/**
 * 工作区服务
 * 管理工作区的创建、选择和持久化
 */

import { appDataDir, join } from '@tauri-apps/api/path';
import { exists, mkdir } from '@tauri-apps/plugin-fs';

/**
 * 工作区配置
 */
export interface WorkspaceConfig {
  id: string;
  name: string;
  path: string;
  isDefault: boolean;
  createdAt: string;
  lastUsedAt: string;
}

/**
 * 默认工作区名称
 */
const DEFAULT_WORKSPACE_NAME = 'default-workspace';

/**
 * 获取应用数据目录
 * 位置：~/.lianshu/
 */
export async function getAppDataPath(): Promise<string> {
  const appData = await appDataDir();

  // 确保目录存在
  const dirExists = await exists(appData);
  if (!dirExists) {
    await mkdir(appData, { recursive: true });
    console.log('✅ 创建应用数据目录:', appData);
  }

  // 确保全局 Skills 目录存在
  await ensureGlobalSkillsDirectory(appData);

  return appData;
}

/**
 * 确保全局 Skills 目录存在
 * 位置：~/.lianshu/skills/
 */
async function ensureGlobalSkillsDirectory(appDataPath: string): Promise<void> {
  const skillsDir = await join(appDataPath, 'skills');
  const skillsExists = await exists(skillsDir);
  if (!skillsExists) {
    await mkdir(skillsDir, { recursive: true });
    console.log('✅ 创建全局 Skills 目录:', skillsDir);
  }
}

/**
 * 获取全局 Skills 目录路径
 * 位置：~/.lianshu/skills/
 */
export async function getGlobalSkillsPath(): Promise<string> {
  const appData = await getAppDataPath();
  return await join(appData, 'skills');
}

/**
 * 获取默认工作区路径
 * 位置：~/.lianshu/default/
 */
export async function getDefaultWorkspacePath(): Promise<string> {
  const appData = await getAppDataPath();
  const defaultPath = await join(appData, DEFAULT_WORKSPACE_NAME);

  // 确保目录存在
  const dirExists = await exists(defaultPath);
  if (!dirExists) {
    await mkdir(defaultPath, { recursive: true });
    console.log('✅ 创建默认工作区:', defaultPath);
  }

  // 确保默认工作区的 skills 目录存在
  await ensureDefaultWorkspaceStructure(defaultPath);

  return defaultPath;
}

/**
 * 确保默认工作区内部结构存在
 * 默认工作区直接用 skills/ 目录（不需要 .lianshu）
 */
async function ensureDefaultWorkspaceStructure(workspacePath: string): Promise<void> {
  const skillsDir = await join(workspacePath, 'skills');
  const skillsExists = await exists(skillsDir);
  if (!skillsExists) {
    await mkdir(skillsDir, { recursive: true });
    console.log('✅ 创建默认工作区 Skills 目录:', skillsDir);
  }
}

/**
 * 获取当前工作区
 * 从 localStorage 读取，如果没有则返回默认工作区
 */
export async function getCurrentWorkspace(): Promise<string> {
  const stored = localStorage.getItem('current_workspace');

  if (stored) {
    // 验证路径是否存在
    const pathExists = await exists(stored);
    if (pathExists) {
      // 确保工作区内部结构存在
      await ensureWorkspaceStructure(stored);
      return stored;
    }
    console.warn('⚠️ 存储的工作区路径不存在:', stored);
  }

  // 返回默认工作区
  const defaultPath = await getDefaultWorkspacePath();
  await setCurrentWorkspace(defaultPath);
  return defaultPath;
}

/**
 * 判断是否为默认工作区
 */
export async function isDefaultWorkspace(workspacePath: string): Promise<boolean> {
  const defaultPath = await getDefaultWorkspacePath();
  return workspacePath === defaultPath;
}

/**
 * 确保工作区内部结构存在
 * - 默认工作区：直接用 skills/ 目录
 * - 用户工作区：用 .lianshu/skills/ 目录
 */
export async function ensureWorkspaceStructure(workspacePath: string): Promise<void> {
  const isDefault = await isDefaultWorkspace(workspacePath);

  if (isDefault) {
    // 默认工作区：直接用 skills/ 目录
    await ensureDefaultWorkspaceStructure(workspacePath);
  } else {
    // 用户工作区：用 .lianshu/skills/ 目录
    await ensureUserWorkspaceStructure(workspacePath);
  }
}

/**
 * 确保用户工作区内部结构存在
 * 创建 .lianshu/skills/ 目录
 */
async function ensureUserWorkspaceStructure(workspacePath: string): Promise<void> {
  // 创建 .lianshu 目录
  const lianshuDir = await join(workspacePath, '.lianshu');
  const lianshuExists = await exists(lianshuDir);
  if (!lianshuExists) {
    await mkdir(lianshuDir, { recursive: true });
    console.log('✅ 创建工作区配置目录:', lianshuDir);
  }

  // 创建 skills 目录
  const skillsDir = await join(lianshuDir, 'skills');
  const skillsExists = await exists(skillsDir);
  if (!skillsExists) {
    await mkdir(skillsDir, { recursive: true });
    console.log('✅ 创建工作区 Skills 目录:', skillsDir);
  }
}

/**
 * 获取工作区 Skills 目录路径
 * - 默认工作区：[workspacePath]/skills/
 * - 用户工作区：[workspacePath]/.lianshu/skills/
 */
export async function getWorkspaceSkillsPath(workspacePath: string): Promise<string> {
  await ensureWorkspaceStructure(workspacePath);

  const isDefault = await isDefaultWorkspace(workspacePath);

  if (isDefault) {
    // 默认工作区：直接用 skills/
    return await join(workspacePath, 'skills');
  } else {
    // 用户工作区：用 .lianshu/skills/
    return await join(workspacePath, '.lianshu', 'skills');
  }
}

/**
 * 设置当前工作区
 */
export async function setCurrentWorkspace(path: string): Promise<void> {
  localStorage.setItem('current_workspace', path);
  localStorage.setItem('current_workspace_updated_at', new Date().toISOString());
  console.log('✅ 设置当前工作区:', path);
}

/**
 * 从路径提取工作区名称
 * 特殊处理：default-workspace 显示为"默认工作区"
 */
export function getWorkspaceName(path: string): string {
  const parts = path.replace(/\\/g, '/').split('/').filter(Boolean);
  const folderName = parts[parts.length - 1] || '未命名工作区';

  // 特殊处理：default-workspace 显示为中文
  if (folderName === 'default-workspace') {
    return '默认工作区';
  }

  return folderName;
}

/**
 * 验证工作区路径
 */
export async function validateWorkspacePath(path: string): Promise<boolean> {
  try {
    return await exists(path);
  } catch (error) {
    console.error('验证工作区路径失败:', error);
    return false;
  }
}

/**
 * 获取工作区列表
 * 从 localStorage 读取历史工作区
 */
export function getWorkspaceHistory(): WorkspaceConfig[] {
  const stored = localStorage.getItem('workspace_history');
  if (!stored) return [];

  try {
    return JSON.parse(stored);
  } catch (error) {
    console.error('解析工作区历史失败:', error);
    return [];
  }
}

/**
 * 添加工作区到历史
 */
export function addWorkspaceToHistory(path: string): void {
  const history = getWorkspaceHistory();
  const name = getWorkspaceName(path);
  const now = new Date().toISOString();

  // 检查是否已存在
  const existingIndex = history.findIndex(w => w.path === path);

  if (existingIndex >= 0) {
    // 更新最后使用时间
    history[existingIndex].lastUsedAt = now;
  } else {
    // 添加新工作区
    history.push({
      id: `workspace_${Date.now()}`,
      name,
      path,
      isDefault: false,
      createdAt: now,
      lastUsedAt: now
    });
  }

  // 按最后使用时间排序
  history.sort((a, b) =>
    new Date(b.lastUsedAt).getTime() - new Date(a.lastUsedAt).getTime()
  );

  // 最多保留 20 个历史记录
  const trimmed = history.slice(0, 20);

  localStorage.setItem('workspace_history', JSON.stringify(trimmed));
}

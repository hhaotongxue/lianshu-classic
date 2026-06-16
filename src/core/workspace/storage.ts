/**
 * 工作区存储管理
 * 负责管理用户级和项目级的目录结构
 * 使用 Tauri API 进行文件系统操作
 */

import { homeDir, join } from '@tauri-apps/api/path';
import { exists, mkdir } from '@tauri-apps/plugin-fs';

// 用户级目录 (~/.lianshu/)
let LIANSHU_DIR: string | null = null;

async function initLianshuDir(): Promise<string> {
  if (LIANSHU_DIR) return LIANSHU_DIR;
  const home = await homeDir();
  LIANSHU_DIR = await join(home, '.lianshu');
  return LIANSHU_DIR;
}

/**
 * 获取用户级 Lianshu 目录
 * @returns ~/.lianshu/
 */
export async function getLianshuDir(): Promise<string> {
  const dir = await initLianshuDir();
  const dirExists = await exists(dir);
  if (!dirExists) {
    await mkdir(dir, { recursive: true });
  }
  return dir;
}

/**
 * 获取用户级 Skills 目录
 * @returns ~/.lianshu/skills/
 */
export async function getUserSkillsDir(): Promise<string> {
  const lianshuDir = await getLianshuDir();
  const dir = await join(lianshuDir, 'skills');
  const dirExists = await exists(dir);
  if (!dirExists) {
    await mkdir(dir, { recursive: true });
  }
  return dir;
}

/**
 * 获取用户级日志目录
 * @returns ~/.lianshu/logs/
 */
export async function getLogsDir(): Promise<string> {
  const lianshuDir = await getLianshuDir();
  const dir = await join(lianshuDir, 'logs');
  const dirExists = await exists(dir);
  if (!dirExists) {
    await mkdir(dir, { recursive: true });
  }
  return dir;
}

/**
 * 获取用户级会话存储目录
 * @returns ~/.lianshu/sessions/
 */
/**
 * 获取用户级会话存储目录
 * @returns ~/.lianshu/sessions/
 */
export async function getSessionsDir(): Promise<string> {
  const lianshuDir = await getLianshuDir();
  const dir = await join(lianshuDir, 'sessions');
  const dirExists = await exists(dir);
  if (!dirExists) {
    await mkdir(dir, { recursive: true });
  }
  return dir;
}

/**
 * 获取用户级配置文件路径
 * @returns ~/.lianshu/config.json
 */
export async function getUserConfigPath(): Promise<string> {
  const lianshuDir = await getLianshuDir();
  return await join(lianshuDir, 'config.json');
}

/**
 * 获取项目级 Lianshu 目录
 * @param projectPath 项目根目录路径
 * @returns [projectPath]/.lianshu/
 */
export async function getProjectLianshuDir(projectPath: string): Promise<string> {
  const dir = await join(projectPath, '.lianshu');
  const dirExists = await exists(dir);
  if (!dirExists) {
    await mkdir(dir, { recursive: true });
  }
  return dir;
}

/**
 * 获取项目级 Skills 目录
 * @param projectPath 项目根目录路径
 * @returns [projectPath]/.lianshu/skills/
 */
export async function getProjectSkillsDir(projectPath: string): Promise<string> {
  const projectDir = await getProjectLianshuDir(projectPath);
  const dir = await join(projectDir, 'skills');
  const dirExists = await exists(dir);
  if (!dirExists) {
    await mkdir(dir, { recursive: true });
  }
  return dir;
}

/**
 * 获取项目级工作区配置文件路径
 * @param projectPath 项目根目录路径
 * @returns [projectPath]/.lianshu/workspace.json
 */
export async function getProjectWorkspaceConfigPath(projectPath: string): Promise<string> {
  const projectDir = await getProjectLianshuDir(projectPath);
  return await join(projectDir, 'workspace.json');
}

/**
 * 根据 scope 获取 Skills 目录
 * @param scope 'user' | 'project'
 * @param projectPath 项目路径 (scope 为 'project' 时必需)
 * @returns Skills 目录路径
 */
export async function getSkillsDir(scope: 'user' | 'project', projectPath?: string): Promise<string> {
  if (scope === 'user') {
    return await getUserSkillsDir();
  }
  if (!projectPath) {
    throw new Error('projectPath is required for project scope');
  }
  return await getProjectSkillsDir(projectPath);
}

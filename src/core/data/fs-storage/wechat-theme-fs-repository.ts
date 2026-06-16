/**
 * 微信公众号主题文件系统操作层
 * 替代数据库，直接操作文件系统
 * 存储路径: ~/.lianshu/workspace/wechat-themes/
 *
 * 存储结构：
 * - 每个主题一个 CSS 文件，文件名即主题名称
 * - config.json 存储默认主题配置
 */

import { getCurrentDateTime } from '../../utils/dateUtils';
import { readTextFile, writeTextFile, exists, mkdir, readDir, remove } from '@tauri-apps/plugin-fs';
import { join } from '@tauri-apps/api/path';
import { getWorkspaceRoot } from './file-operations';
import { stat } from '@tauri-apps/plugin-fs';

// ============ 类型定义 ============

export interface WechatTheme {
  id: string;  // 使用文件名（不含扩展名）作为 ID
  name: string;  // 主题名称（即文件名，不含扩展名）
  css: string;
  isDefault: boolean;
  createTime: string;
  updateTime: string;
}

export interface WechatThemeInput {
  id?: string;  // 可选，用于重命名
  name: string;  // 必填，主题名称
  css?: string;
  isDefault?: boolean;
}

interface ThemeConfig {
  defaultTheme?: string;  // 默认主题的文件名（不含扩展名）
}

// ============ 路径操作 ============

/**
 * 获取微信主题根目录
 */
async function getWechatThemesRoot(): Promise<string> {
  const workspaceRoot = await getWorkspaceRoot();
  return join(workspaceRoot, 'wechat-themes');
}

/**
 * 获取配置文件路径
 */
async function getConfigPath(): Promise<string> {
  const root = await getWechatThemesRoot();
  return join(root, 'config.json');
}

/**
 * 获取主题 CSS 文件路径
 */
async function getThemePath(themeName: string): Promise<string> {
  const root = await getWechatThemesRoot();
  return join(root, `${sanitizeFileName(themeName)}.css`);
}

/**
 * 清理文件名中的非法字符
 */
function sanitizeFileName(name: string): string {
  return name
    .replace(/[<>:"/\\|?*]/g, '-')  // 替换非法字符
    .replace(/\s+/g, ' ')            // 多个空格合并为一个
    .replace(/^\.+/, '')             // 去除开头的点
    .slice(0, 200);                  // 限制长度
}

/**
 * 确保目录存在
 */
async function ensureDir(dirPath: string): Promise<void> {
  if (!(await exists(dirPath))) {
    await mkdir(dirPath, { recursive: true });
  }
}

// ============ 配置文件操作 ============

/**
 * 读取配置文件
 */
async function readConfig(): Promise<ThemeConfig> {
  const configPath = await getConfigPath();

  if (!(await exists(configPath))) {
    return {};
  }

  try {
    const content = await readTextFile(configPath);
    return JSON.parse(content);
  } catch (error) {
    console.error('读取配置文件失败:', error);
    return {};
  }
}

/**
 * 写入配置文件
 */
async function writeConfig(config: ThemeConfig): Promise<void> {
  const root = await getWechatThemesRoot();
  await ensureDir(root);

  const configPath = await getConfigPath();
  const content = JSON.stringify(config, null, 2);
  await writeTextFile(configPath, content);
}

// ============ 缓存管理 ============

let themesCache: WechatTheme[] | null = null;

function invalidateCache(): void {
  themesCache = null;
}

/**
 * 扫描并加载所有主题
 */
async function loadAllThemes(): Promise<WechatTheme[]> {
  if (themesCache) {
    return themesCache;
  }

  const root = await getWechatThemesRoot();

  // 确保根目录存在
  await ensureDir(root);

  const entries = await readDir(root);
  const config = await readConfig();
  const themes: WechatTheme[] = [];

  for (const entry of entries) {
    // 只处理 .css 文件
    if (!entry.isDirectory && entry.name.endsWith('.css') && !entry.name.startsWith('.')) {
      const themeName = entry.name.slice(0, -4);  // 去掉 .css 扩展名
      const filePath = await join(root, entry.name);

      try {
        const css = await readTextFile(filePath);
        const fileStat = await stat(filePath);

        themes.push({
          id: themeName,
          name: themeName,
          css,
          isDefault: config.defaultTheme === themeName,
          createTime: new Date(fileStat.birthtime || fileStat.mtime).toISOString(),
          updateTime: new Date(fileStat.mtime).toISOString(),
        });
      } catch (error) {
        console.error(`Failed to load theme ${themeName}:`, error);
      }
    }
  }

  // 按默认状态和名称排序
  themes.sort((a, b) => {
    if (a.isDefault !== b.isDefault) {
      return a.isDefault ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });

  themesCache = themes;
  return themes;
}

// ============ CRUD 操作 ============

/**
 * 获取主题列表
 */
export async function getThemeList(): Promise<WechatTheme[]> {
  return loadAllThemes();
}

/**
 * 根据 ID（即名称）获取主题
 */
export async function getThemeById(id: string): Promise<WechatTheme | null> {
  const themes = await loadAllThemes();
  return themes.find(t => t.id === id) || null;
}

/**
 * 创建主题
 */
export async function createTheme(input: WechatThemeInput): Promise<WechatTheme> {
  const themeName = sanitizeFileName(input.name);

  // 检查名称是否已存在
  const existing = await getThemeById(themeName);
  if (existing) {
    throw new Error(`主题名称已存在: ${themeName}`);
  }

  const root = await getWechatThemesRoot();
  await ensureDir(root);

  const themePath = await getThemePath(themeName);
  const css = input.css || '';

  // 写入 CSS 文件
  await writeTextFile(themePath, css);

  // 如果设置为默认，更新配置
  if (input.isDefault) {
    await writeConfig({ defaultTheme: themeName });
  }

  invalidateCache();

  console.log('✅ 主题已创建:', themeName);

  // 返回创建的主题
  const theme = await getThemeById(themeName);
  if (!theme) {
    throw new Error('创建主题后无法读取');
  }

  return theme;
}

/**
 * 更新主题
 */
export async function updateTheme(input: WechatThemeInput): Promise<WechatTheme> {
  if (!input.id) {
    throw new Error('Update requires ID');
  }

  const oldName = input.id;
  const existing = await getThemeById(oldName);
  if (!existing) {
    throw new Error(`Theme not found: ${oldName}`);
  }

  const root = await getWechatThemesRoot();
  const newName = sanitizeFileName(input.name);

  // 如果名称改变，需要重命名文件
  if (oldName !== newName) {
    // 检查新名称是否已存在
    const nameConflict = await getThemeById(newName);
    if (nameConflict) {
      throw new Error(`主题名称已存在: ${newName}`);
    }

    const oldPath = await getThemePath(oldName);
    const newPath = await getThemePath(newName);

    // 读取旧文件内容
    const oldCss = await readTextFile(oldPath);

    // 写入新文件
    await writeTextFile(newPath, input.css !== undefined ? input.css : oldCss);

    // 删除旧文件
    await remove(oldPath);

    // 如果旧主题是默认主题，更新配置
    const config = await readConfig();
    if (config.defaultTheme === oldName) {
      await writeConfig({ defaultTheme: newName });
    }
  } else {
    // 只更新 CSS 内容
    if (input.css !== undefined) {
      const themePath = await getThemePath(oldName);
      await writeTextFile(themePath, input.css);
    }
  }

  // 如果设置为默认，更新配置
  if (input.isDefault !== undefined) {
    if (input.isDefault) {
      await writeConfig({ defaultTheme: newName });
    } else {
      const config = await readConfig();
      if (config.defaultTheme === newName) {
        await writeConfig({ defaultTheme: undefined });
      }
    }
  }

  invalidateCache();

  console.log('✅ 主题已更新:', newName);

  const theme = await getThemeById(newName);
  if (!theme) {
    throw new Error('更新主题后无法读取');
  }

  return theme;
}

/**
 * 删除主题
 */
export async function deleteTheme(id: string): Promise<void> {
  const themePath = await getThemePath(id);

  if (await exists(themePath)) {
    await remove(themePath);
  }

  // 如果删除的是默认主题，清除配置
  const config = await readConfig();
  if (config.defaultTheme === id) {
    await writeConfig({ defaultTheme: undefined });
  }

  invalidateCache();

  console.log('✅ 主题已删除:', id);
}

/**
 * 设置默认主题
 */
export async function setDefaultTheme(id: string): Promise<WechatTheme> {
  const theme = await getThemeById(id);
  if (!theme) {
    throw new Error(`Theme not found: ${id}`);
  }

  await writeConfig({ defaultTheme: id });

  invalidateCache();

  console.log('✅ 已设置默认主题:', id);

  const updatedTheme = await getThemeById(id);
  if (!updatedTheme) {
    throw new Error('设置默认主题后无法读取');
  }

  return updatedTheme;
}

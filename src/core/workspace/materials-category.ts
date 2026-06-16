/**
 * 默认素材库分类管理
 * 分类 = default 目录下的子文件夹
 * 子分类 = 分类文件夹下的子文件夹
 */

import { join } from '@tauri-apps/api/path';
import { mkdir, readDir, remove, stat } from '@tauri-apps/plugin-fs';
import { invoke } from '@tauri-apps/api/core';
import { getDefaultMaterialsDir } from './materials-storage';

export interface MaterialCategory {
  id: string; // 文件夹名称
  name: string; // 显示名称（同文件夹名）
  path: string; // 完整路径
}

export interface MaterialSubCategory {
  id: string;   // "parentName/subName"
  name: string; // 显示名称
  path: string; // 完整路径
  parentId: string; // 父分类名称
}

/**
 * 列出所有分类（子文件夹）
 */
export async function listCategories(): Promise<MaterialCategory[]> {
  const result: MaterialCategory[] = [];
  const baseDir = await getDefaultMaterialsDir();

  try {
    const entries = await readDir(baseDir);

    for (const entry of entries) {
      if (!entry.name || entry.name.startsWith('.')) continue;

      const fullPath = await join(baseDir, entry.name);
      const fileStat = await stat(fullPath).catch(() => null);

      // 只保留文件夹
      if (fileStat && fileStat.isDirectory) {
        result.push({
          id: entry.name,
          name: entry.name,
          path: fullPath,
        });
      }
    }
  } catch (error) {
    console.error('读取分类列表失败:', error);
  }

  // 按名称排序
  result.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));

  return result;
}

/**
 * 列出指定分类下的所有子分类
 */
export async function listSubCategories(parentId: string): Promise<MaterialSubCategory[]> {
  const result: MaterialSubCategory[] = [];
  const baseDir = await getDefaultMaterialsDir();
  const parentPath = await join(baseDir, parentId);

  try {
    const entries = await readDir(parentPath);

    for (const entry of entries) {
      if (!entry.name || entry.name.startsWith('.')) continue;

      const fullPath = await join(parentPath, entry.name);
      const fileStat = await stat(fullPath).catch(() => null);

      // 只保留文件夹
      if (fileStat && fileStat.isDirectory) {
        result.push({
          id: `${parentId}/${entry.name}`,
          name: entry.name,
          path: fullPath,
          parentId,
        });
      }
    }
  } catch (error) {
    console.error('读取子分类列表失败:', error);
  }

  result.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
  return result;
}

/**
 * 创建新分类（创建子文件夹）
 * @param name 分类名称
 * @returns 创建的分类信息
 * @throws 如果分类已存在或名称非法
 */
export async function createCategory(name: string): Promise<MaterialCategory> {
  // 验证名称
  if (!name || !name.trim()) {
    throw new Error('分类名称不能为空');
  }

  const trimmedName = name.trim();

  // 检查非法字符
  if (/[<>:"/\\|?*]/.test(trimmedName)) {
    throw new Error('分类名称包含非法字符');
  }

  // 检查是否已存在
  const existingCategories = await listCategories();
  if (existingCategories.some(cat => cat.name === trimmedName)) {
    throw new Error('分类已存在');
  }

  // 创建文件夹
  const baseDir = await getDefaultMaterialsDir();
  const categoryPath = await join(baseDir, trimmedName);

  try {
    await mkdir(categoryPath, { recursive: true });
  } catch (error) {
    console.error('创建分类失败:', error);
    throw new Error('创建分类失败');
  }

  return {
    id: trimmedName,
    name: trimmedName,
    path: categoryPath,
  };
}

/**
 * 创建子分类
 */
export async function createSubCategory(parentId: string, name: string): Promise<MaterialSubCategory> {
  if (!name || !name.trim()) {
    throw new Error('子分类名称不能为空');
  }

  const trimmedName = name.trim();

  if (/[<>:"/\\|?*]/.test(trimmedName)) {
    throw new Error('子分类名称包含非法字符');
  }

  const existingSubs = await listSubCategories(parentId);
  if (existingSubs.some(sub => sub.name === trimmedName)) {
    throw new Error('子分类已存在');
  }

  const baseDir = await getDefaultMaterialsDir();
  const subPath = await join(baseDir, parentId, trimmedName);

  try {
    await mkdir(subPath, { recursive: true });
  } catch (error) {
    console.error('创建子分类失败:', error);
    throw new Error('创建子分类失败');
  }

  return {
    id: `${parentId}/${trimmedName}`,
    name: trimmedName,
    path: subPath,
    parentId,
  };
}

/**
 * 获取分类的完整路径
 */
export async function getCategoryPath(categoryId: string): Promise<string> {
  const baseDir = await getDefaultMaterialsDir();
  return await join(baseDir, categoryId);
}

/**
 * 重命名分类
 * @param oldName 旧分类名称
 * @param newName 新分类名称
 * @throws 如果新名称已存在或包含非法字符
 */
export async function renameCategory(oldName: string, newName: string): Promise<MaterialCategory> {
  // 验证新名称
  if (!newName || !newName.trim()) {
    throw new Error('分类名称不能为空');
  }

  const trimmedNewName = newName.trim();

  // 检查非法字符
  if (/[<>:"/\\|?*]/.test(trimmedNewName)) {
    throw new Error('分类名称包含非法字符');
  }

  // 检查新名称是否已存在
  const existingCategories = await listCategories();
  if (existingCategories.some(cat => cat.name === trimmedNewName && cat.name !== oldName)) {
    throw new Error('分类名称已存在');
  }

  const baseDir = await getDefaultMaterialsDir();
  const oldPath = await join(baseDir, oldName);
  const newPath = await join(baseDir, trimmedNewName);

  try {
    // 使用 Tauri 的 rename 命令
    await invoke('rename_path', { oldPath, newPath });
  } catch (error) {
    console.error('重命名分类失败:', error);
    throw new Error('重命名分类失败');
  }

  return {
    id: trimmedNewName,
    name: trimmedNewName,
    path: newPath,
  };
}

/**
 * 重命名子分类
 */
export async function renameSubCategory(
  parentId: string,
  oldName: string,
  newName: string
): Promise<MaterialSubCategory> {
  if (!newName || !newName.trim()) {
    throw new Error('子分类名称不能为空');
  }

  const trimmedNewName = newName.trim();

  if (/[<>:"/\\|?*]/.test(trimmedNewName)) {
    throw new Error('子分类名称包含非法字符');
  }

  const existingSubs = await listSubCategories(parentId);
  if (existingSubs.some(sub => sub.name === trimmedNewName && sub.name !== oldName)) {
    throw new Error('子分类名称已存在');
  }

  const baseDir = await getDefaultMaterialsDir();
  const oldPath = await join(baseDir, parentId, oldName);
  const newPath = await join(baseDir, parentId, trimmedNewName);

  try {
    await invoke('rename_path', { oldPath, newPath });
  } catch (error) {
    console.error('重命名子分类失败:', error);
    throw new Error('重命名子分类失败');
  }

  return {
    id: `${parentId}/${trimmedNewName}`,
    name: trimmedNewName,
    path: newPath,
    parentId,
  };
}

/**
 * 删除分类
 * @param categoryId 分类ID（文件夹名称）
 * @throws 如果分类下有文件则不允许删除
 */
export async function deleteCategory(categoryId: string): Promise<void> {
  const categoryPath = await getCategoryPath(categoryId);

  try {
    // 检查目录下是否有文件（允许有子文件夹，但不能有文件）
    const entries = await readDir(categoryPath);
    const hasFiles = entries.some(entry => {
      return entry.name && !entry.name.startsWith('.');
    });

    if (hasFiles) {
      throw new Error('分类下有文件，无法删除');
    }

    // 删除空目录
    await remove(categoryPath, { recursive: false });
  } catch (error: any) {
    if (error.message === '分类下有文件，无法删除') {
      throw error;
    }
    console.error('删除分类失败:', error);
    throw new Error('删除分类失败');
  }
}

/**
 * 删除子分类
 */
export async function deleteSubCategory(parentId: string, subName: string): Promise<void> {
  const baseDir = await getDefaultMaterialsDir();
  const subPath = await join(baseDir, parentId, subName);

  try {
    const entries = await readDir(subPath);
    const hasFiles = entries.some(entry => entry.name && !entry.name.startsWith('.'));

    if (hasFiles) {
      throw new Error('子分类下有文件，无法删除');
    }

    await remove(subPath, { recursive: false });
  } catch (error: any) {
    if (error.message === '子分类下有文件，无法删除') {
      throw error;
    }
    console.error('删除子分类失败:', error);
    throw new Error('删除子分类失败');
  }
}

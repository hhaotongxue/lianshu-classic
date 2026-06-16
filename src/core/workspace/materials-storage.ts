/**
 * 素材存储管理 - 纯路径操作
 * 不依赖任何业务概念（知识库、分类等），只操作文件系统路径
 */

import { join } from '@tauri-apps/api/path';
import { mkdir, readDir, remove, stat, writeFile, exists } from '@tauri-apps/plugin-fs';
import { convertFileSrc, invoke } from '@tauri-apps/api/core';
import { getLianshuDir } from './storage';
import { saveMaterialFile as saveMaterialFileToDb } from '@/core/data/db/material-file-repository';

export type MaterialType = 'images' | 'videos' | 'attachments';

export interface MaterialItem {
  id?: string;
  name: string;
  path: string;
  url: string;
  type: MaterialType;
  size: number;
  createdAt: number;
}

const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'heic', 'heif'];
const VIDEO_EXTS = ['mp4', 'mov', 'avi', 'mkv', 'webm'];

const isDev = import.meta.env.DEV;
const MATERIALS_ROOT_KEY = isDev ? 'lianshu_dev_materials_root_path' : 'lianshu_materials_root_path';

/**
 * 获取用户自定义的素材根路径，未设置则返回空
 */
export function getMaterialsRootPath(): string {
  return localStorage.getItem(MATERIALS_ROOT_KEY) || '';
}

/**
 * 设置素材根路径，并动态扩展 Tauri fs/asset scope
 */
export async function setMaterialsRootPath(path: string): Promise<void> {
  if (path) {
    localStorage.setItem(MATERIALS_ROOT_KEY, path);
    await invoke('allow_directory_scope', { path });
  } else {
    localStorage.removeItem(MATERIALS_ROOT_KEY);
  }
}

/**
 * 初始化素材 scope（应用启动时调用，恢复已保存的自定义路径权限）
 */
export async function initMaterialsScope(): Promise<void> {
  const customPath = getMaterialsRootPath();
  if (customPath) {
    await invoke('allow_directory_scope', { path: customPath });
  }
}

/**
 * 根据文件名判断素材类型
 */
export function detectMaterialType(filename: string): MaterialType {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  if (IMAGE_EXTS.includes(ext)) return 'images';
  if (VIDEO_EXTS.includes(ext)) return 'videos';
  return 'attachments';
}

/**
 * 确保目录存在
 */
async function ensureDir(path: string): Promise<string> {
  try {
    await mkdir(path, { recursive: true });
  } catch {
    // 目录已存在，忽略
  }
  return path;
}

/**
 * 获取素材根目录
 * dev 环境使用 dev-materials，生产环境使用 materials
 */
async function getMaterialsBaseDir(): Promise<string> {
  const customRoot = getMaterialsRootPath();
  if (customRoot) {
    return ensureDir(customRoot);
  }
  const lianshuDir = await getLianshuDir();
  const dirName = isDev ? 'dev-materials' : 'materials';
  return ensureDir(await join(lianshuDir, dirName));
}

/**
 * 获取知识库素材目录（兼容旧代码）
 * @param kbId 知识库ID
 */
export async function getKbMaterialsDir(kbId: string): Promise<string> {
  const baseDir = await getMaterialsBaseDir();
  const kbDir = await join(baseDir, 'kb', kbId);
  return ensureDir(kbDir);
}

/**
 * 获取文档素材目录
 * 文档文件平铺在知识库目录下，路径为 /kb/知识库ID/文档ID/
 * @param kbId 知识库ID
 * @param docId 文档ID
 */
export async function getDocMaterialsDir(kbId: string, docId: string): Promise<string> {
  const kbDir = await getKbMaterialsDir(kbId);
  return await join(kbDir, docId);
}

/**
 * 获取默认素材库根目录
 */
export async function getDefaultMaterialsDir(): Promise<string> {
  const baseDir = await getMaterialsBaseDir();
  const defaultDir = await join(baseDir, 'default');
  return ensureDir(defaultDir);
}

/**
 * 获取闪念素材目录
 */
export async function getFlashMaterialsDir(): Promise<string> {
  const baseDir = await getMaterialsBaseDir();
  const flashDir = await join(baseDir, 'flash');
  return ensureDir(flashDir);
}

/**
 * 路径转 localStorage key
 * 去掉用户目录前缀，保留相对路径
 */
function normalizePathForKey(dirPath: string): string {
  return dirPath.replace(/^.*\.lianshu\/materials\//, '');
}

/**
 * 读取素材顺序配置（存储在 localStorage）
 */
function loadMaterialsOrder(dirPath: string): string[] {
  try {
    const key = normalizePathForKey(dirPath);
    const raw = localStorage.getItem(`materials_order_${key}`);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return [];
}

/**
 * 保存素材顺序配置（存储在 localStorage）
 * @param dirPath 目录路径
 * @param filenames 文件名列表
 */
export function saveMaterialsOrder(dirPath: string, filenames: string[]): void {
  const key = normalizePathForKey(dirPath);
  localStorage.setItem(`materials_order_${key}`, JSON.stringify(filenames));
}

/**
 * 保存素材文件到指定目录
 * @param dirPath 目标目录的完整路径
 * @param file 文件对象
 */
export async function saveMaterialFile(dirPath: string, file: File): Promise<MaterialItem>;

/**
 * 保存素材文件（兼容旧签名：知识库ID模式）
 * @param kbId 知识库ID
 * @param file 文件对象
 */
export async function saveMaterialFile(kbId: string, file: File): Promise<MaterialItem>;

/**
 * 保存素材文件实现
 */
export async function saveMaterialFile(dirPathOrKbId: string, file: File): Promise<MaterialItem> {
  // 判断是路径还是知识库ID
  let dirPath: string;
  let sourceType: 'MATERIAL' | 'KNOWLEDGE_BASE' | 'FLASH' = 'MATERIAL';
  let sourceId: string | undefined;

  if (dirPathOrKbId.includes('/') || dirPathOrKbId.includes('\\')) {
    dirPath = dirPathOrKbId;
    // 判断路径类型
    if (dirPath.includes('/kb/')) {
      sourceType = 'KNOWLEDGE_BASE';
      const match = dirPath.match(/\/kb\/([^/]+)/);
      sourceId = match?.[1];
    } else if (dirPath.includes('/flash')) {
      sourceType = 'FLASH';
    }
  } else {
    // 知识库ID
    dirPath = await getKbMaterialsDir(dirPathOrKbId);
    sourceType = 'KNOWLEDGE_BASE';
    sourceId = dirPathOrKbId;
  }

  await ensureDir(dirPath);

  const type = detectMaterialType(file.name);
  const timestamp = Date.now();
  const safeName = file.name.replace(/[^a-zA-Z0-9._\-\u4e00-\u9fff]/g, '_');
  const fileName = `${timestamp}_${safeName}`;
  const filePath = await join(dirPath, fileName);

  const buffer = await file.arrayBuffer();
  await writeFile(filePath, new Uint8Array(buffer));

  // 创建数据库记录
  const fileId = await saveMaterialFileToDb({
    file_path: filePath,
    file_name: file.name,
    file_type: type,
    mime_type: file.type,
    file_size: file.size,
    source_type: sourceType,
    source_id: sourceId,
  });

  return {
    id: fileId,
    name: file.name,
    path: filePath,
    url: convertFileSrc(filePath),
    type,
    size: file.size,
    createdAt: timestamp,
  };
}

/**
 * 列出指定目录的所有素材
 * @param dirPath 目录的完整路径
 */
export async function listMaterials(dirPath: string): Promise<MaterialItem[]> {
  const result: MaterialItem[] = [];

  try {
    // 目录不存在则直接返回空
    if (!await exists(dirPath)) return result;
    const entries = await readDir(dirPath);

    for (const entry of entries) {
      if (!entry.name || entry.name.startsWith('.')) continue;
      const filePath = await join(dirPath, entry.name);

      // 跳过文件夹
      const fileStat = await stat(filePath).catch(() => null);
      if (!fileStat || fileStat.isDirectory) continue;

      // 从文件名解析时间戳和原始名
      const parts = entry.name.split('_');
      const createdAt = parseInt(parts[0]) || 0;
      const originalName = parts.slice(1).join('_') || entry.name;

      const type = detectMaterialType(entry.name);

      result.push({
        name: originalName,
        path: filePath,
        url: convertFileSrc(filePath),
        type,
        size: fileStat.size,
        createdAt,
      });
    }

    // 应用自定义顺序
    const order = loadMaterialsOrder(dirPath);
    if (order.length > 0) {
      const orderMap = new Map(order.map((name, idx) => [name, idx]));

      result.sort((a, b) => {
        const aFilename = a.path.split('/').pop() || a.path.split('\\').pop() || '';
        const bFilename = b.path.split('/').pop() || b.path.split('\\').pop() || '';
        const aIdx = orderMap.get(aFilename);
        const bIdx = orderMap.get(bFilename);

        if (aIdx !== undefined && bIdx !== undefined) return aIdx - bIdx;
        if (aIdx !== undefined) return -1;
        if (bIdx !== undefined) return 1;
        return b.createdAt - a.createdAt;
      });
    } else {
      result.sort((a, b) => b.createdAt - a.createdAt);
    }
  } catch (error) {
    console.error('列出素材失败:', error);
  }

  return result;
}

/**
 * 递归列出指定目录及其所有子目录的素材
 * 用于知识库级别素材展示（需要扫描各文档子目录）
 * @param dirPath 目录的完整路径
 */
export async function listMaterialsRecursive(dirPath: string): Promise<MaterialItem[]> {
  const result: MaterialItem[] = [];

  async function scanDir(currentPath: string) {
    try {
      // 目录不存在则跳过
      if (!await exists(currentPath)) return;
      const entries = await readDir(currentPath);

      for (const entry of entries) {
        if (!entry.name || entry.name.startsWith('.')) continue;
        const filePath = await join(currentPath, entry.name);

        const fileStat = await stat(filePath).catch(() => null);
        if (!fileStat) continue;

        if (fileStat.isDirectory) {
          // 递归扫描子目录
          await scanDir(filePath);
          continue;
        }

        // 从文件名解析时间戳和原始名
        const parts = entry.name.split('_');
        const createdAt = parseInt(parts[0]) || 0;
        const originalName = parts.slice(1).join('_') || entry.name;

        const type = detectMaterialType(entry.name);

        result.push({
          name: originalName,
          path: filePath,
          url: convertFileSrc(filePath),
          type,
          size: fileStat.size,
          createdAt,
        });
      }
    } catch (error) {
      console.error('递归扫描素材失败:', currentPath, error);
    }
  }

  await scanDir(dirPath);

  // 按时间倒序排列
  result.sort((a, b) => b.createdAt - a.createdAt);

  return result;
}

/**
 * 删除素材文件
 * @param filePath 文件的完整路径
 */
export async function deleteMaterial(filePath: string): Promise<void> {
  await remove(filePath);
}

/**
 * 获取素材的 webview 可显示 URL
 */
export function getMaterialUrl(filePath: string): string {
  return convertFileSrc(filePath);
}

/**
 * 检查素材文件是否被知识库的文档引用
 * @param fileName 素材文件名（含时间戳前缀，如 1773403665199_WechatIMG12277.jpg）
 * @param knowledgeBaseId 知识库ID
 * @returns 引用该文件的文档列表和知识库封面引用状态
 */
export async function checkMaterialReferences(
  fileName: string,
  knowledgeBaseId: string
): Promise<{ docRefs: { id: string; title: string }[]; kbCoverRef: boolean }> {
  const { queryDocuments } = await import('@/core/data/db/document-repository');
  const { queryKnowledgeBaseById } = await import('@/core/data/db/knowledge-base-repository');

  const docRefs: { id: string; title: string }[] = [];
  let kbCoverRef = false;

  try {
    // 1. 查询该知识库下所有未删除文档
    const docs = await queryDocuments({ knowledgeBaseId, deleted: false });

    // 2. 遍历文档，直接从 DB 读取 content_md 检查是否包含该文件名
    for (const doc of docs) {
      const content = doc.content_md || doc.content || '';
      if (content.includes(fileName)) {
        docRefs.push({ id: doc.id, title: doc.title || '未命名文档' });
      }
    }

    // 3. 单独检查知识库封面
    const kb = await queryKnowledgeBaseById(knowledgeBaseId);
    if (kb && kb.cover && kb.cover.includes(fileName)) {
      kbCoverRef = true;
    }
  } catch (error) {
    console.error('检查素材引用失败:', error);
  }

  return { docRefs, kbCoverRef };
}


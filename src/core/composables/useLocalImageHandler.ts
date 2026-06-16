/**
 * 本地图片处理 Composable
 * 保存到本地素材目录（与视频、附件一起）
 */

import { saveMaterialFile, getDocMaterialsDir, deleteMaterial } from '@/core/workspace/materials-storage';

export interface LocalImageHandler {
  /** 保存图片到本地 */
  saveImage(file: File): Promise<string>

  /** 删除图片 */
  deleteImage(path: string): Promise<void>

  /** 获取图片 URL */
  getImageUrl(path: string): string
}

/**
 * 使用本地图片处理 Hook
 * @param knowledgeBaseId 知识库ID
 * @param documentId 文档ID（可选，有则上传到文档子目录）
 */
export function useLocalImageHandler(knowledgeBaseId: string, documentId?: string): LocalImageHandler {
  /**
   * 保存图片到本地素材目录
   */
  async function saveImage(file: File): Promise<string> {
    console.log('[useLocalImageHandler] 开始保存图片到本地:', file.name, 'knowledgeBaseId:', knowledgeBaseId, 'documentId:', documentId);

    let item;
    if (documentId) {
      // 有文档ID时，上传到文档子目录
      const dirPath = await getDocMaterialsDir(knowledgeBaseId, documentId);
      item = await saveMaterialFile(dirPath, file);
    } else {
      // 无文档ID时，上传到知识库根目录（封面等场景）
      item = await saveMaterialFile(knowledgeBaseId, file);
    }

    console.log('[useLocalImageHandler] 图片已保存到本地:', item.path);
    console.log('[useLocalImageHandler] 返回 URL:', item.url);
    return item.url;
  }

  /**
   * 删除本地图片
   */
  async function deleteImage(path: string): Promise<void> {
    await deleteMaterial(path);
  }

  /**
   * 获取图片 URL（本地文件已经是 convertFileSrc 转换后的 URL）
   */
  function getImageUrl(path: string): string {
    return path;
  }

  return {
    saveImage,
    deleteImage,
    getImageUrl
  }
}


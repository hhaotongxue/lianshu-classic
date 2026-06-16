/**
 * 图片处理 Composable
 * 上传到 OSS（Web 端）
 *
 * ✅ 已简化 - 仅支持 Web 上传
 */

export interface ImageHandler {
  /** 保存图片（上传到 OSS） */
  saveImage(file: File): Promise<string>

  /** 删除图片 */
  deleteImage(path: string): Promise<void>

  /** 获取图片 URL */
  getImageUrl(path: string): string
}

/**
 * 使用图片处理 Hook
 */
export function useImageHandler(): ImageHandler {
  /**
   * 保存图片（上传到 OSS）
   */
  async function saveImage(file: File): Promise<string> {
    return await uploadImageToOSS(file)
  }

  /**
   * 删除图片
   */
  async function deleteImage(path: string): Promise<void> {
    // OSS 有生命周期管理，通常不需要手动删除
    console.log('OSS image deletion not implemented:', path)
  }

  /**
   * 获取图片 URL
   */
  function getImageUrl(path: string): string {
    // 返回 OSS URL
    return path
  }

  return {
    saveImage,
    deleteImage,
    getImageUrl
  }
}

/**
 * 上传图片到 OSS
 */
async function uploadImageToOSS(file: File): Promise<string> {
  try {
    // 导入现有的 OSS API
    const { uploadDocumentFile } = await import('@/api/admin/oss/ossAPI.ts')

    const result = await uploadDocumentFile(file)

    if (result.code === 200 && result.data) {
      console.log('Image uploaded to OSS:', result.data)
      return result.data
    } else {
      throw new Error('Failed to upload image to OSS')
    }
  } catch (error) {
    console.error('Failed to upload image to OSS:', error)
    throw error
  }
}

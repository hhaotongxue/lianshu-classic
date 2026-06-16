/**
 * 上传文档中的本地图片到云端 OSS
 * 用于文档发布前将本地图片转换为云端 URL（不包括视频）
 */

import { ref } from 'vue';
import { successMessage, errorMessage } from '@/core/utils/messageUtils';

export function useUploadImagesToCloud() {
  const isUploading = ref(false);

  /**
   * 上传文档中的所有本地图片到云端（跳过视频）
   * @param documentEditorRef 文档编辑器引用
   */
  const uploadImages = async (documentEditorRef: any) => {
    if (!documentEditorRef || isUploading.value) return;

    try {
      isUploading.value = true;
      console.log('[uploadImagesToCloud] 开始上传本地图片到云端');

      // 获取当前文档内容（HTML 格式）
      const htmlContent = documentEditorRef.getHTML();
      console.log('[uploadImagesToCloud] 文档内容长度:', htmlContent.length);

      // 匹配所有本地资源 URL (asset:// 开头)
      const assetUrlRegex = /(asset:\/\/[^"'\s)]+)/g;
      const allMatches = htmlContent.match(assetUrlRegex);

      if (!allMatches || allMatches.length === 0) {
        successMessage('文档中没有本地图片');
        return;
      }

      // 过滤出图片，排除视频
      const videoExtensions = /\.(mp4|mov|avi|mkv|webm)$/i;
      const imageMatches = allMatches.filter(url => {
        const decodedPath = decodeURIComponent(url);
        return !videoExtensions.test(decodedPath);
      });

      if (imageMatches.length === 0) {
        successMessage('文档中没有本地图片（已跳过视频）');
        return;
      }

      console.log('[uploadImagesToCloud] 找到本地图片:', imageMatches.length, '张（已跳过', allMatches.length - imageMatches.length, '个视频）');

      // 导入需要的 API
      const { uploadDocumentFile } = await import('@/api/admin/oss/ossAPI.ts');
      const { readFile } = await import('@tauri-apps/plugin-fs');

      // 获取 JSON 格式的内容用于更新
      const jsonContent = documentEditorRef.getJSON();
      let updatedJson = JSON.parse(JSON.stringify(jsonContent)); // 深拷贝
      let uploadedCount = 0;

      // 逐个上传图片
      for (const assetUrl of imageMatches) {
        try {
          console.log('[uploadImagesToCloud] 处理图片:', assetUrl);

          // 从 asset:// URL 反推本地路径
          // asset:// URL 格式: asset://localhost/{encoded-path}
          const encodedPath = assetUrl.replace(/^asset:\/\/localhost\//, '');
          const localPath = decodeURIComponent(encodedPath);
          console.log('[uploadImagesToCloud] 解码后的本地路径:', localPath);

          // 读取本地文件
          const fileData = await readFile(localPath);
          const fileName = localPath.split('/').pop() || 'image.jpg';
          const file = new File([fileData], fileName);

          console.log('[uploadImagesToCloud] 上传图片到 OSS:', fileName);

          // 上传到 OSS
          const response = await uploadDocumentFile(file);

          if (response.code === 200 && response.data) {
            const ossUrl = response.data;
            console.log('[uploadImagesToCloud] 上传成功，OSS URL:', ossUrl);

            // 递归替换 JSON 中的 URL
            updatedJson = replaceUrlInJson(updatedJson, assetUrl, ossUrl);
            uploadedCount++;
          } else {
            console.error('[uploadImagesToCloud] 上传失败:', response);
          }
        } catch (err) {
          console.error('[uploadImagesToCloud] 处理图片失败:', assetUrl, err);
        }
      }

      if (uploadedCount > 0) {
        // 更新编辑器内容
        documentEditorRef.replaceContent(updatedJson);
        successMessage(`已上传 ${uploadedCount} 张图片到云端`);
        console.log('[uploadImagesToCloud] 完成，共上传:', uploadedCount, '张图片');
      } else {
        errorMessage('图片上传失败');
      }
    } catch (err) {
      console.error('[uploadImagesToCloud] 上传失败:', err);
      errorMessage('上传图片到云端失败');
    } finally {
      isUploading.value = false;
    }
  };

  /**
   * 递归替换 JSON 对象中的 URL
   */
  const replaceUrlInJson = (obj: any, oldUrl: string, newUrl: string): any => {
    if (typeof obj === 'string') {
      return obj.replace(oldUrl, newUrl);
    }
    if (Array.isArray(obj)) {
      return obj.map(item => replaceUrlInJson(item, oldUrl, newUrl));
    }
    if (obj && typeof obj === 'object') {
      const newObj: any = {};
      for (const key in obj) {
        newObj[key] = replaceUrlInJson(obj[key], oldUrl, newUrl);
      }
      return newObj;
    }
    return obj;
  };

  return {
    isUploading,
    uploadImages
  };
}

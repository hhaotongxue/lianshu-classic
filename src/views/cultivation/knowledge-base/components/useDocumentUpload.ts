import { computed, type Ref } from 'vue';
import { saveMaterialFile, getDocMaterialsDir } from '@/core/workspace/materials-storage';
import type { Document } from '@/api/trajectory/document/documentData.ts';
import { successMessage, errorMessage } from '@/core/utils/messageUtils';

export function useDocumentUpload(
  readOnly: Ref<boolean>,
  documentData: Ref<Document | null>
) {
  /**
   * 获取文档的上传目标目录
   * 新文件上传到 /kb/知识库ID/文档ID/ 下
   */
  const getUploadDir = async () => {
    const kbId = documentData.value?.knowledgeBaseId;
    const docId = documentData.value?.id;
    if (!kbId) throw new Error('未找到知识库ID');
    if (!docId) throw new Error('未找到文档ID');
    return await getDocMaterialsDir(kbId, docId);
  };

  const customImageUploader = async (file: File) => {
    console.log('[useDocumentUpload] 开始上传图片到本地:', file.name);
    const dirPath = await getUploadDir();

    const material = await saveMaterialFile(dirPath, file);
    console.log('[useDocumentUpload] 图片已保存到本地:', material.path);
    console.log('[useDocumentUpload] 返回 URL:', material.url);
    return {
      errorCode: 0,
      data: {
        src: material.url,
        alt: file.name
      }
    };
  };

  const customVideoUploader = async (file: File) => {
    const dirPath = await getUploadDir();

    const material = await saveMaterialFile(dirPath, file);
    return {
      errorCode: 0,
      data: {
        src: material.url,
        poster: ''
      }
    };
  };

  const customAttachmentUploader = async (file: File) => {
    console.log('[useDocumentUpload] 开始上传附件到本地:', file.name);
    const dirPath = await getUploadDir();

    const material = await saveMaterialFile(dirPath, file);
    console.log('[useDocumentUpload] 附件已保存到本地:', material.path);
    return {
      errorCode: 0,
      data: {
        src: material.url
      }
    };
  };

  const imageConfig = computed(() => {
    if (readOnly.value) {
      return {
        uploader: () => Promise.reject(new Error('只读模式不支持上传')),
        maxSize: 30,
        acceptTypes: ['jpg', 'jpeg', 'png', 'gif', 'webp']
      };
    }
    return {
      uploader: customImageUploader,
      maxSize: 30,
      acceptTypes: ['jpg', 'jpeg', 'png', 'gif', 'webp']
    };
  });

  const videoConfig = computed(() => {
    if (readOnly.value) {
      return {
        uploader: () => Promise.reject(new Error('只读模式不支持上传')),
        maxSize: 200,
        acceptTypes: ['mp4', 'mov', 'avi', 'mkv', 'webm']
      };
    }
    return {
      uploader: customVideoUploader,
      maxSize: 200,
      acceptTypes: ['mp4', 'mov', 'avi', 'mkv', 'webm']
    };
  });

  const attachmentConfig = computed(() => {
    if (readOnly.value) {
      return {
        uploader: () => Promise.reject(new Error('只读模式不支持上传')),
        maxSize: 100,
      };
    }
    return {
      uploader: customAttachmentUploader,
      maxSize: 100,
      onDownload: async (fileUrl: string, fileName: string) => {
        try {
          // 将 Tauri asset URL 转回本地文件路径
          // https://asset.localhost/path/to/file -> /path/to/file
          const ASSET_PREFIXES = ['https://asset.localhost/', 'asset://localhost/'];
          let filePath = fileUrl;
          for (const prefix of ASSET_PREFIXES) {
            if (fileUrl.startsWith(prefix)) {
              filePath = decodeURIComponent(fileUrl.slice(prefix.length));
              break;
            }
          }

          // 弹出系统保存对话框让用户选择保存位置
          const { save } = await import('@tauri-apps/plugin-dialog');
          const { downloadDir } = await import('@tauri-apps/api/path');

          const defaultPath = await downloadDir();

          const savePath = await save({
            title: '保存附件',
            defaultPath: `${defaultPath}/${fileName}`,
          });

          if (!savePath) return; // 用户取消

          // 使用 Tauri fs API 复制文件到目标位置
          const { copyFile } = await import('@tauri-apps/plugin-fs');
          await copyFile(filePath, savePath);

          successMessage(`${savePath.split('/').pop()} 下载成功`, { zIndex: 200000 });
        } catch (error) {
          console.error('[useDocumentUpload] 附件下载失败:', error);
          errorMessage('附件下载失败', { zIndex: 200000 });
        }
      },
    };
  });

  return { imageConfig, videoConfig, attachmentConfig };
}


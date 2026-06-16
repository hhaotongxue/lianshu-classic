/**
 * useDocumentCRUD - 文档增删改查操作
 *
 * 负责：
 * - 创建文档
 * - 更新文档
 * - 删除文档
 * - 移动文档
 * - 重新排序
 */

import { type Ref } from 'vue';
import {
  saveDocumentAPI,
  deleteDocumentByIdAPI,
  saveDocumentSortAPI,
  moveDocumentToKnowledgeBaseAPI,
} from '@/api/trajectory/document/documentApi';
import { generateUUIDv7 } from '@/core/utils/uuid';
import type { Document } from './useDocumentTree';

export function useDocumentCRUD(
  knowledgeBaseId: Ref<string>,
  onDocumentCreated?: (doc: Document) => void,
  onDocumentUpdated?: (doc: Document) => void,
  onDocumentDeleted?: (id: string) => void
) {
  /**
   * 创建文档
   */
  const createDocument = async (documentData: Partial<Document>) => {
    if (!knowledgeBaseId.value) {
      throw new Error('知识库 ID 不能为空');
    }

    try {
      // 前端生成 UUID v7
      const id = generateUUIDv7();

      const data = {
        ...documentData,
        id,
        sort: 0, // 排在最前面
        knowledgeBaseId: knowledgeBaseId.value,
      };

      const response = await saveDocumentAPI(data);

      if (response.code === 200) {
        const newDoc: Document = {
          ...data,
          id,
          title: data.title || '无标题文档',
          children: [],
          createTime: new Date().toISOString(),
          updateTime: new Date().toISOString(),
        } as Document;

        // 触发回调
        onDocumentCreated?.(newDoc);

        console.log('✅ 新增文档成功:', newDoc.title);
        return newDoc;
      } else {
        throw new Error(response.msg || '创建文档失败');
      }
    } catch (err: any) {
      console.error('❌ 新增文档失败:', err.message);
      throw err;
    }
  };

  /**
   * 更新文档
   */
  const updateDocument = async (documentData: Partial<Document>) => {
    if (!documentData.id) {
      throw new Error('文档 ID 不能为空');
    }

    try {
      const response = await saveDocumentAPI(documentData);

      if (response.code === 200) {
        onDocumentUpdated?.(documentData as Document);
        console.log('✅ 修改文档成功');
        return true;
      } else {
        throw new Error(response.msg || '更新文档失败');
      }
    } catch (err: any) {
      console.error('❌ 修改文档失败:', err.message);
      throw err;
    }
  };

  /**
   * 删除文档
   */
  const deleteDocument = async (documentId: string) => {
    if (!documentId) {
      throw new Error('文档 ID 不能为空');
    }

    try {
      const response = await deleteDocumentByIdAPI(documentId);

      if (response.code === 200) {
        onDocumentDeleted?.(documentId);
        console.log('✅ 删除文档成功');
        return true;
      } else {
        throw new Error(response.msg || '删除文档失败');
      }
    } catch (err: any) {
      console.error('❌ 删除文档失败:', err.message);
      throw err;
    }
  };

  /**
   * 重新排序文档
   */
  const reorderDocuments = async (documents: Document[]) => {
    try {
      // 递归收集所有文档的排序参数（包括子文档）
      const collectSortParams = (docs: Document[], parentId = '0', startSort = 10) => {
        const params: Array<{ id: string; sort: number; parentId: string }> = [];
        let currentSort = startSort;

        for (const doc of docs) {
          if (doc.id) {
            params.push({
              id: doc.id,
              sort: currentSort,
              parentId: parentId,
            });

            currentSort += 10;

            if (doc.children && doc.children.length > 0) {
              const childParams = collectSortParams(doc.children, doc.id, 10);
              params.push(...childParams);
            }
          }
        }

        return params;
      };

      const sortParams = collectSortParams(documents);
      const response = await saveDocumentSortAPI(sortParams);

      if (response.code === 200) {
        console.log('✅ 拖动排序成功');
        return true;
      } else {
        throw new Error(response.msg || '保存排序失败');
      }
    } catch (err: any) {
      console.error('❌ 拖动排序失败:', err.message);
      throw err;
    }
  };

  /**
   * 移动文档到其他知识库
   */
  const moveDocument = async (
    documentId: string,
    targetKnowledgeBaseId: string,
    targetParentId: string | null
  ) => {
    try {
      const response = await moveDocumentToKnowledgeBaseAPI(
        documentId,
        targetKnowledgeBaseId,
        targetParentId
      );

      if (response.code === 200) {
        onDocumentDeleted?.(documentId);
        return true;
      } else {
        throw new Error(response.msg || '移动文档失败');
      }
    } catch (err: any) {
      console.error('[useDocumentCRUD] 移动文档失败:', err);
      throw err;
    }
  };

  return {
    createDocument,
    updateDocument,
    deleteDocument,
    reorderDocuments,
    moveDocument,
  };
}

/**
 * 笔记状态管理
 * 直接使用云端 API
 */

import { defineStore } from 'pinia'
import { ref } from 'vue'
import type {
  KnowledgeBase,
  KnowledgeBaseParam
} from '@/api/trajectory/knowledge-base/knowledgeBaseData.ts'
import type {
  Document,
  DocumentParam
} from '@/api/trajectory/document/documentData.ts'
import {
  saveKnowledgeBaseAPI,
  getKnowledgeBaseListAPI,
  getKnowledgeBaseByIdAPI,
  deleteKnowledgeBaseByIdAPI
} from '@/api/trajectory/knowledge-base/knowledgeBaseApi.ts'
import {
  saveDocumentAPI,
  getDocumentListAPI,
  getDocumentByIdAPI,
  deleteDocumentByIdAPI
} from '@/api/trajectory/document/documentApi.ts'

export const useNotesStore = defineStore('notes', () => {
  // 状态
  const knowledgeBases = ref<KnowledgeBase[]>([])
  const currentKnowledgeBase = ref<KnowledgeBase | null>(null)
  const documents = ref<Document[]>([])
  const currentDocument = ref<Document | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  // ========== 笔记 CRUD ==========

  /**
   * 保存笔记
   */
  async function saveKnowledgeBase(data: KnowledgeBaseParam): Promise<boolean> {
    try {
      loading.value = true
      error.value = null

      const result = await saveKnowledgeBaseAPI(data)

      if (result.code === 200) {
        // 重新加载列表
        await getKnowledgeBaseList({})
        return true
      } else {
        error.value = result.msg || 'Failed to save knowledgeBase'
        return false
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      console.error('Save knowledgeBase error:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * 获取笔记列表
   */
  async function getKnowledgeBaseList(params: KnowledgeBaseParam = {}): Promise<void> {
    try {
      loading.value = true
      error.value = null

      const result = await getKnowledgeBaseListAPI(params)

      if (result.code === 200) {
        knowledgeBases.value = result.data || []
      } else {
        error.value = result.msg || 'Failed to get knowledgeBase list'
        knowledgeBases.value = []
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      console.error('Get knowledgeBase list error:', err)
      knowledgeBases.value = []
    } finally {
      loading.value = false
    }
  }

  /**
   * 根据ID获取笔记
   */
  async function getKnowledgeBaseById(id: string): Promise<KnowledgeBase | null> {
    try {
      const result = await getKnowledgeBaseByIdAPI(id)

      if (result.code === 200) {
        currentKnowledgeBase.value = result.data
        return result.data
      } else {
        error.value = result.msg || 'Failed to get knowledgeBase by id'
        return null
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      console.error('Get knowledgeBase by id error:', err)
      return null
    }
  }

  /**
   * 删除笔记
   */
  async function deleteKnowledgeBase(id: string): Promise<boolean> {
    try {
      loading.value = true
      error.value = null

      const result = await deleteKnowledgeBaseByIdAPI(id)

      if (result.code === 200) {
        // 从本地状态中移除
        knowledgeBases.value = knowledgeBases.value.filter(b => b.id !== id)
        return true
      } else {
        error.value = result.msg || 'Failed to delete knowledgeBase'
        return false
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      console.error('Delete knowledgeBase error:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  // ========== 文档 CRUD ==========

  /**
   * 保存文档
   */
  async function saveDocument(data: DocumentParam): Promise<boolean> {
    try {
      loading.value = true
      error.value = null

      const result = await saveDocumentAPI(data)

      if (result.code === 200) {
        // 重新加载文档列表
        if (data.knowledgeBaseId) {
          await getDocumentList({ knowledgeBaseId: data.knowledgeBaseId })
        }
        return true
      } else {
        error.value = result.msg || 'Failed to save document'
        return false
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      console.error('Save document error:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * 获取文档列表
   */
  async function getDocumentList(params: DocumentParam = {}): Promise<void> {
    try {
      loading.value = true
      error.value = null

      const result = await getDocumentListAPI(params)

      if (result.code === 200) {
        documents.value = result.data || []
      } else {
        error.value = result.msg || 'Failed to get document list'
        documents.value = []
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      console.error('Get document list error:', err)
      documents.value = []
    } finally {
      loading.value = false
    }
  }

  /**
   * 根据ID获取文档
   */
  async function getDocumentById(id: string): Promise<Document | null> {
    try {
      const result = await getDocumentByIdAPI(id)

      if (result.code === 200) {
        currentDocument.value = result.data
        return result.data
      } else {
        error.value = result.msg || 'Failed to get document by id'
        return null
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      console.error('Get document by id error:', err)
      return null
    }
  }

  /**
   * 删除文档
   */
  async function deleteDocument(id: string): Promise<boolean> {
    try {
      loading.value = true
      error.value = null

      const result = await deleteDocumentByIdAPI(id)

      if (result.code === 200) {
        // 从本地状态中移除
        documents.value = documents.value.filter(d => d.id !== id)
        return true
      } else {
        error.value = result.msg || 'Failed to delete document'
        return false
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      console.error('Delete document error:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  return {
    // 状态
    knowledgeBases,
    currentKnowledgeBase,
    documents,
    currentDocument,
    loading,
    error,

    // 笔记方法
    saveKnowledgeBase,
    getKnowledgeBaseList,
    getKnowledgeBaseById,
    deleteKnowledgeBase,

    // 文档方法
    saveDocument,
    getDocumentList,
    getDocumentById,
    deleteDocument
  }
})

/**
 * useKnowledgeBase - 知识库数据管理
 *
 * 负责：
 * - 知识库基本信息的获取和更新
 */

import { ref, type Ref } from 'vue';
import {
  getKnowledgeBaseByIdAPI,
  saveKnowledgeBaseAPI
} from '@/api/trajectory/knowledge-base/knowledgeBaseApi';

export interface KnowledgeBase {
  id: string;
  name: string;
  title?: string;
  description?: string;
  cover?: string;
  createTime?: string;
  updateTime?: string;
  chapters?: any[];
}

export function useKnowledgeBase(knowledgeBaseId: Ref<string>) {
  const knowledgeBase = ref<KnowledgeBase | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  // ============ 基本信息 ============

  /**
   * 获取知识库详情
   */
  const fetchKnowledgeBase = async () => {
    if (!knowledgeBaseId.value) return;

    loading.value = true;
    error.value = null;

    try {
      const response = await getKnowledgeBaseByIdAPI(knowledgeBaseId.value);
      if (response.code === 200 && response.data) {
        knowledgeBase.value = response.data;
      } else {
        error.value = '获取知识库失败';
      }
    } catch (err: any) {
      error.value = err.message || '获取知识库时出错';
      console.error('[useKnowledgeBase] 获取失败:', err);
    } finally {
      loading.value = false;
    }
  };

  /**
   * 更新知识库信息
   */
  const updateKnowledgeBase = async (data: Partial<KnowledgeBase>) => {
    if (!knowledgeBase.value) return;

    try {
      const response = await saveKnowledgeBaseAPI({
        ...knowledgeBase.value,
        ...data,
      });

      if (response.code === 200) {
        // 更新本地状态
        knowledgeBase.value = {
          ...knowledgeBase.value,
          ...data,
        };
        return true;
      }
      return false;
    } catch (err) {
      console.error('[useKnowledgeBase] 更新失败:', err);
      return false;
    }
  };

  return {
    // 状态
    knowledgeBase,
    loading,
    error,

    // 基本操作
    fetchKnowledgeBase,
    updateKnowledgeBase,
  };
}

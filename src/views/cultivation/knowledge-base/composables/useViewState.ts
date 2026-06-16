/**
 * useViewState - 视图状态管理
 *
 * 负责：
 * - 当前视图切换（settings/contents/overview/materials）
 * - 当前选中的文档
 * - 视图历史记录
 */

import { ref, computed, watch, type Ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

export type ViewType = 'settings' | 'contents' | 'overview' | 'materials';

export function useViewState(knowledgeBaseId: Ref<string>) {
  const route = useRoute();
  const router = useRouter();

  // 当前视图
  const currentView = ref<ViewType>('settings');

  // 当前选中的文档 ID
  const activeDocumentId = ref<string | null>(null);

  /**
   * 切换视图
   */
  const switchView = (view: ViewType) => {
    currentView.value = view;

    // 如果切换到 settings 视图，清空选中的文档
    if (view === 'settings') {
      activeDocumentId.value = null;
    }
  };

  /**
   * 选中文档
   */
  const selectDocument = (documentId: string) => {
    activeDocumentId.value = documentId;
    currentView.value = 'contents';

    // 保存到 localStorage
    if (knowledgeBaseId.value) {
      localStorage.setItem(
        `last_selected_doc_${knowledgeBaseId.value}`,
        documentId
      );
    }

    // 更新 URL（可选）
    // router.replace({
    //   query: { ...route.query, documentId }
    // });
  };

  /**
   * 恢复上次选中的文档
   */
  const restoreLastSelection = (documents: any[]) => {
    if (!knowledgeBaseId.value) return;

    const lastSelectedId = localStorage.getItem(
      `last_selected_doc_${knowledgeBaseId.value}`
    );
    const queryDocumentId = route.query.documentId as string;

    // 辅助函数：检查 ID 是否存在于文档树中
    const checkDocExists = (docs: any[], id: string): boolean => {
      for (const doc of docs) {
        if (doc.id === id) return true;
        if (doc.children && doc.children.length > 0) {
          if (checkDocExists(doc.children, id)) return true;
        }
      }
      return false;
    };

    // 优先使用 URL 参数中的 documentId，其次使用 localStorage 中的记录
    let targetDocId: string | null = null;

    if (queryDocumentId && checkDocExists(documents, queryDocumentId)) {
      targetDocId = queryDocumentId;
    } else if (lastSelectedId && checkDocExists(documents, lastSelectedId)) {
      targetDocId = lastSelectedId;
    }

    if (targetDocId) {
      selectDocument(targetDocId);
    }
  };

  /**
   * 清空选中状态
   */
  const clearSelection = () => {
    activeDocumentId.value = null;
    currentView.value = 'settings';
  };

  return {
    // 状态
    currentView,
    activeDocumentId,

    // 方法
    switchView,
    selectDocument,
    restoreLastSelection,
    clearSelection,
  };
}

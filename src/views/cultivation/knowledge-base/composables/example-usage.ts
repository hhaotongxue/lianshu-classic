/**
 * KnowledgeBaseDetailPage 重构示例
 *
 * 展示如何使用新的 composables 简化页面逻辑
 */

import { ref, computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import {
  useKnowledgeBase,
  useDocumentTree,
  useDocumentCRUD,
  useViewState,
  useKnowledgeBaseStats,
} from './composables';

// ============ 示例用法 ============

export function setupKnowledgeBasePage() {
  const route = useRoute();
  const knowledgeBaseId = computed(() => route.params.id as string);

  // 1. 知识库数据管理
  const {
    knowledgeBase,
    loading: kbLoading,
    fetchKnowledgeBase,
    updateKnowledgeBase,
    // 描述编辑
    isEditingDescription,
    editingDescription,
    startEditDescription,
    cancelEditDescription,
    saveDescription,
    // 标签管理
    tags,
    isEditingTags,
    loadTags,
    startEditTags,
    stopEditTags,
    addTag,
    removeTag,
  } = useKnowledgeBase(knowledgeBaseId);

  // 2. 文档树管理
  const {
    documents,
    tree: documentTree,
    loading: docsLoading,
    fetchDocuments,
    findDocumentById,
    getDocumentPath,
  } = useDocumentTree(knowledgeBaseId);

  // 3. 文档 CRUD 操作
  const {
    createDocument,
    updateDocument,
    deleteDocument,
    reorderDocuments,
    moveDocument,
  } = useDocumentCRUD(
    knowledgeBaseId,
    // 回调：文档创建后
    (newDoc) => {
      documents.value = [newDoc, ...documents.value];
      selectDocument(newDoc.id);
    },
    // 回调：文档更新后
    (updatedDoc) => {
      const index = documents.value.findIndex(d => d.id === updatedDoc.id);
      if (index !== -1) {
        documents.value[index] = { ...documents.value[index], ...updatedDoc };
      }
    },
    // 回调：文档删除后
    (deletedId) => {
      documents.value = documents.value.filter(d => d.id !== deletedId);
    }
  );

  // 4. 视图状态管理
  const {
    currentView,
    activeDocumentId,
    switchView,
    selectDocument,
    restoreLastSelection,
  } = useViewState(knowledgeBaseId);

  // 5. 统计信息
  const {
    stats,
    formatWordCount,
    formatDate,
    formatDateTime,
  } = useKnowledgeBaseStats(documents);

  // ============ 初始化 ============

  const init = async () => {
    await Promise.all([
      fetchKnowledgeBase(),
      fetchDocuments(),
      loadTags(),
    ]);

    // 恢复上次选中的文档
    restoreLastSelection(documentTree.value);
  };

  // 监听路由变化
  watch(() => route.params.id, () => {
    if (route.params.id) {
      init();
    }
  }, { immediate: true });

  return {
    // 知识库
    knowledgeBase,
    kbLoading,
    updateKnowledgeBase,

    // 描述
    isEditingDescription,
    editingDescription,
    startEditDescription,
    cancelEditDescription,
    saveDescription,

    // 标签
    tags,
    isEditingTags,
    startEditTags,
    stopEditTags,
    addTag,
    removeTag,

    // 文档树
    documentTree,
    docsLoading,
    findDocumentById,
    getDocumentPath,

    // 文档操作
    createDocument,
    updateDocument,
    deleteDocument,
    reorderDocuments,
    moveDocument,

    // 视图
    currentView,
    activeDocumentId,
    switchView,
    selectDocument,

    // 统计
    stats,
    formatWordCount,
    formatDate,
    formatDateTime,
  };
}

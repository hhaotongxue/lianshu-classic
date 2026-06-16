<template>
  <div v-if="visible" class="modal-overlay" @click="handleClose">
    <div class="link-document-modal" @click.stop>
      <!-- 模态框头部 -->
      <div class="modal-header">
        <div class="header-content">
          <div class="header-icon">
            <Link class="icon" />
          </div>
          <div class="header-text">
            <h3 class="modal-title">关联文档</h3>
            <p class="modal-subtitle">选择要关联的文档或新建文档</p>
          </div>
        </div>
        <button class="close-btn" @click="handleClose">
          <X class="close-icon" />
        </button>
      </div>

      <!-- 模态框主体 - 左右布局 -->
      <div class="modal-body">
        <!-- 左侧：搜索 + 知识库列表 -->
        <div class="left-panel">
          <!-- 搜索框 -->
          <div class="search-section">
            <div class="search-input-wrapper">
              <Search class="search-icon" />
              <input
                v-model="searchQuery"
                type="text"
                class="search-input"
                placeholder="搜索知识库..."
              />
            </div>
          </div>

          <!-- 知识库列表 -->
          <div class="knowledge-base-section">
            <label class="section-label">选择知识库</label>
            <div class="knowledge-base-list">
              <div
                v-for="kb in filteredKnowledgeBases"
                :key="kb.id"
                class="knowledge-base-item"
                :class="{ active: selectedKnowledgeBase?.id === kb.id }"
                @click="selectKnowledgeBase(kb)"
              >
                <div class="kb-icon">
                  <BookOpen class="icon" />
                </div>
                <div class="kb-info">
                  <div class="kb-name">{{ kb.name }}</div>
                  <div class="kb-desc" v-if="kb.description">{{ kb.description }}</div>
                </div>
                <div class="kb-check" v-if="selectedKnowledgeBase?.id === kb.id">
                  <Check class="check-icon" />
                </div>
              </div>
              <div v-if="filteredKnowledgeBases.length === 0" class="empty-state">
                <Ghost class="empty-icon" />
                <p class="empty-text">没有找到知识库</p>
              </div>
            </div>
          </div>
        </div>

        <!-- 右侧：文档树 + 新建按钮 -->
        <div class="right-panel">
          <div v-if="selectedKnowledgeBase" class="document-section">
            <!-- 新建文档按钮 -->
            <div class="create-doc-section">
              <button class="btn-create-doc" @click="handleCreateDocument">
                <Plus class="icon" />
                <span>在此知识库新建文档</span>
              </button>
            </div>

            <label class="section-label">选择文档</label>

            <!-- 文档搜索 -->
            <div class="doc-search-wrapper">
              <Search class="search-icon" />
              <input
                v-model="docSearchQuery"
                type="text"
                class="doc-search-input"
                placeholder="搜索文档..."
              />
            </div>

            <div class="document-tree" v-if="filteredDocuments.length > 0">
              <div
                v-for="doc in filteredDocuments"
                :key="doc.id"
                class="tree-item"
              >
                <div
                  class="tree-node"
                  :class="{
                    active: selectedDocument?.id === doc.id,
                    'has-children': doc.children && doc.children.length > 0
                  }"
                  @click="selectDocument(doc)"
                >
                  <button
                    v-if="doc.children && doc.children.length > 0"
                    class="expand-btn"
                    @click.stop="toggleExpand(doc.id)"
                  >
                    <ChevronRight class="expand-icon" :class="{ expanded: expandedIds.includes(doc.id) }" />
                  </button>
                  <span class="expand-placeholder" v-else></span>
                  <FileText class="doc-icon" />
                  <span class="doc-title">{{ doc.title }}</span>
                  <div class="doc-check" v-if="selectedDocument?.id === doc.id">
                    <Check class="check-icon" />
                  </div>
                </div>

                <!-- 递归渲染子文档 -->
                <div
                  v-if="doc.children && doc.children.length > 0 && expandedIds.includes(doc.id)"
                  class="tree-children"
                >
                  <TreeNode
                    v-for="child in doc.children"
                    :key="child.id"
                    :document="child"
                    :selected-document="selectedDocument"
                    :expanded-ids="expandedIds"
                    @select="selectDocument"
                    @toggle-expand="toggleExpand"
                  />
                </div>
              </div>
            </div>

            <div v-else class="empty-tree">
              <Ghost class="empty-icon" />
              <p class="empty-text">{{ docSearchQuery ? '未找到匹配的文档' : '该知识库暂无文档' }}</p>
            </div>
          </div>

          <!-- 未选择知识库的提示 -->
          <div v-else class="no-selection">
            <BookOpen class="no-selection-icon" />
            <p class="no-selection-text">请先选择一个知识库</p>
          </div>
        </div>
      </div>

      <!-- 模态框底部 -->
      <div class="modal-footer">
        <button class="btn-cancel" @click="handleClose">取消</button>
        <button
          class="btn-confirm"
          :disabled="!selectedDocument || loading"
          @click="handleConfirm"
        >
          <Loader2 v-if="loading" class="loading-icon" />
          <span>{{ loading ? '关联中...' : '确定关联' }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import {
  Link,
  X,
  Search,
  BookOpen,
  Check,
  Ghost,
  FileText,
  ChevronRight,
  Loader2,
  Plus
} from 'lucide-vue-next';
import TreeNode from './LinkDocumentTreeNode.vue';
import { getKnowledgeBaseListAPI } from '@/api/trajectory/knowledge-base/knowledgeBaseApi';
import { getDocumentListAPI } from '@/api/trajectory/document/documentApi';

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['close', 'confirm', 'create-document']);

// 搜索
const searchQuery = ref('');
const docSearchQuery = ref('');

// 所有知识库列表
const allKnowledgeBases = ref([]);

// 选中的知识库
const selectedKnowledgeBase = ref(null);

// 选中的文档
const selectedDocument = ref(null);

// 目标知识库的文档列表
const targetDocuments = ref([]);

// 展开的文档ID列表
const expandedIds = ref([]);

// 加载状态
const loading = ref(false);
const loadingKnowledgeBases = ref(false);

// 过滤后的知识库列表
const filteredKnowledgeBases = computed(() => {
  let bases = allKnowledgeBases.value;

  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase();
    bases = bases.filter(kb =>
      kb.name.toLowerCase().includes(query) ||
      (kb.description && kb.description.toLowerCase().includes(query))
    );
  }

  return bases;
});

// 过滤后的文档列表（支持搜索）
const filteredDocuments = computed(() => {
  if (!docSearchQuery.value) {
    return targetDocuments.value;
  }

  const query = docSearchQuery.value.toLowerCase();

  // 递归过滤文档树
  const filterTree = (docs) => {
    return docs.reduce((acc, doc) => {
      const matchesSearch = doc.title.toLowerCase().includes(query);
      const filteredChildren = doc.children ? filterTree(doc.children) : [];

      if (matchesSearch || filteredChildren.length > 0) {
        acc.push({
          ...doc,
          children: filteredChildren
        });
      }

      return acc;
    }, []);
  };

  return filterTree(targetDocuments.value);
});

// 加载所有知识库
const loadAllKnowledgeBases = async () => {
  loadingKnowledgeBases.value = true;
  try {
    const response = await getKnowledgeBaseListAPI();
    if (response.code === 200 && response.data) {
      allKnowledgeBases.value = response.data;
    }
  } catch (error) {
    console.error('加载知识库列表失败:', error);
  } finally {
    loadingKnowledgeBases.value = false;
  }
};

// 选择知识库
const selectKnowledgeBase = async (kb) => {
  selectedKnowledgeBase.value = kb;
  selectedDocument.value = null;
  expandedIds.value = [];
  docSearchQuery.value = '';

  // 加载该知识库的文档列表
  await loadTargetDocuments(kb.id);
};

// 加载目标知识库的文档列表
const loadTargetDocuments = async (knowledgeBaseId) => {
  try {
    const response = await getDocumentListAPI({ knowledgeBaseId });
    if (response.code === 200 && response.data) {
      // 构建树形结构
      targetDocuments.value = buildDocumentTree(response.data);
    } else {
      targetDocuments.value = [];
    }
  } catch (error) {
    console.error('加载文档列表失败:', error);
    targetDocuments.value = [];
  }
};

// 构建文档树形结构
const buildDocumentTree = (documents) => {
  const documentMap = {};
  const rootNodes = [];

  // 初始化Map
  documents.forEach(doc => {
    documentMap[doc.id] = { ...doc, children: [] };
  });

  // 建立父子关系
  documents.forEach(doc => {
    const node = documentMap[doc.id];
    if (doc.parentId && doc.parentId !== '0') {
      if (documentMap[doc.parentId]) {
        documentMap[doc.parentId].children.push(node);
      } else {
        rootNodes.push(node);
      }
    } else {
      rootNodes.push(node);
    }
  });

  // 递归排序
  const sortNodes = (nodes) => {
    nodes.sort((a, b) => (a.sort || 0) - (b.sort || 0));
    nodes.forEach(node => {
      if (node.children && node.children.length > 0) {
        sortNodes(node.children);
      }
    });
    return nodes;
  };

  return sortNodes(rootNodes);
};

// 选择文档
const selectDocument = (doc) => {
  if (selectedDocument.value?.id === doc.id) {
    selectedDocument.value = null; // 取消选择
  } else {
    selectedDocument.value = doc;
  }
};

// 切换展开/收起
const toggleExpand = (docId) => {
  const index = expandedIds.value.indexOf(docId);
  if (index > -1) {
    expandedIds.value.splice(index, 1);
  } else {
    expandedIds.value.push(docId);
  }
};

// 新建文档
const handleCreateDocument = () => {
  if (!selectedKnowledgeBase.value) return;

  emit('create-document', {
    knowledgeBaseId: selectedKnowledgeBase.value.id,
    knowledgeBaseName: selectedKnowledgeBase.value.name
  });
};

// 关闭弹窗
const handleClose = () => {
  if (!loading.value) {
    emit('close');
    resetState();
  }
};

// 确认关联
const handleConfirm = () => {
  if (!selectedDocument.value || loading.value) return;

  emit('confirm', {
    documentId: selectedDocument.value.id,
    documentTitle: selectedDocument.value.title,
    knowledgeBaseId: selectedKnowledgeBase.value.id
  });
};

// 重置状态
const resetState = () => {
  searchQuery.value = '';
  docSearchQuery.value = '';
  selectedKnowledgeBase.value = null;
  selectedDocument.value = null;
  targetDocuments.value = [];
  expandedIds.value = [];
  loading.value = false;
};

// 监听 visible 变化
watch(() => props.visible, (newVal) => {
  if (newVal) {
    // 弹窗打开时加载知识库列表
    loadAllKnowledgeBases();
  } else {
    resetState();
  }
});

// 暴露方法给父组件
defineExpose({
  setLoading: (val) => {
    loading.value = val;
  }
});
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  animation: fadeIn 0.2s ease;
}

.link-document-modal {
  background: var(--color-bg-primary);
  border-radius: 16px;
  border: 1px solid var(--color-border);
  width: 90%;
  max-width: 900px;
  height: 600px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  animation: slideUp 0.3s ease;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  border-bottom: 1px solid var(--color-border);
}

.header-content {
  display: flex;
  align-items: center;
  gap: 16px;
}

.header-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: var(--color-bg-secondary);
  display: flex;
  align-items: center;
  justify-content: center;

  .icon {
    width: 20px;
    height: 20px;
    color: var(--color-primary);
  }
}

.header-text {
  .modal-title {
    font-size: 18px;
    font-weight: 600;
    color: var(--color-text-primary);
    margin: 0 0 2px 0;
  }

  .modal-subtitle {
    font-size: 13px;
    color: var(--color-text-secondary);
    margin: 0;
  }
}

.close-btn {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;

  &:hover {
    background: var(--color-bg-hover);
    color: var(--color-text-primary);
  }

  .close-icon {
    width: 20px;
    height: 20px;
  }
}

.modal-body {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: row;
  gap: 0;
  min-height: 0;
}

.left-panel {
  width: 40%;
  padding: 24px;
  border-right: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  gap: 20px;
  overflow-y: auto;
}

.right-panel {
  width: 60%;
  padding: 24px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.no-selection {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 40px 20px;

  .no-selection-icon {
    width: 64px;
    height: 64px;
    color: var(--color-text-tertiary);
    margin-bottom: 16px;
  }

  .no-selection-text {
    font-size: 14px;
    color: var(--color-text-secondary);
    margin: 0;
  }
}

.search-section {
  .search-input-wrapper {
    position: relative;

    .search-icon {
      position: absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      width: 18px;
      height: 18px;
      color: var(--color-text-tertiary);
    }

    .search-input {
      width: 100%;
      padding: 10px 12px 10px 40px;
      border: 1px solid var(--color-border);
      border-radius: 8px;
      background: var(--color-bg-secondary);
      color: var(--color-text-primary);
      font-size: 14px;
      transition: all 0.2s;

      &:focus {
        outline: none;
        border-color: var(--color-primary);
        background: var(--color-bg-primary);
      }

      &::placeholder {
        color: var(--color-text-tertiary);
      }
    }
  }
}

.section-label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
  margin-bottom: 12px;
}

.knowledge-base-section {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;

  .knowledge-base-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    overflow-y: auto;
    padding: 4px;
    flex: 1;
    min-height: 0;
  }

  .knowledge-base-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    border: 1px solid var(--color-border);
    border-radius: 8px;
    background: var(--color-bg-secondary);
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
      background: var(--color-bg-hover);
      border-color: var(--color-primary);
    }

    &.active {
      background: var(--color-primary-bg);
      border-color: var(--color-primary);
    }

    .kb-icon {
      width: 40px;
      height: 40px;
      border-radius: 8px;
      background: var(--color-bg-primary);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      .icon {
        width: 20px;
        height: 20px;
        color: var(--color-primary);
      }
    }

    .kb-info {
      flex: 1;
      min-width: 0;

      .kb-name {
        font-size: 14px;
        font-weight: 500;
        color: var(--color-text-primary);
        margin-bottom: 2px;
      }

      .kb-desc {
        font-size: 12px;
        color: var(--color-text-secondary);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }

    .kb-check {
      flex-shrink: 0;

      .check-icon {
        width: 20px;
        height: 20px;
        color: var(--color-primary);
      }
    }
  }
}

.document-section {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;

  .create-doc-section {
    margin-bottom: 16px;
    flex-shrink: 0;

    .btn-create-doc {
      width: 100%;
      padding: 12px 16px;
      border: 1px dashed var(--color-border);
      border-radius: 8px;
      background: var(--color-bg-secondary);
      color: var(--color-primary);
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: all 0.2s;

      &:hover {
        background: var(--color-primary-bg);
        border-color: var(--color-primary);
      }

      .icon {
        width: 18px;
        height: 18px;
      }
    }
  }

  .doc-search-wrapper {
    position: relative;
    margin-bottom: 12px;
    flex-shrink: 0;

    .search-icon {
      position: absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      width: 16px;
      height: 16px;
      color: var(--color-text-tertiary);
    }

    .doc-search-input {
      width: 100%;
      padding: 8px 12px 8px 36px;
      border: 1px solid var(--color-border);
      border-radius: 8px;
      background: var(--color-bg-secondary);
      color: var(--color-text-primary);
      font-size: 13px;
      transition: all 0.2s;

      &:focus {
        outline: none;
        border-color: var(--color-primary);
        background: var(--color-bg-primary);
      }

      &::placeholder {
        color: var(--color-text-tertiary);
      }
    }
  }

  .document-tree {
    border: 1px solid var(--color-border);
    border-radius: 8px;
    padding: 8px;
    background: var(--color-bg-secondary);
    overflow-y: auto;
    flex: 1;
    min-height: 0;
  }

  .tree-item {
    .tree-node {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        background: var(--color-bg-hover);
      }

      &.active {
        background: var(--color-primary-bg);
      }

      .expand-btn {
        width: 20px;
        height: 20px;
        border: none;
        background: transparent;
        padding: 0;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--color-text-tertiary);
        transition: all 0.2s;

        &:hover {
          color: var(--color-text-primary);
        }

        .expand-icon {
          width: 16px;
          height: 16px;
          transition: transform 0.2s;

          &.expanded {
            transform: rotate(90deg);
          }
        }
      }

      .expand-placeholder {
        width: 20px;
        height: 20px;
      }

      .doc-icon {
        width: 16px;
        height: 16px;
        color: var(--color-text-tertiary);
        flex-shrink: 0;
      }

      .doc-title {
        flex: 1;
        font-size: 14px;
        color: var(--color-text-primary);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .doc-check {
        flex-shrink: 0;

        .check-icon {
          width: 18px;
          height: 18px;
          color: var(--color-primary);
        }
      }
    }

    .tree-children {
      margin-left: 28px;
    }
  }

  .empty-tree {
    padding: 40px 20px;
    text-align: center;

    .empty-icon {
      width: 48px;
      height: 48px;
      color: var(--color-text-tertiary);
      margin: 0 auto 12px;
    }

    .empty-text {
      font-size: 14px;
      color: var(--color-text-secondary);
      margin: 0;
    }
  }
}

.empty-state {
  padding: 40px 20px;
  text-align: center;

  .empty-icon {
    width: 48px;
    height: 48px;
    color: var(--color-text-tertiary);
    margin: 0 auto 12px;
  }

  .empty-text {
    font-size: 14px;
    color: var(--color-text-secondary);
    margin: 0;
  }
}

.modal-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  padding: 20px 24px;
  border-top: 1px solid var(--color-border);

  button {
    padding: 10px 24px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
    border: none;
    display: flex;
    align-items: center;
    gap: 8px;

    &.btn-cancel {
      background: var(--color-bg-secondary);
      color: var(--color-text-primary);

      &:hover {
        background: var(--color-bg-hover);
      }
    }

    &.btn-confirm {
      background: var(--color-primary);
      color: white;

      &:hover:not(:disabled) {
        opacity: 0.9;
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .loading-icon {
        width: 16px;
        height: 16px;
        animation: spin 1s linear infinite;
      }
    }
  }
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>


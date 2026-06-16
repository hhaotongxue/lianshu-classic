<template>
  <div v-if="visible" class="modal-overlay" @click="handleClose">
    <div class="archive-flash-modal" @click.stop>
      <!-- 模态框头部 -->
      <div class="modal-header">
        <div class="header-content">
          <div class="header-icon">
            <Archive class="icon" />
          </div>
          <div class="header-text">
            <h3 class="modal-title">归档到知识库</h3>
            <p class="modal-subtitle">选择知识库和目标文档</p>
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

          <div class="knowledge-base-section">
            <label class="section-label">选择目标知识库</label>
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

        <!-- 右侧：文档选择 -->
        <div class="right-panel">
          <div v-if="selectedKnowledgeBase" class="document-section">
            <label class="section-label">选择目标文档（可选）</label>
            <div class="position-hint">
              <Info class="hint-icon" />
              <span>选择文档后可追加内容或新建子文档；不选则新建在根级别</span>
            </div>

            <!-- 文档树 -->
            <div class="document-tree" v-if="targetDocuments.length > 0">
              <ArchiveDocTreeNode
                v-for="doc in targetDocuments"
                :key="doc.id"
                :document="doc"
                :selected-doc-id="selectedDocId"
                :expanded-ids="expandedIds"
                @select="selectDoc"
                @toggle-expand="toggleExpand"
              />
            </div>

            <div v-else class="empty-tree">
              <Ghost class="empty-icon" />
              <p class="empty-text">该知识库暂无文档</p>
            </div>
          </div>

          <div v-else class="no-selection">
            <BookOpen class="no-selection-icon" />
            <p class="no-selection-text">请先选择一个知识库</p>
          </div>
        </div>
      </div>

      <!-- 模态框底部 -->
      <div class="modal-footer">
        <button class="btn-cancel" @click="handleClose">取消</button>
        <div class="footer-actions" v-if="selectedKnowledgeBase">
          <!-- 追加到文档（仅当选了文档时可用） -->
          <button
            class="btn-append"
            :disabled="!selectedDocId || loading"
            @click="handleConfirm('append')"
          >
            <Loader2 v-if="loading === 'append'" class="loading-icon" />
            <span>{{ loading === 'append' ? '归档中...' : '追加到此文档' }}</span>
          </button>
          <!-- 新建文档 -->
          <button
            class="btn-confirm"
            :disabled="!!loading"
            @click="handleConfirm('new')"
          >
            <Loader2 v-if="loading === 'new'" class="loading-icon" />
            <span>{{ loading === 'new' ? '归档中...' : (selectedDocId ? '新建子文档' : '新建文档') }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import {
  Archive,
  X,
  Search,
  BookOpen,
  Check,
  Ghost,
  Info,
  Loader2
} from 'lucide-vue-next';
import ArchiveDocTreeNode from './ArchiveDocTreeNode.vue';
import { getKnowledgeBaseListAPI } from '@/api/trajectory/knowledge-base/knowledgeBaseApi';
import { getDocumentListAPI, getDocumentByIdAPI, saveDocumentAPI } from '@/api/trajectory/document/documentApi';

const props = defineProps({
  visible: { type: Boolean, default: false },
  flash: { type: Object, default: null }
});

const emit = defineEmits(['close', 'archived']);

const searchQuery = ref('');
const allKnowledgeBases = ref([]);
const selectedKnowledgeBase = ref(null);
const selectedDocId = ref(null);
const targetDocuments = ref([]);
const expandedIds = ref([]);
const loading = ref(null); // null | 'append' | 'new'

const filteredKnowledgeBases = computed(() => {
  if (!searchQuery.value) return allKnowledgeBases.value;
  const q = searchQuery.value.toLowerCase();
  return allKnowledgeBases.value.filter(kb =>
    kb.name.toLowerCase().includes(q) ||
    (kb.description && kb.description.toLowerCase().includes(q))
  );
});

const loadAllKnowledgeBases = async () => {
  try {
    const response = await getKnowledgeBaseListAPI();
    if (response.code === 200 && response.data) {
      allKnowledgeBases.value = response.data;
    }
  } catch (error) {
    console.error('加载知识库列表失败:', error);
  }
};

const selectKnowledgeBase = async (kb) => {
  selectedKnowledgeBase.value = kb;
  selectedDocId.value = null;
  expandedIds.value = [];
  await loadTargetDocuments(kb.id);
};

const loadTargetDocuments = async (knowledgeBaseId) => {
  try {
    const response = await getDocumentListAPI({ knowledgeBaseId });
    if (response.code === 200 && response.data) {
      targetDocuments.value = buildDocumentTree(response.data);
    } else {
      targetDocuments.value = [];
    }
  } catch (error) {
    console.error('加载文档列表失败:', error);
    targetDocuments.value = [];
  }
};

const buildDocumentTree = (documents) => {
  const map = {};
  const roots = [];
  documents.forEach(doc => { map[doc.id] = { ...doc, children: [] }; });
  documents.forEach(doc => {
    const node = map[doc.id];
    if (doc.parentId && doc.parentId !== '0') {
      if (map[doc.parentId]) map[doc.parentId].children.push(node);
      else roots.push(node);
    } else {
      roots.push(node);
    }
  });
  const sort = (nodes) => {
    nodes.sort((a, b) => (a.sort || 0) - (b.sort || 0));
    nodes.forEach(n => n.children.length && sort(n.children));
    return nodes;
  };
  return sort(roots);
};

const selectDoc = (docId) => {
  selectedDocId.value = selectedDocId.value === docId ? null : docId;
};

const toggleExpand = (docId) => {
  const idx = expandedIds.value.indexOf(docId);
  if (idx > -1) expandedIds.value.splice(idx, 1);
  else expandedIds.value.push(docId);
};

// 用闪念的创建时间格式化日期（正文标题用）
const formatFlashDate = () => {
  const dateStr = props.flash?.createTime;
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
};

// 当前归档时间（新建文档标题用）
const formatTodayDate = () => {
  const now = new Date();
  return `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
};

const handleClose = () => {
  if (!loading.value) {
    emit('close');
    resetState();
  }
};

const handleConfirm = async (mode) => {
  if (!selectedKnowledgeBase.value || loading.value) return;
  if (mode === 'append' && !selectedDocId.value) return;

  loading.value = mode;

  try {
    const flashDateLabel = formatFlashDate();   // 闪念创建日期
    const archiveDateLabel = formatTodayDate(); // 归档当天日期
    const flashContent = props.flash?.contentMd || '';
    // 正文内容块：一级标题 + 闪念内容
    const contentBlock = `## ${flashDateLabel} 来自闪念\n\n${flashContent}`;

    if (mode === 'append') {
      // 追加到已有文档
      const res = await getDocumentByIdAPI(selectedDocId.value);
      if (res.code !== 200) throw new Error(res.msg || '获取文档失败');
      const existing = res.data;
      await saveDocumentAPI({
        id: existing.id,
        knowledgeBaseId: existing.knowledgeBaseId,
        title: existing.title,
        contentMd: (existing.contentMd || '') + `\n\n${contentBlock}`,
      });
    } else {
      // 新建文档，标题：归档日期 + 闪念归档
      await saveDocumentAPI({
        knowledgeBaseId: selectedKnowledgeBase.value.id,
        parentId: selectedDocId.value || null,
        title: `${archiveDateLabel} 闪念归档`,
        contentMd: contentBlock,
      });
    }

    emit('archived');
    handleClose();
  } catch (error) {
    console.error('归档失败:', error);
  } finally {
    loading.value = null;
  }
};

const resetState = () => {
  searchQuery.value = '';
  selectedKnowledgeBase.value = null;
  selectedDocId.value = null;
  targetDocuments.value = [];
  expandedIds.value = [];
  loading.value = null;
};

watch(() => props.visible, (newVal) => {
  if (newVal) loadAllKnowledgeBases();
  else resetState();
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
  z-index: 1000;
  animation: fadeIn 0.2s ease;
}

.archive-flash-modal {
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
      box-sizing: border-box;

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

  .position-hint {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    background: var(--color-info-bg);
    border-radius: 8px;
    margin-bottom: 12px;
    flex-shrink: 0;

    .hint-icon {
      width: 16px;
      height: 16px;
      color: var(--color-info);
      flex-shrink: 0;
    }

    span {
      font-size: 13px;
      color: var(--color-info);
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
  justify-content: space-between;
  padding: 20px 24px;
  border-top: 1px solid var(--color-border);
}

.footer-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.modal-footer button,
.footer-actions button {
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
}

.btn-cancel {
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);

  &:hover {
    background: var(--color-bg-hover);
  }
}

.btn-append {
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  border: 1px solid var(--color-border) !important;

  &:hover:not(:disabled) {
    background: var(--color-bg-hover);
    border-color: var(--color-primary) !important;
    color: var(--color-primary);
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.btn-confirm {
  background: var(--color-primary);
  color: white;

  &:hover:not(:disabled) {
    opacity: 0.9;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.loading-icon {
  width: 16px;
  height: 16px;
  animation: spin 1s linear infinite;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>

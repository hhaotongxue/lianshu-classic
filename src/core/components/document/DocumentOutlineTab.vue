<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { FileText, ChevronRight, X } from 'lucide-vue-next';
import type { Document } from '@/api/trajectory/document/documentData';
import DocumentEditor from '@/views/cultivation/knowledge-base/components/DocumentEditor.vue';

interface Props {
  documentTree?: Document | null;
  isLoading?: boolean;
  rootDocumentId?: string; // 顶级文档 ID，用于 localStorage key
}

interface Emits {
  (e: 'update:selectedDocumentIds', ids: Set<string>): void;
}

interface StoredSelection {
  selected: boolean;
  timestamp: number;
}

interface OutlineNode {
  id: string;
  title: string;
  wordCount?: number;
  updateTime?: string;
  children?: OutlineNode[];
  level: number;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 选中的文档 ID 集合
const selectedDocumentIds = ref<Set<string>>(new Set());

// 预览弹窗相关
const showPreviewModal = ref(false);
const previewDocumentId = ref<string | null>(null);

// 一周的毫秒数
const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// 生成 localStorage key
const getStorageKey = (documentId: string): string => {
  const rootId = props.rootDocumentId || 'unknown';
  return `doc_outline_selection_${rootId}_${documentId}`;
};

// 从 localStorage 读取选中状态
const loadSelectionFromStorage = (documentId: string): boolean | null => {
  try {
    const key = getStorageKey(documentId);
    const stored = localStorage.getItem(key);
    if (!stored) return null;

    const data: StoredSelection = JSON.parse(stored);
    const now = Date.now();

    // 检查是否过期（超过一周）
    if (now - data.timestamp > ONE_WEEK_MS) {
      localStorage.removeItem(key);
      return null;
    }

    return data.selected;
  } catch (e) {
    console.warn('读取文档选中状态失败:', e);
    return null;
  }
};

// 保存选中状态到 localStorage
const saveSelectionToStorage = (documentId: string, selected: boolean) => {
  try {
    const key = getStorageKey(documentId);
    const data: StoredSelection = {
      selected,
      timestamp: Date.now()
    };
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.warn('保存文档选中状态失败:', e);
  }
};

// 递归构建大纲树
const buildOutlineTree = (doc: Document, level: number = 0): OutlineNode => {
  return {
    id: doc.id || '',
    title: doc.title || '无标题',
    wordCount: doc.wordCount || 0,
    updateTime: doc.updateTime ? new Date(doc.updateTime).toLocaleDateString('zh-CN') : '',
    children: doc.children ? doc.children.map(child => buildOutlineTree(child, level + 1)) : [],
    level
  };
};

// 递归收集所有文档 ID，并从 localStorage 恢复选中状态
const collectAllDocumentIds = (node: OutlineNode, ids: Set<string> = new Set()): Set<string> => {
  if (node.id) {
    // 从 localStorage 读取该文档的选中状态
    const storedSelection = loadSelectionFromStorage(node.id);

    // 如果有存储的状态，使用存储的状态；否则默认选中
    if (storedSelection !== null) {
      if (storedSelection) {
        ids.add(node.id);
      }
      // 如果 storedSelection 为 false，则不添加到 ids 中
    } else {
      // 没有存储状态，默认选中
      ids.add(node.id);
    }
  }
  if (node.children && node.children.length > 0) {
    node.children.forEach(child => collectAllDocumentIds(child, ids));
  }
  return ids;
};

// 构建大纲树
const outlineNodes = computed(() => {
  if (!props.documentTree) return [];
  return [buildOutlineTree(props.documentTree)];
});

// 初始化选中状态（默认全选）
// 同时监听 documentTree 和 rootDocumentId，确保两者都存在时才初始化
watch([() => props.documentTree, () => props.rootDocumentId], ([newTree, rootId]) => {
  // 只有当 documentTree 和 rootDocumentId 都存在时才初始化
  if (newTree && rootId) {
    const allIds = new Set<string>();
    const nodes = [buildOutlineTree(newTree)];
    nodes.forEach(node => collectAllDocumentIds(node, allIds));
    selectedDocumentIds.value = allIds;
    emit('update:selectedDocumentIds', selectedDocumentIds.value);
  }
}, { immediate: true });

// 切换文档选中状态
const toggleDocumentSelection = (documentId: string) => {
  const isCurrentlySelected = selectedDocumentIds.value.has(documentId);

  if (isCurrentlySelected) {
    selectedDocumentIds.value.delete(documentId);
    saveSelectionToStorage(documentId, false);
  } else {
    selectedDocumentIds.value.add(documentId);
    saveSelectionToStorage(documentId, true);
  }

  // 触发响应式更新
  selectedDocumentIds.value = new Set(selectedDocumentIds.value);
  emit('update:selectedDocumentIds', selectedDocumentIds.value);
};

// 检查文档是否被选中
const isDocumentSelected = (documentId: string) => {
  return selectedDocumentIds.value.has(documentId);
};

// 格式化字数
const formatWordCount = (count?: number) => {
  if (!count || count === 0) return '0 字';
  if (count < 1000) return `${count} 字`;
  if (count < 10000) return `${(count / 1000).toFixed(1)}k 字`;
  return `${(count / 10000).toFixed(1)}万 字`;
};

// 打开预览弹窗
const openPreview = (documentId: string) => {
  previewDocumentId.value = documentId;
  showPreviewModal.value = true;
};

// 关闭预览弹窗
const closePreview = () => {
  showPreviewModal.value = false;
  previewDocumentId.value = null;
};
</script>

<template>
  <div class="outline-tab">
    <div class="outline-header">
      <h3 class="outline-title">文档结构</h3>
      <p class="outline-desc">当前文档及所有子文档的目录树结构</p>
    </div>

    <div class="outline-content">
      <div v-if="isLoading" class="outline-loading">
        <div class="loading-spinner"></div>
        <p class="loading-text">加载中...</p>
      </div>

      <div v-else-if="outlineNodes && outlineNodes.length > 0" class="outline-tree">
        <!-- 递归渲染大纲节点 -->
        <template v-for="node in outlineNodes" :key="node.id">
          <div class="tree-item">
            <div class="tree-item-content">
              <div class="tree-item-info">
                <span class="tree-item-title" @click="openPreview(node.id)">{{ node.title }}</span>
                <span class="tree-item-wordcount">{{ formatWordCount(node.wordCount) }}</span>
              </div>
              <div class="tree-item-spacer"></div>
              <div class="tree-item-meta">
                <span class="tree-item-time">{{ node.updateTime }}</span>
                <label class="switch-wrapper">
                  <input
                    type="checkbox"
                    :checked="isDocumentSelected(node.id)"
                    @change="toggleDocumentSelection(node.id)"
                    class="switch-input"
                  />
                  <span class="switch-slider"></span>
                </label>
              </div>
            </div>

            <!-- 子文档 -->
            <div v-if="node.children && node.children.length > 0" class="tree-children">
              <template v-for="child in node.children" :key="child.id">
                <div class="tree-item tree-child" :style="{ '--indent-level': 1 }">
                  <div class="tree-item-content">
                    <div class="tree-item-info">
                      <span class="tree-item-title" @click="openPreview(child.id)">{{ child.title }}</span>
                      <span class="tree-item-wordcount">{{ formatWordCount(child.wordCount) }}</span>
                    </div>
                    <div class="tree-item-spacer"></div>
                    <div class="tree-item-meta">
                      <span class="tree-item-time">{{ child.updateTime }}</span>
                      <label class="switch-wrapper">
                        <input
                          type="checkbox"
                          :checked="isDocumentSelected(child.id)"
                          @change="toggleDocumentSelection(child.id)"
                          class="switch-input"
                        />
                        <span class="switch-slider"></span>
                      </label>
                    </div>
                  </div>

                  <!-- 递归渲染子文档的子文档 -->
                  <div v-if="child.children && child.children.length > 0" class="tree-children">
                    <template v-for="grandChild in child.children" :key="grandChild.id">
                      <div class="tree-item tree-child" :style="{ '--indent-level': 2 }">
                        <div class="tree-item-content">
                          <div class="tree-item-info">
                            <span class="tree-item-title" @click="openPreview(grandChild.id)">{{ grandChild.title }}</span>
                            <span class="tree-item-wordcount">{{ formatWordCount(grandChild.wordCount) }}</span>
                          </div>
                          <div class="tree-item-spacer"></div>
                          <div class="tree-item-meta">
                            <span class="tree-item-time">{{ grandChild.updateTime }}</span>
                            <label class="switch-wrapper">
                              <input
                                type="checkbox"
                                :checked="isDocumentSelected(grandChild.id)"
                                @change="toggleDocumentSelection(grandChild.id)"
                                class="switch-input"
                              />
                              <span class="switch-slider"></span>
                            </label>
                          </div>
                        </div>

                        <!-- 第三层子文档 -->
                        <div v-if="grandChild.children && grandChild.children.length > 0" class="tree-children">
                          <template v-for="greatGrandChild in grandChild.children" :key="greatGrandChild.id">
                            <div class="tree-item tree-child" :style="{ '--indent-level': 3 }">
                              <div class="tree-item-content">
                                <div class="tree-item-info">
                                  <span class="tree-item-title" @click="openPreview(greatGrandChild.id)">{{ greatGrandChild.title }}</span>
                                  <span class="tree-item-wordcount">{{ formatWordCount(greatGrandChild.wordCount) }}</span>
                                </div>
                                <div class="tree-item-spacer"></div>
                                <div class="tree-item-meta">
                                  <span class="tree-item-time">{{ greatGrandChild.updateTime }}</span>
                                  <label class="switch-wrapper">
                                    <input
                                      type="checkbox"
                                      :checked="isDocumentSelected(greatGrandChild.id)"
                                      @change="toggleDocumentSelection(greatGrandChild.id)"
                                      class="switch-input"
                                    />
                                    <span class="switch-slider"></span>
                                  </label>
                                </div>
                              </div>
                            </div>
                          </template>
                        </div>
                      </div>
                    </template>
                  </div>
                </div>
              </template>
            </div>
          </div>
        </template>
      </div>

      <div v-else class="outline-empty">
        <FileText class="empty-icon" />
        <p class="empty-text">暂无文档</p>
      </div>
    </div>
  </div>

  <!-- 文档预览弹窗 -->
  <transition name="modal-fade">
    <div v-if="showPreviewModal" class="preview-modal-overlay" @click="closePreview">
      <transition name="modal-slide">
        <div
          v-if="showPreviewModal"
          class="preview-modal"
          @click.stop
        >
          <!-- 关闭按钮 -->
          <button class="preview-close-btn" @click="closePreview">
            <X class="close-icon" />
          </button>

          <!-- 编辑器容器 -->
          <div class="preview-editor-container">
            <DocumentEditor
              v-if="previewDocumentId"
              :document-id="previewDocumentId"
              :readOnly="true"
              :scrollable="true"
            />
          </div>
        </div>
      </transition>
    </div>
  </transition>
</template>

<style scoped lang="less">
.outline-tab {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.outline-header {
  padding: 24px 32px;
  border-bottom: 1px solid var(--color-border, #e5e7eb);
}

.outline-title {
  margin: 0 0 8px 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary, #1f2937);
}

.outline-desc {
  margin: 0;
  font-size: 14px;
  color: var(--color-text-secondary, #6b7280);
}

.outline-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px 32px;
}

.outline-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid var(--color-border, #e5e7eb);
  border-top-color: var(--color-primary, #f08080);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-bottom: 16px;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.loading-text {
  margin: 0;
  font-size: 14px;
  color: var(--color-text-secondary, #6b7280);
}

.outline-tree {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 统一的列表项样式 */
.tree-item {
  display: flex;
  flex-direction: column;
  width: 100%;
  box-sizing: border-box;
}

/* 统一所有item之间的间距 */
.tree-item + .tree-item {
  margin-top: 12px;
}

/* 父级item和它的子级容器之间的间距 */
.tree-item > .tree-children {
  margin-top: 12px;
}

/* 第一个子级和容器之间不需要额外间距 */
.tree-children > .tree-child:first-child {
  margin-top: 0;
}

/* hover时高亮标题 */
.tree-item:hover > .tree-item-content .tree-item-title {
  color: var(--color-primary, #f08080);
}

/* hover时添加背景色 */
.tree-item:hover > .tree-item-content {
  background-color: var(--color-bg-secondary, #f9fafb);
  border-radius: 6px;
}

.tree-item-content {
  display: flex;
  align-items: baseline;
  width: 100%;
  position: relative;
  padding: 8px 0;
}

.tree-item-info {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  max-width: 70%;
}

.tree-item-wordcount {
  font-size: 13px;
  color: var(--color-text-tertiary, #9ca3af);
  font-variant-numeric: tabular-nums;
  min-width: 40px;
}

.tree-item-title {
  font-size: 15px;
  color: var(--color-text-primary, #1f2937);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 0.2s;
  cursor: pointer;
}

.tree-item-title:hover {
  color: var(--color-primary, #f08080);
}

/* 虚线连接符 */
.tree-item-spacer {
  flex: 1;
  border-bottom: 1px dashed var(--color-border, #e5e7eb);
  margin: 0 12px;
  position: relative;
  top: -5px;
  opacity: 0.3;
}

.tree-item-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.tree-item-time {
  font-size: 13px;
  color: var(--color-text-tertiary, #9ca3af);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

/* Switch 开关样式 */
.switch-wrapper {
  position: relative;
  display: inline-block;
  width: 36px;
  height: 20px;
  cursor: pointer;
}

.switch-input {
  opacity: 0;
  width: 0;
  height: 0;
}

.switch-slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #ccc;
  transition: 0.3s;
  border-radius: 20px;
}

.switch-slider:before {
  position: absolute;
  content: "";
  height: 14px;
  width: 14px;
  left: 3px;
  bottom: 3px;
  background-color: white;
  transition: 0.3s;
  border-radius: 50%;
}

.switch-input:checked + .switch-slider {
  background-color: var(--color-primary, #f08080);
}

.switch-input:checked + .switch-slider:before {
  transform: translateX(16px);
}

.switch-wrapper:hover .switch-slider {
  opacity: 0.9;
}

/* 子项缩进 */
.tree-child {
  .tree-item-content {
    .tree-item-info {
      padding-left: calc(var(--indent-level, 1) * 32px);
    }
  }
}

.tree-children {
  display: flex;
  flex-direction: column;
}

.outline-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
}

.empty-icon {
  width: 48px;
  height: 48px;
  color: var(--color-text-tertiary, #9ca3af);
  margin-bottom: 16px;
}

.empty-text {
  margin: 0;
  font-size: 14px;
  color: var(--color-text-tertiary, #9ca3af);
}

/* 预览弹窗样式 */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.25s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-slide-enter-active,
.modal-slide-leave-active {
  transition: all 0.25s ease;
}

.modal-slide-enter-from,
.modal-slide-leave-to {
  opacity: 0;
  transform: scale(0.96);
}

.preview-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 4000;
  backdrop-filter: blur(8px);
}

.preview-modal {
  background-color: var(--color-bg-primary, #ffffff);
  border-radius: 12px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
  width: 90%;
  max-width: 1000px;
  height: 85vh;
}

.preview-close-btn {
  position: absolute;
  top: 20px;
  right: 24px;
  background: none;
  border: none;
  cursor: pointer;
  color: var(--color-text-secondary, #6b7280);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 6px;
  transition: all 0.2s;
  z-index: 10;
}

.preview-close-btn:hover {
  background-color: var(--color-bg-hover, rgba(0, 0, 0, 0.05));
  color: var(--color-text-primary, #1f2937);
}

.close-icon {
  width: 18px;
  height: 18px;
}

.preview-editor-container {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
</style>

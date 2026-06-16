<template>
  <div class="document-cards-view">
    <!-- 顶部工具栏 -->
    <div class="view-header">
      <div class="header-title">
        <span class="title-text">全部文档</span>
        <span class="doc-count">{{ flatDocuments.length }} 篇</span>
      </div>
      
      <div class="view-switcher">
        <button 
          class="switch-btn" 
          :class="{ active: viewMode === 'flat' }" 
          @click="viewMode = 'flat'"
          title="平铺视图"
        >
          <LayoutGrid :size="16" />
        </button>
        <button 
          class="switch-btn" 
          :class="{ active: viewMode === 'grouped' }" 
          @click="viewMode = 'grouped'"
          title="分组视图"
        >
          <Layers :size="16" />
        </button>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-if="flatDocuments.length === 0" class="empty-state">
      <div class="empty-content">
        <FileText :size="48" class="empty-icon" />
        <h3>暂无文档</h3>
        <p>点击左侧目录创建第一篇文档</p>
      </div>
    </div>

    <!-- 视图内容 -->
    <div v-else class="view-content">
      <!-- 平铺视图 -->
      <div v-if="viewMode === 'flat'" class="documents-grid">
        <DocumentCardItem
          v-for="(doc, index) in flatDocuments"
          :key="doc.id"
          :doc="doc"
          @click="handleCardClick"
          class="stagger-item"
          :style="{ '--order': index }"
        />
      </div>

      <!-- 分组视图 -->
      <div v-else class="grouped-view">
        <div 
          v-for="(chapter, groupIndex) in chapters" 
          :key="chapter.id" 
          class="chapter-group stagger-item"
          :style="{ '--order': groupIndex }"
        >
          <!-- 一级文档卡片 -->
          <div class="group-root">
             <DocumentCardItem 
               :doc="chapter" 
               @click="handleCardClick"
               class="root-card"
             />
          </div>
          
          <!-- 子文档网格 -->
          <div class="group-children">
             <!-- 如果有子文档，显示箭头连接线或缩进效果 -->
             <div v-if="hasChildren(chapter)" class="children-grid">
               <DocumentCardItem
                 v-for="(child, childIndex) in flattenDocs(chapter.children || [])"
                 :key="child.id"
                 :doc="child"
                 @click="handleCardClick"
                 class="stagger-child"
                 :style="{ '--child-order': childIndex }"
               />
             </div>
             <div v-else class="no-children-hint">
               暂无子文档
             </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { FileText, LayoutGrid, Layers } from 'lucide-vue-next';
import DocumentCardItem from './DocumentCardItem.vue';

interface DocumentItem {
  id: string;
  title?: string;
  cover?: string;
  children?: DocumentItem[];
}

const props = defineProps<{
  chapters: DocumentItem[];
}>();

const emit = defineEmits<{
  (e: 'select-document', doc: DocumentItem): void;
}>();

const viewMode = ref<'flat' | 'grouped'>('flat');

// 递归扁平化所有文档
const flattenDocs = (items: DocumentItem[]): DocumentItem[] => {
  let result: DocumentItem[] = [];
  for (const item of items) {
    result.push(item);
    if (item.children && item.children.length > 0) {
      result = result.concat(flattenDocs(item.children));
    }
  }
  return result;
};

// 扁平化所有文档（用于平铺视图）
const flatDocuments = computed(() => {
  return flattenDocs(props.chapters || []);
});

const hasChildren = (doc: DocumentItem) => {
  return doc.children && doc.children.length > 0;
};

const handleCardClick = (doc: DocumentItem) => {
  emit('select-document', doc);
};
</script>

<style scoped>
.document-cards-view {
  padding: 24px;
  height: 100%;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

/* 顶部工具栏 */
.view-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--color-border);
}

.header-title {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.title-text {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.doc-count {
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.view-switcher {
  display: flex;
  background: var(--color-bg-secondary);
  padding: 2px;
  border-radius: 6px;
  border: 1px solid var(--color-border);
}

.switch-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 28px;
  border: none;
  background: transparent;
  color: var(--color-text-tertiary);
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
}

.switch-btn.active {
  background: var(--color-bg-primary);
  color: var(--color-primary);
  box-shadow: 0 1px 2px rgba(0,0,0,0.1);
}

.switch-btn:hover:not(.active) {
  color: var(--color-text-secondary);
}

/* 网格布局 */
.documents-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 20px;
}

/* 分组视图 */
.grouped-view {
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.chapter-group {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.group-root {
  width: 220px; /* 一级卡片可以稍微突出一点，或者保持一致 */
}

/* 子文档区域 */
.group-children {
  padding-left: 24px;
  border-left: 2px solid var(--color-border);
  margin-left: 20px; /* 让出一点空间给连接线 */
}

.children-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 20px;
}

.no-children-hint {
  font-size: 13px;
  color: var(--color-text-tertiary);
  padding: 8px 0;
  font-style: italic;
}

/* 动画 */
.stagger-item {
  opacity: 0;
  animation: fadeInUp 0.6s ease forwards;
  animation-delay: calc(var(--order) * 60ms);
}

.stagger-child {
  opacity: 0;
  animation: fadeInUp 0.6s ease forwards;
  animation-delay: calc(var(--child-order) * 60ms + 150ms); /* 子元素稍微延迟 */
}

@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

/* 空状态 */
.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  min-height: 400px;
}

.empty-content {
  text-align: center;
  color: var(--color-text-tertiary);
}

.empty-content h3 {
  margin: 16px 0 8px;
  color: var(--color-text-secondary);
}

.empty-content p {
  margin: 0;
  font-size: 14px;
}

.empty-icon {
  color: var(--color-text-tertiary);
}
</style>

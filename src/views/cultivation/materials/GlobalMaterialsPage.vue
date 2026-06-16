<template>
  <div class="global-materials-page">
    <!-- Tab 导航 -->
    <div class="materials-tabs">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        class="tab-button"
        :class="{ active: activeTab === tab.key }"
        @click="activeTab = tab.key"
      >
        <component :is="tab.icon" :size="16" class="tab-icon" />
        <span>{{ tab.label }}</span>
      </button>
    </div>

    <!-- Tab 内容区 -->
    <div class="materials-content">
      <!-- 默认素材库 -->
      <div v-if="activeTab === 'default'" class="tab-panel">
        <div class="panel-layout">
          <div class="panel-sidebar" :style="{ width: sidebarWidth + 'px' }">
            <DefaultMaterialsSidebar
              @select="handleCategorySelect"
              @tag-selected="handleTagSelect"
            />
          </div>
          <div class="resize-handle" @mousedown="startResize" @dblclick="resetWidth" title="拖拽调整宽度，双击重置"></div>
          <div class="panel-main">
            <DefaultMaterialsView
              :category-path="selectedCategoryPath"
              :tag-id="selectedTagId"
            />
          </div>
        </div>
      </div>

      <!-- 闪念素材库 -->
      <div v-else-if="activeTab === 'flash'" class="tab-panel">
        <div class="panel-layout">
          <div class="panel-sidebar" :style="{ width: sidebarWidth + 'px' }">
            <FlashSidebar @tag-selected="handleFlashTagSelect" />
          </div>
          <div class="resize-handle" @mousedown="startResize" @dblclick="resetWidth" title="拖拽调整宽度，双击重置"></div>
          <div class="panel-main">
            <FlashMaterialsView :tag-id="selectedFlashTagId" />
          </div>
        </div>
      </div>

      <!-- 知识库素材库 -->
      <div v-else-if="activeTab === 'knowledge-base'" class="tab-panel">
        <div class="panel-layout">
          <div class="panel-sidebar" :style="{ width: sidebarWidth + 'px' }">
            <KnowledgeBaseSidebar
              @select="handleKbSelect"
              @tag-selected="handleKbTagSelect"
            />
          </div>
          <div class="resize-handle" @mousedown="startResize" @dblclick="resetWidth" title="拖拽调整宽度，双击重置"></div>
          <div class="panel-main">
            <KnowledgeBaseMaterialsView :knowledge-base-id="selectedKbId" :tag-id="selectedKbTagId" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Folder, Lightbulb, BookOpen } from 'lucide-vue-next';
import DefaultMaterialsView from './components/DefaultMaterialsView.vue';
import FlashMaterialsView from './components/FlashMaterialsView.vue';
import KnowledgeBaseMaterialsView from './components/KnowledgeBaseMaterialsView.vue';
import DefaultMaterialsSidebar from './components/DefaultMaterialsSidebar.vue';
import FlashSidebar from './components/FlashSidebar.vue';
import KnowledgeBaseSidebar from './components/KnowledgeBaseSidebar.vue';

// Tab 配置
const tabs = [
  { key: 'default', label: '默认', icon: Folder },
  { key: 'flash', label: '闪念', icon: Lightbulb },
  { key: 'knowledge-base', label: '知识库', icon: BookOpen }
];

// 当前激活的 tab
const activeTab = ref('default');

// 选中的分类路径（默认素材库，支持一级/子分类）
const selectedCategoryPath = ref<string | null>(null);

// 选中的标签ID
const selectedTagId = ref<string | null>(null);

// 选中的知识库 ID
const selectedKbId = ref<string | null>(null);

// 选中的知识库标签 ID
const selectedKbTagId = ref<string | null>(null);

// 选中的闪念标签 ID
const selectedFlashTagId = ref<string | null>(null);

const handleCategorySelect = (path: string) => {
  selectedCategoryPath.value = path;
  selectedTagId.value = null; // 清空标签选择
};

const handleTagSelect = (tagId: string) => {
  selectedTagId.value = tagId;
  selectedCategoryPath.value = null; // 清空分类选择
};

const handleKbSelect = (kbId: string) => {
  selectedKbId.value = kbId;
  selectedKbTagId.value = null;
};

const handleKbTagSelect = (tagId: string) => {
  selectedKbTagId.value = tagId;
  selectedKbId.value = null;
};

const handleFlashTagSelect = (tagId: string) => {
  selectedFlashTagId.value = tagId;
};

// 拖拽调整宽度
const sidebarWidth = ref(parseInt(localStorage.getItem('materialsSidebarWidth') || '210'));
const isResizing = ref(false);
const startX = ref(0);
const startWidth = ref(0);

const startResize = (e: MouseEvent) => {
  isResizing.value = true;
  startX.value = e.clientX;
  startWidth.value = sidebarWidth.value;
  
  const handleMouseMove = (moveEvent: MouseEvent) => {
    if (!isResizing.value) return;
    const deltaX = moveEvent.clientX - startX.value;
    const newWidth = startWidth.value + deltaX;
    
    if (newWidth >= 160 && newWidth <= 500) {
      sidebarWidth.value = newWidth;
    } else if (newWidth < 160) {
      sidebarWidth.value = 160;
    } else if (newWidth > 500) {
      sidebarWidth.value = 500;
    }
  };
  
  const handleMouseUp = () => {
    isResizing.value = false;
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    localStorage.setItem('materialsSidebarWidth', sidebarWidth.value.toString());
  };
  
  document.addEventListener('mousemove', handleMouseMove);
  document.addEventListener('mouseup', handleMouseUp);
  document.body.style.cursor = 'col-resize';
  document.body.style.userSelect = 'none';
  e.preventDefault();
};

const resetWidth = () => {
  sidebarWidth.value = 210;
  localStorage.setItem('materialsSidebarWidth', '210');
};
</script>

<style scoped lang="less">
.global-materials-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: var(--color-bg-primary);
  overflow: hidden;
}

.materials-tabs {
  display: flex;
  gap: 8px;
  padding: 16px 24px 12px;
}

.tab-button {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: transparent;
  border: none;
  border-radius: 8px;
  color: var(--color-text-secondary);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.tab-button:hover {
  color: var(--color-text-primary);
  background-color: var(--color-bg-hover);
}

.tab-button.active {
  color: var(--color-primary);
  background-color: var(--color-bg-secondary);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.tab-icon {
  flex-shrink: 0;
}

.materials-content {
  flex: 1;
  overflow: hidden;
}

.tab-panel {
  width: 100%;
  height: 100%;
}

.panel-layout {
  display: flex;
  width: 100%;
  height: 100%;
}

.panel-sidebar {
  flex-shrink: 0;
  height: calc(100% - 24px);
  background-color: var(--color-bg-secondary);
  border-radius: 12px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.03);
  margin: 0 0 24px 24px;
  overflow: hidden;
}

.panel-main {
  flex: 1;
  height: calc(100% - 24px);
  background-color: var(--color-bg-secondary);
  border-radius: 12px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.03);
  margin: 0 24px 24px 0;
  overflow: hidden;
  min-width: 0;
}

.resize-handle {
  width: 8px;
  flex-shrink: 0;
  margin-bottom: 24px;
  cursor: col-resize;
  position: relative;
  transition: background-color 0.2s ease;
}

.resize-handle:hover,
.resize-handle:active {
  background-color: rgba(0, 0, 0, 0.02);
}

.resize-handle::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 2px;
  height: 20px;
  background: repeating-linear-gradient(
    to bottom,
    var(--color-text-tertiary) 0px,
    var(--color-text-tertiary) 2px,
    transparent 2px,
    transparent 4px
  );
  opacity: 0;
  transition: opacity 0.2s ease;
}

.resize-handle:hover::after,
.resize-handle:active::after {
  opacity: 1;
}
</style>

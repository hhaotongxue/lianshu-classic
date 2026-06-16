<template>
  <div class="workspace-tabs-bar">
    <!-- Tab 列表容器 -->
    <div class="tabs-container">
      <!-- 工作区 Tab -->
      <div
        v-for="tab in tabs"
        :key="tab.id"
        class="workspace-tab"
        :class="{ active: tab.id === activeTabId }"
        @click="handleTabClick(tab.id)"
      >
        <span class="tab-icon">📁</span>
        <span class="tab-name" :title="tab.path">{{ tab.name }}</span>
        <button
          v-if="tabs.length > 1"
          class="tab-close"
          @click.stop="handleTabClose(tab.id)"
          title="关闭工作区"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>

      <!-- 新增 Tab 按钮 -->
      <button
        v-if="tabs.length < maxTabs"
        class="tab-add"
        @click="handleAddTab"
        title="添加工作区"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="12" y1="5" x2="12" y2="19"></line>
          <line x1="5" y1="12" x2="19" y2="12"></line>
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { WorkspaceTab } from '@/core/workspace/workspace-tabs-service';

// Props
interface Props {
  tabs: WorkspaceTab[];
  activeTabId: string;
  maxTabs?: number;
}

const props = withDefaults(defineProps<Props>(), {
  maxTabs: 10
});

// Emits
const emit = defineEmits<{
  tabClick: [tabId: string];
  tabClose: [tabId: string];
  addTab: [];
}>();

// 处理 Tab 点击
const handleTabClick = (tabId: string) => {
  emit('tabClick', tabId);
};

// 处理 Tab 关闭
const handleTabClose = (tabId: string) => {
  emit('tabClose', tabId);
};

// 处理添加 Tab
const handleAddTab = () => {
  emit('addTab');
};
</script>

<style scoped>
.workspace-tabs-bar {
  display: flex;
  align-items: center;
  background: var(--color-bg-primary);
  border-bottom: 1px solid var(--color-border);
  padding: 0 12px;
  height: 40px;
  flex-shrink: 0;
  overflow-x: auto;
  overflow-y: hidden;
}

.tabs-container {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

/* 工作区 Tab */
.workspace-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  min-width: 120px;
  max-width: 200px;
  height: 32px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;
}

.workspace-tab:hover {
  background: var(--color-bg-hover);
  border-color: var(--color-border-hover);
}

.workspace-tab.active {
  background: var(--color-primary);
  color: white;
  border-color: var(--color-primary);
}

.workspace-tab.active .tab-close {
  color: white;
  opacity: 0.8;
}

.workspace-tab.active .tab-close:hover {
  opacity: 1;
  background: rgba(255, 255, 255, 0.2);
}

.tab-icon {
  font-size: 14px;
  flex-shrink: 0;
}

.tab-name {
  flex: 1;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.tab-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  color: var(--color-text-secondary);
  opacity: 0;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.workspace-tab:hover .tab-close {
  opacity: 1;
}

.tab-close:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

/* 新增 Tab 按钮 */
.tab-add {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  cursor: pointer;
  color: var(--color-text-secondary);
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.tab-add:hover {
  background: var(--color-bg-hover);
  border-color: var(--color-border-hover);
  color: var(--color-text-primary);
}

.tab-add:active {
  transform: scale(0.95);
}

/* 滚动条样式 */
.workspace-tabs-bar::-webkit-scrollbar {
  height: 4px;
}

.workspace-tabs-bar::-webkit-scrollbar-track {
  background: transparent;
}

.workspace-tabs-bar::-webkit-scrollbar-thumb {
  background: var(--color-border);
  border-radius: 2px;
}

.workspace-tabs-bar::-webkit-scrollbar-thumb:hover {
  background: var(--color-border-hover);
}
</style>

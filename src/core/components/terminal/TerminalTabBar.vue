<script setup lang="ts">
import { ref } from 'vue';
import { Plus, X } from 'lucide-vue-next';

interface Tab {
  id: string;
  title: string;
}

const props = defineProps<{
  tabs: Tab[];
  activeTabId: string;
}>();

const emit = defineEmits<{
  tabClick: [id: string];
  tabClose: [id: string];
  addTab: [];
}>();

const hoveredTabId = ref<string | null>(null);

const handleTabClick = (id: string) => {
  emit('tabClick', id);
};

const handleTabClose = (e: Event, id: string) => {
  e.stopPropagation();
  emit('tabClose', id);
};

const handleAddTab = () => {
  emit('addTab');
};
</script>

<template>
  <div class="terminal-tab-bar">
    <div class="tabs-container">
      <div
        v-for="tab in tabs"
        :key="tab.id"
        class="tab"
        :class="{ active: tab.id === activeTabId }"
        @click="handleTabClick(tab.id)"
        @mouseenter="hoveredTabId = tab.id"
        @mouseleave="hoveredTabId = null"
      >
        <span class="tab-title">{{ tab.title }}</span>
        <button
          v-show="hoveredTabId === tab.id || tabs.length === 1"
          class="tab-close"
          @click="handleTabClose($event, tab.id)"
        >
          <X :size="14" />
        </button>
      </div>
    </div>

    <button class="add-tab-btn" @click="handleAddTab" title="新建终端">
      <Plus :size="16" />
    </button>
  </div>
</template>

<style scoped>
.terminal-tab-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
  height: 100%;
}

.tabs-container {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1;
  overflow-x: auto;
  overflow-y: hidden;
}

.tabs-container::-webkit-scrollbar {
  height: 0;
}

.tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s;
  color: var(--color-text-secondary);
  font-size: 13px;
  white-space: nowrap;
  position: relative;
  min-width: 0;
}

.tab:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.tab.active {
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
  font-weight: 500;
}

.tab.active::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 8px;
  right: 8px;
  height: 2px;
  background: var(--color-primary);
  border-radius: 2px 2px 0 0;
}

.tab-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 120px;
}

.tab-close {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2px;
  background: transparent;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  color: var(--color-text-tertiary);
  transition: all 0.15s;
  flex-shrink: 0;
}

.tab-close:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.add-tab-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  color: var(--color-text-secondary);
  transition: all 0.15s;
  flex-shrink: 0;
}

.add-tab-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}
</style>

<template>
  <div class="tray-popup" :class="{ 'dark-theme': isDarkTheme }">
    <FlashInputForm 
      ref="flashInputRef"
      @submit="handleSubmit"
    />
    <!-- 右键菜单 -->
  </div>
</template>

<script setup lang="ts">
import { ref, provide, onMounted, onUnmounted } from 'vue';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { emit } from '@tauri-apps/api/event';
import FlashInputForm from '@/views/cultivation/flash/components/FlashInputForm.vue';
import { saveFlashAPI } from '@/api/trajectory/flash/flashApi';
import { generateUUIDv7 } from '@/core/utils/uuid';
import type { Tag } from '@/core/components/common/TagInput.vue';

// 提供主题状态 - 跟随系统
const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
const isDarkTheme = ref(mediaQuery.matches);

const updateTheme = (e: MediaQueryListEvent) => {
  isDarkTheme.value = e.matches;
};

onMounted(() => {
  mediaQuery.addEventListener('change', updateTheme);
});

onUnmounted(() => {
  mediaQuery.removeEventListener('change', updateTheme);
});

provide('isDarkTheme', isDarkTheme);

const flashInputRef = ref<InstanceType<typeof FlashInputForm>>();

let unlistenFocus: (() => void) | null = null;

onMounted(async () => {
  const window = getCurrentWindow();
  
  // 失焦时隐藏窗口
  unlistenFocus = await window.onFocusChanged(({ payload: focused }) => {
    if (!focused) window.hide();
  });
  
  // 自动聚焦编辑器
  setTimeout(() => flashInputRef.value?.focus(), 100);
});

onUnmounted(() => {
  unlistenFocus?.();
});

// 处理提交
const handleSubmit = async (data: {
  contentMd: string;
  priority: number;
  tags: Tag[];
}) => {
  try {
    const flashData = {
      id: generateUUIDv7(),
      contentMd: data.contentMd,
      tagIds: data.tags.map(t => t.id),
      done: false,
      pinned: false,
      priority: data.priority
    };

    await saveFlashAPI(flashData);

    // 通知主窗口刷新
    await emit('flash-saved', { content: data.contentMd });

    // 隐藏窗口
    await getCurrentWindow().hide();
  } catch (e) {
    console.error('Save failed:', e);
  }
};
</script>

<style>
/* 全局样式确保无边距 */
html, body, #app {
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
  background: transparent !important;
}
</style>

<style scoped>
.tray-popup {
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: transparent;
  padding: 0;
  margin: 0;
  box-sizing: border-box;
  overflow: hidden;

  /* 默认浅色主题变量 */
  --color-bg-card: #ffffff;
  --color-bg-active: #f3f4f6;
  --color-bg-hover: #e5e7eb;
  --color-border: transparent;
  --color-text-primary: #1f2937;
  --color-text-tertiary: #9ca3af;
}

/* 深色主题变量覆盖 */
.tray-popup.dark-theme {
  --color-bg-card: #1e1e20;
  --color-bg-active: #3a3a3c;
  --color-bg-hover: #444446;
  --color-border: transparent;
  --color-text-primary: #f0f0f0;
  --color-text-tertiary: #888;
}

/* 移除 FlashInputForm 的边框和阴影 */
.tray-popup :deep(.styled-wrapper) {
  background: var(--color-bg-card) !important;
  border: none !important;
  border-radius: 12px !important;
  box-shadow: none !important;
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.tray-popup :deep(.styled-wrapper:focus-within) {
  box-shadow: none !important;
  border: none !important;
}

.tray-popup :deep(.editor-container) {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 8px 12px !important;
  overflow: hidden;
  min-height: 0; /* 关键：允许flex子元素缩小 */
}

.tray-popup :deep(.borderless-editor) {
  flex: 1; /* allow flex grow to fill space */
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.tray-popup :deep(.flash-content) {
  flex: 1;
  overflow-y: auto;
  height: 100%;
}

.tray-popup :deep(.flash-editor) {
  min-height: 120px !important;
  max-height: none !important;
}

.tray-popup :deep(.editor-footer) {
  background: var(--color-bg-card) !important;
  border-radius: 0 !important;
  padding: 10px 12px !important;
  flex-shrink: 0; /* 防止底部按钮被压缩 */
}

.tray-popup :deep(.ProseMirror) {
  color: var(--color-text-primary) !important;
}

.tray-popup :deep(.ProseMirror p) {
  color: var(--color-text-primary) !important;
}

.tray-popup :deep(.priority-selector) {
  background: var(--color-bg-active) !important;
}

.tray-popup :deep(.priority-btn.active) {
  background: var(--color-bg-hover) !important;
}

/* 工具栏图标颜色 */
.tray-popup :deep(.flash-toolbar-container) {
  background: transparent !important;
  border-bottom: 1px solid var(--color-bg-active) !important;
}

.tray-popup :deep(.flash-toolbar-container button) {
  color: #888 !important;
}

.tray-popup :deep(.flash-toolbar-container button:hover) {
  color: var(--color-text-primary) !important;
  background: var(--color-bg-active) !important;
}

/* 右键菜单样式 */
</style>

<template>
  <transition :name="panelPosition === 'bottom' ? 'slide-panel-bottom' : 'slide-panel'">
    <div
      v-if="isOpen"
      class="right-sidebar-panel"
      :class="{
        'dark-theme': isDarkTheme,
        'position-bottom': panelPosition === 'bottom',
        'position-right': panelPosition === 'right',
        'is-resizing': isResizing
      }"
      :style="panelStyle"
    >
      <!-- 拖拽调整大小的手柄 -->
      <div
        class="resize-handle"
        :class="panelPosition === 'bottom' ? 'resize-handle-top' : 'resize-handle-left'"
        @mousedown="startResize"
      ></div>

      <!-- 面板内容 -->
      <div class="panel-content">
        <slot></slot>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { computed, inject, ref, type Ref } from 'vue';

// Props
const props = defineProps<{
  isOpen: boolean;
  panelType: string;
  panelPosition: 'right' | 'bottom';
  width?: string;
}>();

// Emits
const emit = defineEmits<{
  positionChange: [position: 'right' | 'bottom'];
  resize: [dimension: { width: number; height: number }];
}>();

// 注入主题状态
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme');

// 拖拽调整大小
const STORAGE_WIDTH_KEY = 'sidebar-panel-width';
const STORAGE_HEIGHT_KEY = 'sidebar-panel-height';
const MIN_WIDTH = 300;
const MAX_WIDTH = 800;
const MIN_HEIGHT = 200;
const MAX_HEIGHT = 800;
const DEFAULT_WIDTH = 450;
const DEFAULT_HEIGHT = 350;

const panelWidth = ref(parseInt(localStorage.getItem(STORAGE_WIDTH_KEY) || '') || DEFAULT_WIDTH);
const panelHeight = ref(parseInt(localStorage.getItem(STORAGE_HEIGHT_KEY) || '') || DEFAULT_HEIGHT);
const isResizing = ref(false);

// 计算面板样式
const panelStyle = computed(() => {
  if (props.panelPosition === 'bottom') {
    return {
      height: panelHeight.value + 'px'
    };
  } else {
    return {
      width: panelWidth.value + 'px'
    };
  }
});

// 拖拽开始
const startResize = (e: MouseEvent) => {
  e.preventDefault();
  isResizing.value = true;
  const startX = e.clientX;
  const startY = e.clientY;
  const startWidth = panelWidth.value;
  const startHeight = panelHeight.value;

  const onMouseMove = (e: MouseEvent) => {
    if (props.panelPosition === 'right') {
      // 右侧面板：向左拖增大宽度
      const delta = startX - e.clientX;
      const newWidth = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, startWidth + delta));
      panelWidth.value = newWidth;
    } else {
      // 底部面板：向上拖增大高度
      const delta = startY - e.clientY;
      const newHeight = Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, startHeight + delta));
      panelHeight.value = newHeight;
    }
    emit('resize', { width: panelWidth.value, height: panelHeight.value });
  };

  const onMouseUp = () => {
    isResizing.value = false;
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('mouseup', onMouseUp);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    // 保存到 localStorage
    localStorage.setItem(STORAGE_WIDTH_KEY, String(panelWidth.value));
    localStorage.setItem(STORAGE_HEIGHT_KEY, String(panelHeight.value));
    // 通知父组件尺寸变化
    emit('positionChange', props.panelPosition);
  };

  document.body.style.cursor = props.panelPosition === 'right' ? 'col-resize' : 'row-resize';
  document.body.style.userSelect = 'none';
  document.addEventListener('mousemove', onMouseMove);
  document.addEventListener('mouseup', onMouseUp);
};
</script>

<style scoped>
.right-sidebar-panel {
  position: fixed;
  background: var(--color-bg-primary);
  display: flex;
  flex-direction: column;
  z-index: 1050;
  overflow: visible; /* 允许拖拽手柄不被裁剪 */
  isolation: isolate; /* 创建新的层叠上下文 */
}

/* 右侧位置样式 */
.right-sidebar-panel.position-right {
  right: 48px;
  top: 0;
  bottom: 0;
  border-left: 1px solid var(--color-border);
  border-radius: 12px 0 0 12px;
  box-shadow: -2px 0 8px rgba(0, 0, 0, 0.05);
}

/* 底部位置样式 */
.right-sidebar-panel.position-bottom {
  left: 0;
  right: 48px; /* 给右侧工具栏让出空间 */
  bottom: 0;
  border-top: 1px solid var(--color-border);
  border-radius: 12px 12px 0 0;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.05);
}

/* 位置切换按钮已移至工具栏 */

.resize-handle:hover,
.resize-handle:active {
  background: var(--color-primary);
  opacity: 0.4;
}

/* 左侧拖拽手柄（右侧面板时） */
.resize-handle-left {
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
  cursor: col-resize;
}

/* 顶部拖拽手柄（底部面板时） */
.resize-handle-top {
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  cursor: row-resize;
}

/* 拖拽中禁用面板内的过渡和选择 */
.right-sidebar-panel.is-resizing {
  transition: none;
  user-select: none;
}

.right-sidebar-panel.is-resizing * {
  user-select: none;
}

.panel-content {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  height: 100%;
  position: relative;
  z-index: 1;
}

/* 拖拽手柄 - 通用 */
.resize-handle {
  position: absolute;
  z-index: 9999;
  transition: background 0.2s;
}

/* 隐藏滚动条 */
.panel-content::-webkit-scrollbar {
  width: 6px;
}

.panel-content::-webkit-scrollbar-track {
  background: transparent;
}

.panel-content::-webkit-scrollbar-thumb {
  background: var(--color-border);
  border-radius: 3px;
}

.panel-content::-webkit-scrollbar-thumb:hover {
  background: var(--color-text-tertiary);
}

/* 右侧滑入滑出动画 */
.slide-panel-enter-active,
.slide-panel-leave-active {
  transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.slide-panel-enter-from,
.slide-panel-leave-to {
  transform: translateX(100%);
}

.slide-panel-enter-to,
.slide-panel-leave-from {
  transform: translateX(0);
}

/* 底部滑入滑出动画 */
.slide-panel-bottom-enter-active,
.slide-panel-bottom-leave-active {
  transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.slide-panel-bottom-enter-from,
.slide-panel-bottom-leave-to {
  transform: translateY(100%);
}

.slide-panel-bottom-enter-to,
.slide-panel-bottom-leave-from {
  transform: translateY(0);
}

/* 响应式 - 移动端全屏 */
@media (max-width: 768px) {
  .right-sidebar-panel.position-right {
    right: 0;
    left: 0;
    width: 100% !important;
  }

  .right-sidebar-panel.position-bottom {
    height: 60vh !important;
  }
}
</style>

<template>
  <div
    class="tree-item-container"
    @dragover="onContainerDragOver"
    @drop="onContainerDrop"
  >
    <!-- 插入线：Before -->
    <div
      v-if="showInsertLine === 'before'"
      class="insert-line top"
      :style="{ marginLeft: `${level * 14}px` }"
    />

    <!-- 项目主体 -->
    <div
      class="tree-item"
      :class="{
        'is-dragging': isDragging,
        'is-drop-target': isDropTarget,
        'is-drop-into-target': isDropIntoTarget,
        'is-selected': isSelected
      }"
      :draggable="!isReadonly"
      @dragstart="onDragStart"
      @dragover="onDragOver"
      @dragleave="onDragLeave"
      @drop="onDrop"
      @dragend="onDragEnd"
      @click="$emit('select')"
    >
      <!-- 缩进 -->
      <div v-if="level > 0" class="indent" :style="{ width: `${level * 14}px` }" />

      <!-- 展开/收起按钮 -->
      <button
        v-if="hasChildren"
        class="expand-btn"
        @click.stop="$emit('toggle-expand')"
      >
        <ChevronRight v-if="!isExpanded" class="icon" />
        <ChevronDown v-else class="icon" />
      </button>
      <div v-else class="expand-placeholder" />

      <!-- 内容 -->
      <slot :is-dragging="isDragging" :is-drop-target="isDropTarget" />
    </div>

    <!-- 插入线：After -->
    <div 
      v-if="showInsertLine === 'after'" 
      class="insert-line bottom"
      :style="{ marginLeft: `${level * 14}px` }"
    />

    <!-- 递归子项 -->
    <div v-if="isExpanded && hasChildren" class="children-container">
      <slot name="children" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import { ChevronRight, ChevronDown } from 'lucide-vue-next';
import type { DropPosition } from '@/core/composables/useTreeDrag.ts';

interface Props {
  nodeId: string;
  level?: number;
  hasChildren?: boolean;
  isExpanded?: boolean;
  isSelected?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  level: 0,
  hasChildren: false,
  isExpanded: false,
  isSelected: false
});

defineEmits<{
  select: [];
  'toggle-expand': [];
}>();

// 从父组件注入拖拽状态
const draggedNodeId = inject<any>('draggedNodeId');
const dropPosition = inject<any>('dropPosition');
const onNodeDragStart = inject<any>('onNodeDragStart');
const onNodeDragOver = inject<any>('onNodeDragOver');
const onNodeDrop = inject<any>('onNodeDrop');
const onNodeDragEnd = inject<any>('onNodeDragEnd');

// 只读模式状态 - 用于禁用拖拽功能
const isReadonly = inject<any>('isReadonly', false);

// 计算状态
const isDragging = computed(() => draggedNodeId?.value === props.nodeId);
const isDropTarget = computed(() => {
  const pos = dropPosition?.value as DropPosition | null;
  return pos?.targetId === props.nodeId;
});

const showInsertLine = computed(() => {
  const pos = dropPosition?.value as DropPosition | null;
  if (!pos || pos.targetId !== props.nodeId) return null;

  if (pos.type === 'before') return 'before';
  if (pos.type === 'after') return 'after';
  return null;
});

// 是否显示为子节点目标（高亮节点）
const isDropIntoTarget = computed(() => {
  const pos = dropPosition?.value as DropPosition | null;
  return pos?.targetId === props.nodeId && pos.type === 'into';
});

// 拖拽事件处理
function onDragStart(event: DragEvent) {
  console.log('🎯 开始拖动节点:', props.nodeId, '层级:', props.level);
  event.dataTransfer!.effectAllowed = 'move';
  event.dataTransfer!.setData('text/plain', props.nodeId);
  onNodeDragStart?.(props.nodeId);
}

function onDragOver(event: DragEvent) {
  event.preventDefault();
  event.dataTransfer!.dropEffect = 'move';

  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  onNodeDragOver?.(event, props.nodeId, rect);
}

function onDragLeave(event: DragEvent) {
  // 只有当离开到外部元素时才清除（不是离开到子元素）
  const target = event.currentTarget as HTMLElement;
  const relatedTarget = event.relatedTarget as HTMLElement;

  if (relatedTarget && target.contains(relatedTarget)) {
    // 进入子元素，不处理
    return;
  }
}

function onDrop(event: DragEvent) {
  event.preventDefault();
  event.stopPropagation(); // 阻止事件冒泡
  console.log('📥 Drop 事件触发在节点:', props.nodeId);
  onNodeDrop?.();
}

function onDragEnd() {
  console.log('🏁 拖动结束');
  onNodeDragEnd?.();
}

// 容器级别的 dragover，确保插入线位置也能接收事件
function onContainerDragOver(event: DragEvent) {
  // 如果事件已经被子元素处理，不再处理
  if (event.defaultPrevented) return;

  event.preventDefault();
  event.dataTransfer!.dropEffect = 'move';

  // 使用 tree-item 的位置计算，而不是整个 container
  const treeItem = (event.currentTarget as HTMLElement).querySelector('.tree-item') as HTMLElement;
  if (treeItem) {
    const rect = treeItem.getBoundingClientRect();
    onNodeDragOver?.(event, props.nodeId, rect);
  }
}

// 容器级别的 drop，确保插入线位置也能触发 drop
function onContainerDrop(event: DragEvent) {
  // 如果事件已经被子元素处理，不再处理
  if (event.defaultPrevented) return;

  event.preventDefault();
  console.log('📥 Container Drop 事件触发在节点:', props.nodeId);
  onNodeDrop?.();
}
</script>

<style scoped>
.tree-item-container {
  position: relative;
  padding: 6px 0; /* 增加上下 padding，扩大可拖放区域 */
  margin: -6px 0; /* 用负 margin 抵消，保持视觉间距不变 */
  min-height: 38px; /* 确保最小高度，增加触发区域 */
}

/* 调试：拖动时显示容器边界（可选） */
/* .tree-item-container:has(.tree-item.is-dragging) {
  outline: 1px dashed rgba(255, 0, 0, 0.3);
} */

.tree-item {
  display: flex;
  align-items: center;
  padding: 6px 8px;
  min-height: 32px;
  border-radius: 0.5rem;
  cursor: pointer;
  user-select: none;
  transition: all 0.15s ease;
}

.tree-item:hover {
  background-color: var(--color-bg-active);
}

.tree-item.is-selected {
  background-color: var(--color-bg-active);
}

.tree-item.is-selected .doc-title {
  color: var(--color-text-primary);
  font-weight: 500;
}

.tree-item.is-dragging {
  opacity: 0.5;
  background-color: transparent;
}

.tree-item.is-dragging .doc-icon,
.tree-item.is-dragging .doc-actions {
  opacity: 0.3; /* 图标和操作按钮更透明 */
}

/* 拖动成为子节点时的高亮效果 */
.tree-item.is-drop-into-target {
  background-color: transparent !important;
  border: 1px solid var(--color-primary); /* 主题橘色边框 */
  border-radius: 4px;
  box-shadow: 0 0 0 1px rgba(var(--color-primary-rgb), 0.2); /* 主题橘色外发光，但很淡 */
}

.indent {
  flex-shrink: 0;
}

.expand-btn {
  width: 20px;
  height: 20px;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background-color 0.15s;
}

.expand-btn:hover {
  background-color: transparent;
  color: var(--color-text-primary);
}

.expand-placeholder {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.icon {
  width: 14px;
  height: 14px;
  color: var(--color-text-tertiary);
}

.insert-line {
  height: 1px;
  background-color: var(--color-primary); /* 主题橘色 */
  margin: 2px 0;
  position: relative;
  pointer-events: none; /* 关键：让鼠标事件穿透，不挡住 drop 区域 */
}

/* 插入线左侧小圆点 */
.insert-line::before {
  content: '';
  position: absolute;
  left: 0;
  top: -1.5px;
  width: 4px;
  height: 4px;
  background-color: var(--color-primary); /* 主题橘色 */
  border-radius: 50%;
  pointer-events: none; /* 关键：让鼠标事件穿透 */
}

.children-container {
  margin-left: 0;
  padding-top: 6px;
}
</style>

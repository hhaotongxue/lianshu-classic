<template>
  <VueDraggable
      v-model="list"
      class="drag-area"
      group="nested-docs"
      :animation="150"
      ghost-class="ghost"
      @change="onChange"
  >
    <div
        v-for="element in list"
        :key="element.id"
        class="toc-item-wrapper"
    >
      <!-- 文章项本身 -->
      <div 
        class="toc-item"
        :class="{
          active: selectedId === element.id,
          'has-children': hasChildren(element)
        }"
        @dragover="onDragOver(element)"
      >
        <div class="item-content" @click.stop="$emit('select', element)">
            <div class="item-left">
                <!-- 展开/收起按钮 - 只在有子项时显示 -->
                <div class="expand-btn-wrapper">
                    <div
                        v-if="hasChildren(element)"
                        class="expand-btn"
                        @click.stop="toggleExpand(element.id)"
                    >
                        <ChevronRight v-if="!isExpanded(element.id)" class="expand-icon" />
                        <ChevronDown v-else class="expand-icon" />
                    </div>
                    <div v-else class="expand-btn-placeholder"></div>
                </div>
                <span class="item-title">{{ element.title }}</span>
            </div>
            
            <div class="item-actions">
                <!-- 更多操作按钮 -->
                <button class="item-action" @click.stop="$emit('show-menu', element, $event)">
                    <MoreVertical class="item-action-icon" />
                </button>
                <!-- 新增子文章按钮 -->
                <button class="item-action add-child-btn" @click.stop="$emit('add-child', element)" title="新增子文章">
                    <Plus class="item-action-icon" />
                </button>
            </div>
        </div>
      </div>

      <!-- 子项目递归渲染 - 关键：确保 element.children 是数组 -->
      <NestedDraggable 
          v-if="isExpanded(element.id)"
          v-model="element.children"
          class="sub-items-container"
          :selectedId="selectedId"
          :expandedIds="expandedIds"
          @select="$emit('select', $event)"
          @toggle-expand="$emit('toggle-expand', $event)"
          @add-child="$emit('add-child', $event)"
          @show-menu="(item, event) => $emit('show-menu', item, event)"
      />
    </div>
  </VueDraggable>
</template>

<script setup>
import { computed } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';
import { ChevronRight, ChevronDown, MoreVertical, Plus } from 'lucide-vue-next';

defineOptions({
  name: 'NestedDraggable'
});

const props = defineProps({
  modelValue: {
    type: Array,
    required: true,
    default: () => []
  },
  selectedId: {
    type: String,
    default: null
  },
  expandedIds: {
    type: Object,
    default: () => ({})
  }
});

const emit = defineEmits([
  'update:modelValue',
  'select',
  'toggle-expand',
  'add-child',
  'show-menu'
]);

const list = computed({
  get: () => props.modelValue || [],
  set: (value) => emit('update:modelValue', value)
});

const hasChildren = (element) => {
  return element.children && element.children.length > 0;
};

const isExpanded = (id) => {
  return !!props.expandedIds[id];
};

const toggleExpand = (id) => {
  emit('toggle-expand', id);
};

// 拖拽悬停自动展开
let dragOverTimer = null;
const onDragOver = (element) => {
  // 清除之前的定时器
  if (dragOverTimer) {
    clearTimeout(dragOverTimer);
  }
  
  // 如果已经展开，不需要再展开
  if (isExpanded(element.id)) {
    return;
  }
  
  // 延迟展开，避免快速划过时误触
  dragOverTimer = setTimeout(() => {
    emit('toggle-expand', element.id);
  }, 800); // 800ms后自动展开
};

const onChange = (event) => {
  // 拖拽完成后清除定时器
  if (dragOverTimer) {
    clearTimeout(dragOverTimer);
    dragOverTimer = null;
  }
};
</script>

<style scoped>
.drag-area {
  min-height: 10px;
}

.toc-item-wrapper {
  position: relative;
  margin-bottom: 6px;
}

.toc-item {
  border-radius: 4px;
  cursor: pointer;
  user-select: none;
  transition: background-color 0.15s ease;
  position: relative;
  background-color: transparent;
}

.toc-item:hover {
  background-color: var(--color-bg-secondary);
}

.toc-item.active {
  background-color: var(--color-primary-light);
  color: var(--color-primary);
}

.item-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 8px 6px 4px;
  height: 32px;
}

.item-left {
  display: flex;
  align-items: center;
  flex: 1;
  overflow: hidden;
  gap: 4px;
}

.expand-btn-wrapper {
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.expand-btn {
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 4px;
    cursor: pointer;
}

.expand-btn:hover {
    background-color: var(--color-bg-tertiary);
}

.expand-btn-placeholder {
    width: 20px;
    height: 20px;
}

.expand-icon {
    width: 14px;
    height: 14px;
    color: var(--color-text-tertiary);
}

.item-title {
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--color-text-primary);
  line-height: 20px;
}

.item-actions {
  display: flex;
  align-items: center;
  opacity: 0;
  transition: opacity 0.2s;
  flex-shrink: 0;
  gap: 2px;
}

.toc-item:hover .item-actions {
  opacity: 1;
}

.item-action {
  width: 20px;
  height: 20px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--color-text-tertiary);
  cursor: pointer;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.item-action:hover {
  background-color: var(--color-bg-tertiary);
  color: var(--color-text-secondary);
}

.item-action-icon {
  width: 14px;
  height: 14px;
}

/* 子项容器缩进 */
.sub-items-container {
  margin-left: 20px;
  min-height: 5px;
}

.ghost {
  opacity: 0.5;
  background: var(--color-bg-secondary);
}
</style>

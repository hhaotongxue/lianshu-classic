<template>
  <div class="task-badge" :class="[typeClass, { 'completed': completed }]">
    <component :is="icon" class="badge-icon" />
    <span class="badge-title" v-if="showTitle">{{ title }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Dumbbell, Hammer, Hexagon, ListTodo, StickyNote } from 'lucide-vue-next';

type TaskType = 'lian-ti' | 'lian-shu' | 'lian-shen' | 'todo' | 'flash';

const props = withDefaults(defineProps<{
  type: TaskType;
  title?: string;
  completed?: boolean;
  showTitle?: boolean;
}>(), {
  title: '',
  completed: false,
  showTitle: true
});

const typeClass = computed(() => `type-${props.type}`);

const icon = computed(() => {
  switch (props.type) {
    case 'lian-ti': return Dumbbell;
    case 'lian-shu': return Hammer;
    case 'lian-shen': return Hexagon;
    case 'todo': return ListTodo;
    case 'flash': return StickyNote;
    default: return ListTodo;
  }
});
</script>

<style scoped>
.task-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: var(--radius-full);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
  transition: all var(--transition-fast);
}

.badge-icon {
  width: 12px;
  height: 12px;
  flex-shrink: 0;
}

.badge-title {
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 炼体 - 青绿色 */
.type-lian-ti {
  background-color: var(--color-lian-ti-bg);
  color: var(--color-lian-ti);
}

/* 炼技 - 天蓝色 */
.type-lian-shu {
  background-color: var(--color-lian-ji-bg);
  color: var(--color-lian-ji);
}

/* 炼神 - 亮紫色 */
.type-lian-shen {
  background-color: var(--color-lian-shen-bg);
  color: var(--color-lian-shen);
}

/* 待办 - 主品牌色 */
.type-todo {
  background-color: rgba(var(--color-primary-rgb), 0.12);
  color: var(--color-primary);
}

/* 闪念 - 琥珀色/暖黄色 */
.type-flash {
  background-color: rgba(245, 158, 11, 0.12);
  color: rgb(180, 117, 8);
}

/* 已完成状态 */
.completed {
  opacity: 0.6;
}

.completed .badge-title {
  text-decoration: line-through;
}
</style>

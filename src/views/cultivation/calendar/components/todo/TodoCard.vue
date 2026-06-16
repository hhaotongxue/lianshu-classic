<script setup lang="ts">
import { ref } from 'vue';
import { Check, Trash2, Clock } from 'lucide-vue-next';
import type { Flash } from '@/api/trajectory/flash/flashData';

const props = defineProps<{
  todo: Flash;
}>();

const emit = defineEmits<{
  toggle: [id: string];
  delete: [id: string];
}>();

// 格式化时间
const formatTime = (date?: Date | string) => {
  if (!date) return '';
  const d = typeof date === 'string' ? new Date(date) : date;
  const hours = d.getHours().toString().padStart(2, '0');
  const minutes = d.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
};

// 获取重要性颜色
const getImportanceColor = (importance?: number) => {
  switch (importance) {
    case 4: return 'var(--color-error)'; // 最重要
    case 3: return 'var(--color-warning)';
    case 2: return 'var(--color-info)';
    default: return 'var(--color-text-tertiary)';
  }
};

// 切换完成状态
const handleToggle = () => {
  if (props.todo.id) {
    emit('toggle', props.todo.id);
  }
};

// 删除待办
const handleDelete = () => {
  if (props.todo.id) {
    emit('delete', props.todo.id);
  }
};
</script>

<template>
  <div class="todo-card" :class="{ 'completed': todo.done }">
    <!-- 复选框 -->
    <div class="checkbox" @click="handleToggle">
      <div class="checkbox-inner" :class="{ 'checked': todo.done }">
        <Check v-if="todo.done" :size="14" />
      </div>
    </div>

    <!-- 内容区 -->
    <div class="todo-content">
      <div class="todo-text" :class="{ 'completed-text': todo.done }">
        {{ todo.content }}
      </div>

      <div class="todo-meta">
        <span v-if="todo.createTime" class="meta-time">
          <Clock :size="12" />
          {{ formatTime(todo.createTime) }}
        </span>
        <span
          v-if="todo.todoImportance && todo.todoImportance > 1"
          class="meta-importance"
          :style="{ color: getImportanceColor(todo.todoImportance) }"
        >
          {{ '★'.repeat(todo.todoImportance - 1) }}
        </span>
      </div>
    </div>

    <!-- 操作按钮 -->
    <div class="todo-actions">
      <button class="action-btn delete-btn" @click="handleDelete" title="删除">
        <Trash2 :size="14" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.todo-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 20px 0;
  background: transparent;
  border: none;
  border-bottom: 1px solid var(--color-border);
  transition: all 0.2s ease;
  position: relative;
}

.todo-card:hover {
  background: var(--color-bg-secondary);
  padding-left: 12px;
  padding-right: 12px;
  margin-left: -12px;
  margin-right: -12px;
  border-radius: 8px;
  border-bottom-color: transparent;
}

.todo-card.completed {
  opacity: 0.5;
}

/* 复选框 */
.checkbox {
  flex-shrink: 0;
  cursor: pointer;
  margin-top: 2px;
}

.checkbox-inner {
  width: 20px;
  height: 20px;
  border: 2px solid var(--color-border);
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  background: var(--color-bg-primary);
}

.checkbox-inner:hover {
  border-color: var(--color-primary);
}

.checkbox-inner.checked {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: white;
}

/* 内容区 */
.todo-content {
  flex: 1;
  min-width: 0;
}

.todo-text {
  font-size: 15px;
  line-height: 1.5;
  color: var(--color-text-primary);
  word-break: break-word;
}

.todo-text.completed-text {
  text-decoration: line-through;
  color: var(--color-text-tertiary);
}

.todo-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.meta-time {
  display: flex;
  align-items: center;
  gap: 4px;
}

.meta-importance {
  font-size: 14px;
  font-weight: bold;
}

/* 操作按钮 */
.todo-actions {
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.todo-card:hover .todo-actions {
  opacity: 1;
}

.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  border-radius: 6px;
  cursor: pointer;
  color: var(--color-text-tertiary);
  transition: all 0.2s ease;
}

.action-btn:hover {
  background: var(--color-bg-secondary);
}

.delete-btn:hover {
  color: var(--color-error);
  background: rgba(239, 68, 68, 0.1);
}
</style>

<script setup lang="ts">
import { Clock, Trash2 } from 'lucide-vue-next';
import type { Flash } from '@/api/trajectory/flash/flashData';

const props = defineProps<{
  flash: Flash;
}>();

const emit = defineEmits<{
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

// 删除闪念
const handleDelete = () => {
  if (props.flash.id) {
    emit('delete', props.flash.id);
  }
};
</script>

<template>
  <div class="flash-note">
    <!-- 左侧装饰条 -->
    <div class="flash-accent"></div>

    <!-- 内容区 -->
    <div class="flash-content">
      <div class="flash-text">{{ flash.content }}</div>
      <div class="flash-meta">
        <span v-if="flash.createTime" class="meta-time">
          <Clock :size="12" />
          {{ formatTime(flash.createTime) }}
        </span>
      </div>
    </div>

    <!-- 操作按钮 -->
    <div class="flash-actions">
      <button class="action-btn delete-btn" @click="handleDelete" title="删除">
        <Trash2 :size="14" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.flash-note {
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

.flash-note:hover {
  background: var(--color-bg-secondary);
  padding-left: 12px;
  padding-right: 12px;
  margin-left: -12px;
  margin-right: -12px;
  border-radius: 8px;
  border-bottom-color: transparent;
}

/* 左侧装饰条 */
.flash-accent {
  width: 3px;
  min-height: 40px;
  background: linear-gradient(
    180deg,
    var(--color-primary) 0%,
    var(--color-primary-light) 100%
  );
  border-radius: 2px;
  flex-shrink: 0;
  align-self: stretch;
}

/* 内容区 */
.flash-content {
  flex: 1;
  min-width: 0;
}

.flash-text {
  font-size: 15px;
  line-height: 1.6;
  color: var(--color-text-primary);
  word-break: break-word;
  white-space: pre-wrap;
}

.flash-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 6px;
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.meta-time {
  display: flex;
  align-items: center;
  gap: 4px;
}

/* 操作按钮 */
.flash-actions {
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.flash-note:hover .flash-actions {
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
  background: var(--color-bg-tertiary);
}

.delete-btn:hover {
  color: var(--color-error);
  background: rgba(239, 68, 68, 0.1);
}
</style>

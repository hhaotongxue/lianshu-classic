<template>
  <div
    class="flash-card"
    :class="{ 'done': flash.done }"
    @click="$emit('click', flash)"
  >
    <!-- 左侧类型图标 -->
    <div class="card-icon flash-icon">
      <Zap :size="16" />
    </div>

    <!-- 中间内容区 -->
    <div class="card-content">
      <div class="content-text">{{ flash.content }}</div>
      <div class="content-meta">
        <span class="meta-time">
          <Clock :size="12" />
          {{ formatTime(flash.createTime) }}
        </span>
      </div>
    </div>

    <!-- 右侧操作区 -->
    <div class="card-actions">
      <span class="flash-badge">闪念</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Zap, Clock } from 'lucide-vue-next';
import type { Flash } from '@/api/trajectory/flash/flashData';

defineProps<{
  flash: Flash;
}>();

defineEmits<{
  (e: 'click', flash: Flash): void;
  (e: 'toggle', flash: Flash): void;
}>();

const formatTime = (timeStr: string | undefined): string => {
  if (!timeStr) return '';

  const date = new Date(timeStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 7) return `${days}天前`;

  return `${date.getMonth() + 1}/${date.getDate()}`;
};
</script>

<style scoped>
.flash-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.flash-card:hover {
  border-color: var(--color-primary);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.flash-card.done {
  opacity: 0.6;
}

.flash-card.done .content-text {
  text-decoration: line-through;
  color: var(--color-text-tertiary);
}

.card-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  flex-shrink: 0;
}

.flash-icon {
  background: linear-gradient(135deg, #FFD93D 0%, #FFB700 100%);
  color: white;
}

.todo-icon {
  background: linear-gradient(135deg, #74C0FC 0%, #4DABF7 100%);
  color: white;
}

.card-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.content-text {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.content-meta {
  display: flex;
  align-items: center;
  gap: 10px;
}

.meta-time {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.meta-importance {
  display: flex;
  gap: 2px;
  color: var(--color-warning);
}

.card-actions {
  flex-shrink: 0;
}

.check-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 2px solid var(--color-border);
  background: transparent;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  color: transparent;
}

.check-btn:hover {
  border-color: var(--color-success);
  color: var(--color-success);
}

.check-btn.checked {
  border-color: var(--color-success);
  background: var(--color-success);
  color: white;
}

.flash-badge {
  padding: 4px 10px;
  background: linear-gradient(135deg, rgba(255, 217, 61, 0.2) 0%, rgba(255, 183, 0, 0.2) 100%);
  color: #FFB700;
  font-size: 12px;
  font-weight: 600;
  border-radius: 6px;
}

/* 响应式 */
@media (max-width: 640px) {
  .flash-card {
    padding: 12px;
  }

  .card-icon {
    width: 32px;
    height: 32px;
  }

  .content-text {
    font-size: 13px;
  }
}
</style>

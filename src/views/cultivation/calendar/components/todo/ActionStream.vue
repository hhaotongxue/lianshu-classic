<script setup lang="ts">
import { computed } from 'vue';
import FlashNote from './FlashNote.vue';
import type { Flash } from '@/api/trajectory/flash/flashData';
import { Inbox } from 'lucide-vue-next';

const props = defineProps<{
  items: Flash[];
}>();

const emit = defineEmits<{
  toggleDone: [id: string];
  deleteItem: [id: string];
}>();

// 按置顶和优先级排序
const sortedItems = computed(() => {
  return [...props.items].sort((a, b) => {
    // 置顶优先
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    // 优先级高的在前
    const priorityA = a.priority || 2;
    const priorityB = b.priority || 2;
    if (priorityA !== priorityB) return priorityB - priorityA;
    // 时间倒序
    const timeA = a.createTime ? new Date(a.createTime).getTime() : 0;
    const timeB = b.createTime ? new Date(b.createTime).getTime() : 0;
    return timeB - timeA;
  });
});

// 处理完成切换
const handleToggleDone = (id: string) => {
  emit('toggleDone', id);
};

// 处理删除
const handleDelete = (id: string) => {
  emit('deleteItem', id);
};
</script>

<template>
  <div class="action-stream">
    <!-- 空状态 -->
    <div v-if="sortedItems.length === 0" class="empty-state">
      <Inbox :size="48" class="empty-icon" />
      <p class="empty-title">还没有任何记录</p>
      <p class="empty-hint">在上方输入框记录你的想法</p>
    </div>

    <!-- 信息流 -->
    <div v-else class="stream-list">
      <template v-for="item in sortedItems" :key="item.id">
        <FlashNote
          :flash="item"
          @toggle-done="handleToggleDone"
          @delete="handleDelete"
        />
      </template>
    </div>
  </div>
</template>

<style scoped>
.action-stream {
  width: 100%;
  min-height: 200px;
}

.stream-list {
  display: flex;
  flex-direction: column;
  gap: 0;
  padding-top: 8px;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;
}

.empty-icon {
  color: var(--color-text-tertiary);
  opacity: 0.5;
  margin-bottom: 16px;
}

.empty-title {
  font-size: 18px;
  font-weight: 500;
  color: var(--color-text-secondary);
  margin-bottom: 8px;
}

.empty-hint {
  font-size: 14px;
  color: var(--color-text-tertiary);
  max-width: 300px;
  line-height: 1.5;
}
</style>

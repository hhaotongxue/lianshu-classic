<template>
  <div class="long-memo-overlay" @click.self="$emit('close')">
    <div class="long-memo-panel">
      <!-- 面板头部 -->
      <div class="panel-header">
        <div class="header-title">
          <Archive class="title-icon" />
          <h2>长久备忘</h2>
        </div>
        <button class="close-btn" @click="$emit('close')">
          <X class="close-icon" />
        </button>
      </div>

      <!-- 说明提示 -->
      <div class="panel-hint">
        <Info class="hint-icon" />
        <span>长久备忘不会出现在每日待办中，适合存放暂时搁置的任务</span>
      </div>

      <!-- 备忘列表 -->
      <div class="memo-list" v-if="memos.length > 0">
        <div
          v-for="memo in memos"
          :key="memo.id"
          class="memo-item"
          :class="{ 'done': memo.done }"
        >
          <div class="memo-content">
            <div
              class="memo-checkbox"
              :class="{ 'checked': memo.done }"
              @click="$emit('toggleDone', memo)"
            >
              <Check v-if="memo.done" class="check-icon" />
            </div>
            <div class="memo-info">
              <span class="memo-title">{{ memo.title }}</span>
              <span class="memo-desc" v-if="memo.content">{{ memo.content }}</span>
              <span class="memo-date" v-if="memo.createTime">
                创建于 {{ formatDate(memo.createTime) }}
              </span>
            </div>
          </div>
          <div class="memo-actions">
            <button
              class="action-btn convert-btn"
              @click="$emit('convertToDaily', memo)"
              title="转为今日待办"
            >
              <CalendarPlus class="action-icon" />
              转为今日
            </button>
            <button
              class="action-btn delete-btn"
              @click="confirmDelete(memo)"
              title="删除"
            >
              <Trash2 class="action-icon" />
            </button>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-else class="empty-state">
        <Archive class="empty-icon" />
        <p>暂无长久备忘</p>
        <span class="empty-hint">可以将暂时不处理的待办转为长久备忘</span>
      </div>

      <!-- 确认删除弹窗 -->
      <div v-if="showDeleteConfirm" class="confirm-overlay" @click.self="showDeleteConfirm = false">
        <div class="confirm-dialog">
          <p>确定要删除这条备忘吗？</p>
          <div class="confirm-actions">
            <button class="cancel-btn" @click="showDeleteConfirm = false">取消</button>
            <button class="delete-confirm-btn" @click="handleDelete">删除</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Archive, X, Info, Check, CalendarPlus, Trash2 } from 'lucide-vue-next';
import type { Memo } from '@/api/trajectory/memo/memoData';

defineProps<{
  memos: Memo[];
}>();

const emit = defineEmits<{
  close: [];
  toggleDone: [memo: Memo];
  convertToDaily: [memo: Memo];
  delete: [memo: Memo];
}>();

const showDeleteConfirm = ref(false);
const pendingDeleteMemo = ref<Memo | null>(null);

const formatDate = (date: Date | string | undefined) => {
  if (!date) return '';
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const confirmDelete = (memo: Memo) => {
  pendingDeleteMemo.value = memo;
  showDeleteConfirm.value = true;
};

const handleDelete = () => {
  if (pendingDeleteMemo.value) {
    emit('delete', pendingDeleteMemo.value);
  }
  showDeleteConfirm.value = false;
  pendingDeleteMemo.value = null;
};
</script>

<style scoped>
.long-memo-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.2s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.long-memo-panel {
  width: 90%;
  max-width: 600px;
  max-height: 80vh;
  background-color: var(--color-bg-card);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-xl);
  display: flex;
  flex-direction: column;
  animation: slideUp 0.3s ease;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid var(--color-border);
}

.header-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.title-icon {
  width: 24px;
  height: 24px;
  color: var(--color-primary);
}

.header-title h2 {
  margin: 0;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.close-btn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 8px;
  color: var(--color-text-tertiary);
  border-radius: var(--radius-md);
  transition: all var(--transition-fast);
}

.close-btn:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.close-icon {
  width: 20px;
  height: 20px;
}

.panel-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  background-color: var(--color-bg-secondary);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.hint-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.memo-list {
  flex: 1;
  overflow-y: auto;
  padding: 16px 24px;
}

.memo-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 16px;
  background-color: var(--color-bg-page);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  margin-bottom: 12px;
  transition: all var(--transition-fast);
}

.memo-item:last-child {
  margin-bottom: 0;
}

.memo-item:hover {
  border-color: var(--color-primary-light);
}

.memo-item.done {
  opacity: 0.6;
}

.memo-content {
  display: flex;
  gap: 12px;
  flex: 1;
  min-width: 0;
}

.memo-checkbox {
  width: 22px;
  height: 22px;
  border: 2px solid var(--color-border);
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all var(--transition-fast);
  flex-shrink: 0;
  margin-top: 2px;
}

.memo-checkbox:hover {
  border-color: var(--color-primary);
}

.memo-checkbox.checked {
  background-color: var(--color-success);
  border-color: var(--color-success);
}

.check-icon {
  width: 14px;
  height: 14px;
  color: white;
}

.memo-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.memo-title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
}

.memo-item.done .memo-title {
  text-decoration: line-through;
  color: var(--color-text-tertiary);
}

.memo-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.memo-date {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.memo-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  border: none;
  border-radius: var(--radius-md);
  font-size: var(--font-size-xs);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.convert-btn {
  background-color: var(--color-primary-light);
  color: var(--color-primary);
}

.convert-btn:hover {
  background-color: var(--color-primary);
  color: white;
}

.delete-btn {
  background-color: var(--color-bg-secondary);
  color: var(--color-text-tertiary);
}

.delete-btn:hover {
  background-color: var(--color-danger-light);
  color: var(--color-danger);
}

.action-icon {
  width: 14px;
  height: 14px;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 64px 24px;
  color: var(--color-text-tertiary);
}

.empty-icon {
  width: 48px;
  height: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-state p {
  margin: 0 0 8px;
  font-size: var(--font-size-base);
}

.empty-hint {
  font-size: var(--font-size-sm);
}

/* 确认删除弹窗 */
.confirm-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-xl);
}

.confirm-dialog {
  background-color: var(--color-bg-card);
  padding: 24px;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  text-align: center;
}

.confirm-dialog p {
  margin: 0 0 20px;
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
}

.confirm-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
}

.cancel-btn,
.delete-confirm-btn {
  padding: 8px 20px;
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.cancel-btn {
  background: none;
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
}

.cancel-btn:hover {
  background-color: var(--color-bg-hover);
}

.delete-confirm-btn {
  background-color: var(--color-danger);
  border: none;
  color: white;
}

.delete-confirm-btn:hover {
  background-color: var(--color-danger-dark);
}
</style>

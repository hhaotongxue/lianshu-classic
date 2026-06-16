<template>
  <div class="flash-modal-overlay" @click.self="$emit('close')">
    <div class="flash-modal">
      <div class="modal-header">
        <h3>{{ flash ? '编辑闪念' : '新增闪念' }}</h3>
        <button class="close-btn" @click="$emit('close')">
          <X class="close-icon" />
        </button>
      </div>

      <div class="modal-body">
        <!-- 内容输入框 -->
        <div class="form-group">
          <textarea
            v-model="content"
            placeholder="输入内容..."
            class="content-input"
            rows="4"
            ref="contentInput"
            @keydown.meta.enter="handleSubmit"
            @keydown.ctrl.enter="handleSubmit"
          />
        </div>
      </div>

      <div class="modal-footer">
        <button class="cancel-btn" @click="$emit('close')">取消</button>
        <button
          class="submit-btn"
          @click="handleSubmit"
          :disabled="!content.trim()"
        >
          保存
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { X } from 'lucide-vue-next';

interface FlashData {
  id?: string;
  content: string;
}

const props = defineProps<{
  flash?: FlashData; // 编辑时传入已有的闪念数据
}>();

const emit = defineEmits<{
  close: [];
  submit: [data: FlashData];
}>();

const contentInput = ref<HTMLTextAreaElement>();
const content = ref('');

// 如果是编辑模式，初始化表单数据
watch(() => props.flash, (flashData) => {
  if (flashData) {
    content.value = flashData.content || '';
  }
}, { immediate: true });

const handleSubmit = () => {
  if (!content.value.trim()) return;

  emit('submit', {
    id: props.flash?.id, // 如果是编辑模式，传递id
    content: content.value.trim()
  });
};

// 自动聚焦到输入框
onMounted(() => {
  contentInput.value?.focus();
});
</script>

<style scoped>
.flash-modal-overlay {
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
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.flash-modal {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-xl);
  width: 90%;
  max-width: 520px;
  overflow: hidden;
  animation: slideUp 0.3s ease;
}

@keyframes slideUp {
  from {
    transform: translateY(20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid var(--color-border);
}

.modal-header h3 {
  margin: 0;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.close-btn {
  background: none;
  border: none;
  padding: 6px;
  cursor: pointer;
  color: var(--color-text-tertiary);
  border-radius: var(--radius-sm);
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

.modal-body {
  padding: 24px;
  max-height: 60vh;
  overflow-y: auto;
}

.form-group {
  margin-bottom: 20px;
}

.form-group:last-child {
  margin-bottom: 0;
}

.content-input {
  width: 100%;
  padding: 12px 16px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  background-color: var(--color-bg-page);
  resize: vertical;
  min-height: 100px;
  font-family: inherit;
  line-height: 1.5;
  transition: all var(--transition-fast);
}

.content-input:focus {
  outline: none;
  border-color: var(--color-primary);
}

.content-input::placeholder {
  color: var(--color-text-tertiary);
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 24px;
  border-top: 1px solid var(--color-border);
  background-color: var(--color-bg-secondary);
}

.cancel-btn,
.submit-btn {
  padding: 10px 24px;
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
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

.submit-btn {
  background-color: var(--color-primary);
  border: none;
  color: white;
}

.submit-btn:hover:not(:disabled) {
  background-color: var(--color-primary-dark);
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 暗色主题 */
:global(.dark-theme) .flash-modal {
  background-color: var(--color-bg-card);
}
</style>

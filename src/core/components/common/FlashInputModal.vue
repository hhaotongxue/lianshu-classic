<template>
  <Transition name="slide-up">
    <div v-if="visible" class="flash-input-container">
      <div class="input-content">
        <!-- 主输入区域 -->
        <div class="input-container">
          <div class="input-header">
            <div class="type-selector">
              <button
                class="type-btn"
                :class="{ active: inputType === 'flash' }"
                @click="inputType = 'flash'"
              >
                <Zap :size="16" />
                闪念
              </button>
              <button
                class="type-btn"
                :class="{ active: inputType === 'todo' }"
                @click="inputType = 'todo'"
              >
                <CheckSquare :size="16" />
                待办
              </button>
            </div>
            
          </div>

          <textarea
            ref="textareaRef"
            v-model="content"
            class="main-input"
            :placeholder="inputType === 'flash' ? '记录你的灵感与想法...' : '添加新的待办事项...'"
            @keydown.ctrl.enter.prevent="handleSubmit"
            @keydown.meta.enter.prevent="handleSubmit"
          ></textarea>

          <!-- 待办选项 -->
          <div v-if="inputType === 'todo'" class="todo-options">
            <div class="option-group">
              <Calendar :size="16" class="option-icon" />
              <input
                v-model="todoDate"
                type="date"
                class="date-input"
              />
            </div>
            <div class="option-group">
              <Star :size="16" class="option-icon" />
              <div class="importance-selector">
                <button
                  v-for="i in 5"
                  :key="i"
                  class="star-btn"
                  :class="{ active: importance >= i }"
                  @click="importance = i"
                >
                  <Star :size="14" :fill="importance >= i ? 'currentColor' : 'none'" />
                </button>
              </div>
            </div>
          </div>

          <!-- 底部操作栏 -->
          <div class="input-footer">
            <div class="shortcut-hint">
              <Command :size="14" />
              <span>+ Enter 提交</span>
            </div>
            <button
              class="submit-btn"
              :disabled="!content.trim()"
              @click="handleSubmit"
            >
              <Send :size="16" />
              {{ inputType === 'flash' ? '记录' : '添加' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import { Zap, CheckSquare, X, Calendar, Star, Send, Command } from 'lucide-vue-next';

const props = defineProps<{
  visible: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', data: {
    content: string;
    type: 'flash' | 'todo';
    todoDate?: string;
    importance?: number;
  }): void;
}>();

const textareaRef = ref<HTMLTextAreaElement>();
const inputType = ref<'flash' | 'todo'>('flash');
const content = ref('');
const todoDate = ref('');
const importance = ref(3);

// 当弹窗显示时，自动聚焦输入框
watch(() => props.visible, (newVal) => {
  if (newVal) {
    nextTick(() => {
      textareaRef.value?.focus();
    });
  }
});

const handleSubmit = () => {
  if (!content.value.trim()) return;

  const submitData: any = {
    content: content.value.trim(),
    type: inputType.value,
  };

  if (inputType.value === 'todo') {
    submitData.todoDate = todoDate.value || new Date().toISOString().split('T')[0];
    submitData.importance = importance.value;
  }

  emit('submit', submitData);

  // 重置表单
  content.value = '';
  todoDate.value = '';
  importance.value = 3;
};
</script>

<style scoped>
.flash-input-container {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 100;
  display: flex;
  justify-content: center;
  padding: 0 20px 20px;
  pointer-events: none;
}

.input-content {
  width: 100%;
  max-width: 680px;
  pointer-events: auto;
  background: var(--color-bg-card);
  border-radius: 16px;
  box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.1), 0 8px 40px rgba(0, 0, 0, 0.15);
  border: 1px solid var(--color-border);
  overflow: hidden;
  backdrop-filter: blur(10px);
}

.input-container {
  /* background: var(--color-bg-card); */ /* Moved to .input-content */
  border-radius: 16px; /* Moved to .input-content */
  /* box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15); */ /* Moved to .input-content */
  /* border: 1px solid var(--color-border); */ /* Moved to .input-content */
  overflow: hidden;
  backdrop-filter: blur(10px); /* Moved to .input-content */
}

.input-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid var(--color-border);
}

.type-selector {
  display: flex;
  gap: 8px;
  background: var(--color-bg-secondary);
  padding: 4px;
  border-radius: 8px;
}

.type-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  font-size: 14px;
  font-weight: 500;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.type-btn:hover {
  color: var(--color-text-primary);
  background: var(--color-bg-tertiary);
}

.type-btn.active {
  background: var(--color-bg-card);
  color: var(--color-primary);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.close-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6px;
  border: none;
  background: transparent;
  color: var(--color-text-tertiary);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.close-btn:hover {
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
}

.main-input {
  width: 100%;
  min-height: 80px;
  max-height: 160px;
  padding: 16px 20px;
  border: none;
  background: transparent;
  color: var(--color-text-primary);
  font-size: 16px;
  line-height: 1.6;
  resize: vertical;
  outline: none;
  font-family: inherit;
}

.main-input::placeholder {
  color: var(--color-text-tertiary);
}

.todo-options {
  display: flex;
  gap: 16px;
  padding: 12px 20px;
  border-top: 1px solid var(--color-border);
  background: var(--color-bg-secondary);
}

.option-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.option-icon {
  color: var(--color-text-secondary);
  flex-shrink: 0;
}

.date-input {
  padding: 6px 10px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-bg-card);
  color: var(--color-text-primary);
  font-size: 14px;
  cursor: pointer;
  transition: border-color 0.2s;
}

.date-input:hover {
  border-color: var(--color-primary);
}

.date-input:focus {
  outline: none;
  border-color: var(--color-primary);
}

.importance-selector {
  display: flex;
  gap: 4px;
}

.star-btn {
  padding: 4px;
  border: none;
  background: transparent;
  color: var(--color-text-tertiary);
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.star-btn:hover {
  color: var(--color-warning);
  transform: scale(1.1);
}

.star-btn.active {
  color: var(--color-warning);
}

.input-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px;
  border-top: 1px solid var(--color-border);
  background: var(--color-bg-card);
}

.shortcut-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--color-text-tertiary);
}

.submit-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 20px;
  border: none;
  background: var(--color-primary);
  color: white;
  font-size: 14px;
  font-weight: 500;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.submit-btn:hover:not(:disabled) {
  background: var(--color-primary-dark);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(var(--color-primary-rgb), 0.3);
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 过渡动画 */
.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.3s ease;
}

.slide-up-enter-from {
  opacity: 0;
  transform: translateY(100%);
}

.slide-up-leave-to {
  opacity: 0;
  transform: translateY(20px);
}

/* 移动端适配 */
@media (max-width: 768px) {
  .flash-input-container {
    padding: 0 12px 12px;
  }

  .main-input {
    min-height: 60px;
    font-size: 15px;
    padding: 12px 16px;
  }

  .todo-options {
    flex-direction: column;
    gap: 12px;
  }

  .input-footer {
    padding: 10px 16px;
  }
}
</style>

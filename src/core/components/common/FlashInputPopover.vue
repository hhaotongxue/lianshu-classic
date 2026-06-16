<template>
  <Transition name="pop-up">
    <div 
      v-if="visible"
      class="flash-popover-container"
      :style="popoverStyle"
      @click.stop
    >
      <div class="flash-popover-card" ref="cardRef">
        <!-- 输入区域 -->
        <div class="input-wrapper">
          <textarea
            ref="textareaRef"
            v-model="content"
            class="flash-textarea"
            placeholder="记录你的灵感与想法..."
            @keydown.enter.exact.prevent="handleSubmit"
            @keydown.escape="handleClose"
            @keydown.meta.enter.prevent="handleSubmit"
            @keydown.ctrl.enter.prevent="handleSubmit"
            :rows="3"
          ></textarea>
        </div>
        
        <!-- 底部操作栏 -->
        <div class="action-bar">
          <div class="left-section">
            <div class="type-badge">
              <Zap :size="12" />
              <span>闪念</span>
            </div>
          </div>
          <div class="right-section">
            <span class="shortcut-hint">Enter 发送</span>
            <button 
              class="submit-btn"
              :disabled="!content.trim() || isSubmitting"
              @click="handleSubmit"
            >
              <ArrowUp :size="16" />
            </button>
          </div>
        </div>
      </div>
      
      <!-- 小三角指向按钮 -->
      <div class="popover-arrow"></div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue';
import { Zap, ArrowUp } from 'lucide-vue-next';
import { saveFlashAPI } from '@/api/trajectory/flash/flashApi';
import { generateUUIDv7 } from '@/core/utils/uuid';

const props = defineProps<{
  visible: boolean;
  buttonPosition: { right: number; bottom: number };
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'saved'): void;
}>();

const content = ref('');
const isSubmitting = ref(false);
const textareaRef = ref<HTMLTextAreaElement>();
const cardRef = ref<HTMLElement>();

// 计算弹出框位置（在按钮左上方）
const popoverStyle = computed(() => {
  return {
    right: `${props.buttonPosition.right + 60}px`,
    bottom: `${props.buttonPosition.bottom}px`,
  };
});

// 监听显示状态，自动聚焦
watch(() => props.visible, (newVal) => {
  if (newVal) {
    nextTick(() => {
      textareaRef.value?.focus();
    });
  }
});

// 点击外部关闭
const handleClickOutside = (event: MouseEvent) => {
  if (!props.visible) return;
  
  const target = event.target as HTMLElement;
  // 检查是否点击在弹出框内
  if (cardRef.value && !cardRef.value.contains(target)) {
    // 检查是否点击的是悬浮按钮（不要关闭）
    if (target.closest('.ai-assistant-button')) return;
    emit('close');
  }
};

onMounted(() => {
  document.addEventListener('mousedown', handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener('mousedown', handleClickOutside);
});

// 提交闪念
const handleSubmit = async () => {
  if (!content.value.trim() || isSubmitting.value) return;
  
  isSubmitting.value = true;
  const flashContent = content.value.trim();
  
  const contentJson = JSON.stringify({
    type: 'doc',
    content: [{
      type: 'paragraph',
      content: [{
        type: 'text',
        text: flashContent
      }]
    }]
  });

  try {
    await saveFlashAPI({
      id: generateUUIDv7(),
      content: flashContent,
      contentJson: contentJson,
      tagIds: [],
      done: false,
      pinned: false,
      priority: 3
    });
    
    content.value = '';
    emit('saved');
    emit('close');
  } catch (error) {
    console.error('Failed to save flash:', error);
  } finally {
    isSubmitting.value = false;
  }
};

// 关闭
const handleClose = () => {
  emit('close');
};
</script>

<style scoped>
.flash-popover-container {
  position: fixed;
  z-index: 10000;
}

.flash-popover-card {
  width: 340px;
  background: var(--color-bg-card, #ffffff);
  border-radius: 16px;
  box-shadow: 
    0 20px 40px rgba(0, 0, 0, 0.15),
    0 0 0 1px rgba(0, 0, 0, 0.05);
  overflow: hidden;
  backdrop-filter: blur(20px);
}

/* Dark mode */
:root[data-theme='dark'] .flash-popover-card,
.dark-theme .flash-popover-card {
  background: rgba(40, 40, 40, 0.98);
  box-shadow: 
    0 20px 40px rgba(0, 0, 0, 0.4),
    0 0 0 1px rgba(255, 255, 255, 0.1);
}

.input-wrapper {
  padding: 16px 16px 8px;
}

.flash-textarea {
  width: 100%;
  min-height: 80px;
  max-height: 160px;
  border: none;
  background: transparent;
  color: var(--color-text-primary, #1f2937);
  font-size: 15px;
  line-height: 1.6;
  resize: none;
  outline: none;
  font-family: inherit;
}

.flash-textarea::placeholder {
  color: var(--color-text-tertiary, #9ca3af);
}

.action-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 16px;
  border-top: 1px solid var(--color-border, rgba(0, 0, 0, 0.06));
}

.left-section {
  display: flex;
  align-items: center;
}

.type-badge {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  background: rgba(59, 130, 246, 0.1);
  color: #3B82F6;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
}

.right-section {
  display: flex;
  align-items: center;
  gap: 10px;
}

.shortcut-hint {
  font-size: 11px;
  color: var(--color-text-tertiary, #9ca3af);
}

.submit-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background: #3B82F6;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  box-shadow: 0 2px 6px rgba(59, 130, 246, 0.3);
}

.submit-btn:hover:not(:disabled) {
  background: #2563EB;
  transform: scale(1.05);
}

.submit-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  box-shadow: none;
}

/* 小三角箭头 */
.popover-arrow {
  position: absolute;
  right: -8px;
  bottom: 18px;
  width: 0;
  height: 0;
  border-top: 8px solid transparent;
  border-bottom: 8px solid transparent;
  border-left: 8px solid var(--color-bg-card, #ffffff);
}

.dark-theme .popover-arrow {
  border-left-color: rgba(40, 40, 40, 0.98);
}

/* 弹出动画 */
.pop-up-enter-active {
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.pop-up-leave-active {
  transition: all 0.15s ease-in;
}

.pop-up-enter-from {
  opacity: 0;
  transform: translateX(20px) scale(0.9);
}

.pop-up-leave-to {
  opacity: 0;
  transform: translateX(10px) scale(0.95);
}
</style>

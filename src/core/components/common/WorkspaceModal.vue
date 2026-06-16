<template>
  <Teleport to="body">
    <transition name="modal-fade">
      <div v-if="visible" class="workspace-modal-overlay" @click="handleClose">
        <transition name="modal-slide">
          <div
            v-if="visible"
            class="workspace-modal"
            @click.stop
            :style="{
              width: modalWidth,
              height: modalHeight
            }"
          >
            <!-- 关闭按钮 -->
            <button class="close-btn-fixed" @click="handleClose">
              <X class="close-icon" />
            </button>

            <!-- 内容区域 -->
            <div class="workspace-modal-body">
              <WorkspaceHomePage />
            </div>
          </div>
        </transition>
      </div>
    </transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { X } from 'lucide-vue-next';
import WorkspaceHomePage from '@/views/ai/WorkspaceHomePage.vue';

const props = defineProps<{
  visible: boolean;
}>();

const emit = defineEmits<{
  close: [];
}>();

// 窗口尺寸
const windowWidth = ref(window.innerWidth);
const windowHeight = ref(window.innerHeight);

// 响应式计算弹窗宽高 - 与 GlobalSettingsModal 保持一致
const modalWidth = computed(() => {
  if (windowWidth.value < 768) {
    return '95%';
  } else if (windowWidth.value < 1024) {
    return '90%';
  } else if (windowWidth.value < 1440) {
    return '85%';
  }
  return '1200px';
});

const modalHeight = computed(() => {
  if (windowHeight.value < 600) {
    return '90vh';
  }
  return '85vh';
});

// 监听窗口大小变化
const handleResize = () => {
  windowWidth.value = window.innerWidth;
  windowHeight.value = window.innerHeight;
};

onMounted(() => {
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
});

const handleClose = () => {
  emit('close');
};
</script>

<style scoped>
.workspace-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  backdrop-filter: blur(2px);
}

.workspace-modal {
  position: relative;
  background: var(--color-bg-primary);
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.workspace-modal-body {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* 关闭按钮 */
.close-btn-fixed {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
  transition: background 0.2s, color 0.2s;
}

.close-btn-fixed:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.close-icon {
  width: 16px;
  height: 16px;
}

/* 动画 */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.2s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-slide-enter-active,
.modal-slide-leave-active {
  transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.25s ease;
}

.modal-slide-enter-from,
.modal-slide-leave-to {
  transform: scale(0.95) translateY(10px);
  opacity: 0;
}
</style>

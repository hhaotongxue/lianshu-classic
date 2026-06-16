<template>
  <Transition name="float-btn">
    <button 
      v-show="visible"
      class="floating-comment-button"
      @click="scrollToComments"
      title="跳转到评论区"
    >
      <MessageCircle class="btn-icon" />
      <span v-if="commentCount > 0" class="comment-badge">{{ formatCount(commentCount) }}</span>
    </button>
  </Transition>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { MessageCircle } from 'lucide-vue-next';

interface Props {
  commentCount?: number;
  targetRef?: HTMLElement | null;
}

const props = withDefaults(defineProps<Props>(), {
  commentCount: 0
});

const emit = defineEmits<{
  (e: 'click'): void;
}>();

const visible = ref(true);

// 格式化数量
const formatCount = (count: number) => {
  if (count >= 1000) return Math.floor(count / 1000) + 'k';
  return count;
};

// 滚动到评论区
const scrollToComments = () => {
  emit('click');
  if (props.targetRef) {
    props.targetRef.scrollIntoView({ behavior: 'smooth' });
  }
};

// 监听滚动，靠近评论区时隐藏按钮
let scrollHandler: (() => void) | null = null;

onMounted(() => {
  scrollHandler = () => {
    if (!props.targetRef) return;
    const rect = props.targetRef.getBoundingClientRect();
    // 如果评论区已经在视口中，隐藏按钮
    visible.value = rect.top > window.innerHeight;
  };
  
  window.addEventListener('scroll', scrollHandler, true);
});

onUnmounted(() => {
  if (scrollHandler) {
    window.removeEventListener('scroll', scrollHandler, true);
  }
});
</script>

<style scoped>
.floating-comment-button {
  position: fixed;
  right: 32px;
  bottom: 32px;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--color-primary);
  color: white;
  border: none;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
  z-index: 100;
}

.floating-comment-button:hover {
  transform: scale(1.05);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
}

.btn-icon {
  width: 24px;
  height: 24px;
}

.comment-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  background: #ff4757;
  color: white;
  font-size: 12px;
  font-weight: 600;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 动画 */
.float-btn-enter-active,
.float-btn-leave-active {
  transition: all 0.3s ease;
}

.float-btn-enter-from,
.float-btn-leave-to {
  opacity: 0;
  transform: translateY(20px) scale(0.8);
}
</style>

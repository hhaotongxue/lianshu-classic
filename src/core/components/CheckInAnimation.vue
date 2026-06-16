<template>
  <div class="check-in-animation" v-if="show">
    <div class="animation-content">
      <div class="success-icon">
        <CheckCircle class="check-icon" />
      </div>
      <div class="success-text">打卡成功！</div>
      <div class="streak-text">连续打卡 {{ streak }} 天</div>
      <div class="confetti-container">
        <div v-for="i in 30" :key="i" class="confetti" :style="getConfettiStyle(i)"></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, defineProps, defineEmits } from 'vue';
import { CheckCircle } from 'lucide-vue-next';

const props = defineProps<{
  show: boolean,
  streak?: number
}>();

const emit = defineEmits<{
  'close': []
}>();

const streak = ref(props.streak || Math.floor(Math.random() * 10) + 1);
let timer: number | null = null;

// 生成随机五彩纸屑样式
const getConfettiStyle = (index: number) => {
  const colors = ['#FF7858', '#4F46E5', '#10B981', '#F59E0B', '#EC4899'];
  const size = Math.random() * 10 + 5;
  const color = colors[index % colors.length];
  const left = Math.random() * 100;
  const animationDelay = Math.random() * 2;
  const animationDuration = Math.random() * 3 + 2;
  
  return {
    '--size': `${size}px`,
    '--color': color,
    '--left': `${left}%`,
    '--delay': `${animationDelay}s`,
    '--duration': `${animationDuration}s`
  };
};

onMounted(() => {
  if (props.show) {
    // 3秒后自动关闭
    timer = window.setTimeout(() => {
      emit('close');
    }, 3000);
  }
});

onBeforeUnmount(() => {
  if (timer) {
    clearTimeout(timer);
  }
});
</script>

<style scoped>
.check-in-animation {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  background-color: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(5px);
  animation: fadeIn 0.3s ease;
}

.animation-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: var(--card-bg);
  border-radius: 20px;
  padding: 40px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
  position: relative;
  overflow: hidden;
  animation: scaleIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.success-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 80px;
  height: 80px;
  background-color: rgba(79, 70, 229, 0.1);
  border-radius: 50%;
  margin-bottom: 20px;
  animation: pulse 2s infinite;
}

.check-icon {
  width: 40px;
  height: 40px;
  color: var(--primary-color);
  animation: bounceIn 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.success-text {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-color);
  margin-bottom: 10px;
  animation: fadeInUp 0.6s 0.2s both;
}

.streak-text {
  font-size: 16px;
  color: var(--muted-text);
  animation: fadeInUp 0.6s 0.4s both;
}

.confetti-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  pointer-events: none;
}

.confetti {
  position: absolute;
  width: var(--size);
  height: var(--size);
  background-color: var(--color);
  top: -20px;
  left: var(--left);
  opacity: 0;
  animation: confettiFall var(--duration) var(--delay) linear infinite;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes scaleIn {
  from { transform: scale(0.8); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

@keyframes pulse {
  0% { transform: scale(1); }
  50% { transform: scale(1.05); }
  100% { transform: scale(1); }
}

@keyframes bounceIn {
  0% { transform: scale(0); }
  50% { transform: scale(1.2); }
  100% { transform: scale(1); }
}

@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes confettiFall {
  0% { 
    opacity: 1;
    transform: translateY(0) rotate(0deg); 
  }
  100% { 
    opacity: 0;
    transform: translateY(500px) rotate(720deg); 
  }
}

/* 暗黑模式 */
:root.dark .animation-content {
  background-color: var(--dark-background);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
}
</style>


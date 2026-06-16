<template>
  <div class="confetti-rain">
    <div 
      v-for="n in 50" 
      :key="n" 
      class="confetti-piece"
      :style="getConfettiStyle(n)"
    ></div>
  </div>
</template>

<script setup lang="ts">
// 彩带样式生成器
const getConfettiStyle = (index: number) => {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
    '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
    '#F8B500', '#FF7F50', '#00CED1', '#FFB6C1', '#98FB98'
  ];
  
  const color = colors[index % colors.length];
  const left = Math.random() * 100;
  const delay = Math.random() * 0.5;
  const duration = 1.5 + Math.random() * 1;
  const size = 8 + Math.random() * 8;
  const rotation = Math.random() * 360;
  const spread = -100 + Math.random() * 200;
  
  return {
    '--confetti-color': color,
    '--confetti-left': `${left}%`,
    '--confetti-delay': `${delay}s`,
    '--confetti-duration': `${duration}s`,
    '--confetti-size': `${size}px`,
    '--confetti-rotation': `${rotation}deg`,
    '--confetti-spread': `${spread}px`
  };
};
</script>

<style scoped>
.confetti-rain {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  z-index: 9999;
  overflow: hidden;
}

.confetti-piece {
  position: absolute;
  top: -20px;
  left: var(--confetti-left);
  width: var(--confetti-size);
  height: calc(var(--confetti-size) * 0.6);
  background-color: var(--confetti-color);
  opacity: 0;
  transform: rotate(var(--confetti-rotation));
  animation: confetti-fall var(--confetti-duration) var(--confetti-delay) cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards;
}

/* 彩带形状变化 */
.confetti-piece:nth-child(odd) {
  border-radius: 2px;
}

.confetti-piece:nth-child(even) {
  border-radius: 50%;
}

.confetti-piece:nth-child(3n) {
  width: calc(var(--confetti-size) * 0.5);
  height: var(--confetti-size);
}

@keyframes confetti-fall {
  0% {
    opacity: 1;
    top: -20px;
    transform: rotate(var(--confetti-rotation)) translateX(0);
  }
  25% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    top: 100vh;
    transform: rotate(calc(var(--confetti-rotation) + 720deg)) translateX(var(--confetti-spread));
  }
}
</style>

<template>
  <div class="confetti-explosion">
    <div 
      v-for="n in 80" 
      :key="n" 
      class="confetti-piece"
      :style="getExplosionStyle(n)"
    ></div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  position?: { x: number; y: number };
}>();

// 爆炸效果样式生成器
const getExplosionStyle = (index: number) => {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
    '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
    '#F8B500', '#FF7F50', '#00CED1', '#FFB6C1', '#98FB98'
  ];
  
  const color = colors[index % colors.length];
  const delay = Math.random() * 0.02;
  const duration = 0.5 + Math.random() * 0.4;
  const size = 8 + Math.random() * 14;
  
  // 360度均匀分布 + 随机偏移
  const baseAngle = (index / 80) * 360;
  const angle = baseAngle + (Math.random() - 0.5) * 40;
  const angleRad = (angle * Math.PI) / 180;
  
  // 爆炸距离
  const distance = 350 + Math.random() * 350;
  const endX = Math.cos(angleRad) * distance;
  const endY = Math.sin(angleRad) * distance;
  
  // 初始位置
  const startX = props.position?.x ?? window.innerWidth / 2;
  const startY = props.position?.y ?? window.innerHeight / 2;
  
  return {
    '--confetti-color': color,
    '--explosion-start-x': `${startX}px`,
    '--explosion-start-y': `${startY}px`,
    '--explosion-end-x': `${endX}px`,
    '--explosion-end-y': `${endY}px`,
    '--confetti-delay': `${delay}s`,
    '--confetti-duration': `${duration}s`,
    '--confetti-size': `${size}px`,
    '--confetti-rotation': `${Math.random() * 360}deg`
  };
};
</script>

<style scoped>
.confetti-explosion {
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
  position: fixed;
  width: var(--confetti-size);
  height: calc(var(--confetti-size) * 0.6);
  background-color: var(--confetti-color);
  opacity: 0;
  transform-origin: center center;
  animation: confetti-explode var(--confetti-duration) var(--confetti-delay) cubic-bezier(0.15, 0.85, 0.35, 1) forwards;
}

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

@keyframes confetti-explode {
  0% {
    opacity: 1;
    left: var(--explosion-start-x);
    top: var(--explosion-start-y);
    transform: translate(-50%, -50%) rotate(0deg);
  }
  10% {
    opacity: 1;
    transform: translate(
      calc(-50% + var(--explosion-end-x) * 0.5), 
      calc(-50% + var(--explosion-end-y) * 0.5)
    ) rotate(180deg);
  }
  60% {
    opacity: 0.8;
  }
  100% {
    opacity: 0;
    left: var(--explosion-start-x);
    top: var(--explosion-start-y);
    transform: translate(
      calc(-50% + var(--explosion-end-x)), 
      calc(-50% + var(--explosion-end-y) + 50px)
    ) rotate(540deg);
  }
}
</style>

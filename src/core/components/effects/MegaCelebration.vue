<template>
  <div class="mega-celebration">
    <!-- 满屏彩带雨 - 从多个方向 -->
    <div 
      v-for="n in 100" 
      :key="`rain-${n}`" 
      class="mega-confetti"
      :style="getConfettiStyle(n)"
    ></div>
    
    <!-- 多个爆炸点 -->
    <div 
      v-for="n in 150" 
      :key="`burst-${n}`" 
      class="mega-burst"
      :style="getBurstStyle(n)"
    ></div>
    
    <!-- 烟花效果 -->
    <div 
      v-for="n in 8" 
      :key="`firework-${n}`" 
      class="firework-container"
      :style="getFireworkPosition(n)"
    >
      <div 
        v-for="spark in 20" 
        :key="spark" 
        class="firework-spark"
        :style="getSparkStyle(spark, n)"
      ></div>
    </div>
    
    <!-- 星星闪烁 -->
    <div 
      v-for="n in 30" 
      :key="`star-${n}`" 
      class="mega-star"
      :style="getStarStyle(n)"
    >✨</div>
    
    <!-- 超级大文字 -->
    <div class="mega-text-container">
      <div class="mega-text">🎉</div>
      <div class="mega-text mega-text-main">100%</div>
      <div class="mega-text mega-text-sub">全部完成！</div>
    </div>
    
    <!-- 光圈效果 -->
    <div class="mega-glow"></div>
    <div class="mega-glow mega-glow-2"></div>
  </div>
</template>

<script setup lang="ts">
// 彩带样式
const getConfettiStyle = (index: number) => {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFEAA7', '#DDA0DD',
    '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9', '#FF7F50',
    '#FFD700', '#FF1493', '#00FF7F', '#FF4500', '#7B68EE'
  ];
  
  const color = colors[index % colors.length];
  const left = Math.random() * 100;
  const delay = Math.random() * 1.5;
  const duration = 2 + Math.random() * 2;
  const size = 10 + Math.random() * 15;
  const rotation = Math.random() * 360;
  const swingAmount = 50 + Math.random() * 100;
  
  return {
    '--color': color,
    '--left': `${left}%`,
    '--delay': `${delay}s`,
    '--duration': `${duration}s`,
    '--size': `${size}px`,
    '--rotation': `${rotation}deg`,
    '--swing': `${swingAmount}px`
  };
};

// 爆发粒子样式
const getBurstStyle = (index: number) => {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFEAA7', '#DDA0DD',
    '#FFD700', '#FF1493', '#00FF7F', '#FF4500', '#7B68EE'
  ];
  
  const color = colors[index % colors.length];
  
  // 随机选择爆发中心点
  const centerPoints = [
    { x: 20, y: 30 }, { x: 80, y: 30 },
    { x: 50, y: 50 }, { x: 30, y: 70 }, { x: 70, y: 70 }
  ];
  const center = centerPoints[index % centerPoints.length];
  
  const angle = (index / 150) * 360 + Math.random() * 30;
  const angleRad = (angle * Math.PI) / 180;
  const distance = 200 + Math.random() * 300;
  
  return {
    '--color': color,
    '--start-x': `${center.x}vw`,
    '--start-y': `${center.y}vh`,
    '--end-x': `${Math.cos(angleRad) * distance}px`,
    '--end-y': `${Math.sin(angleRad) * distance}px`,
    '--delay': `${Math.random() * 0.5}s`,
    '--duration': `${0.8 + Math.random() * 0.6}s`,
    '--size': `${6 + Math.random() * 12}px`
  };
};

// 烟花位置
const getFireworkPosition = (index: number) => {
  const positions = [
    { x: 15, y: 20 }, { x: 85, y: 25 },
    { x: 30, y: 40 }, { x: 70, y: 35 },
    { x: 20, y: 60 }, { x: 80, y: 55 },
    { x: 50, y: 30 }, { x: 45, y: 65 }
  ];
  const pos = positions[index - 1] || { x: 50, y: 50 };
  
  return {
    '--firework-x': `${pos.x}vw`,
    '--firework-y': `${pos.y}vh`,
    '--firework-delay': `${(index - 1) * 0.3}s`
  };
};

// 烟花火花样式
const getSparkStyle = (sparkIndex: number, fireworkIndex: number) => {
  const colors = ['#FFD700', '#FF6B6B', '#4ECDC4', '#FF1493', '#00FF7F'];
  const color = colors[(sparkIndex + fireworkIndex) % colors.length];
  
  const angle = (sparkIndex / 20) * 360;
  const angleRad = (angle * Math.PI) / 180;
  const distance = 80 + Math.random() * 120;
  
  return {
    '--spark-color': color,
    '--spark-end-x': `${Math.cos(angleRad) * distance}px`,
    '--spark-end-y': `${Math.sin(angleRad) * distance}px`,
    '--spark-delay': `${fireworkIndex * 0.3}s`
  };
};

// 星星样式
const getStarStyle = (index: number) => {
  return {
    '--star-x': `${Math.random() * 100}vw`,
    '--star-y': `${Math.random() * 100}vh`,
    '--star-delay': `${Math.random() * 2}s`,
    '--star-scale': `${0.5 + Math.random() * 1.5}`
  };
};
</script>

<style scoped>
.mega-celebration {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  z-index: 9999;
  overflow: hidden;
  background: radial-gradient(circle at center, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.6) 100%);
}

/* 满屏彩带 */
.mega-confetti {
  position: absolute;
  top: -30px;
  left: var(--left);
  width: var(--size);
  height: calc(var(--size) * 0.5);
  background-color: var(--color);
  transform: rotate(var(--rotation));
  animation: mega-fall var(--duration) var(--delay) ease-in forwards;
  box-shadow: 0 0 10px var(--color);
}

.mega-confetti:nth-child(odd) {
  border-radius: 2px;
}

.mega-confetti:nth-child(even) {
  border-radius: 50%;
}

.mega-confetti:nth-child(3n) {
  width: calc(var(--size) * 0.4);
  height: var(--size);
}

@keyframes mega-fall {
  0% {
    opacity: 1;
    top: -30px;
    transform: rotate(var(--rotation)) translateX(0);
  }
  100% {
    opacity: 0;
    top: 110vh;
    transform: rotate(calc(var(--rotation) + 1080deg)) translateX(var(--swing));
  }
}

/* 爆发粒子 */
.mega-burst {
  position: fixed;
  left: var(--start-x);
  top: var(--start-y);
  width: var(--size);
  height: var(--size);
  background-color: var(--color);
  border-radius: 50%;
  box-shadow: 0 0 15px var(--color), 0 0 30px var(--color);
  animation: mega-burst var(--duration) var(--delay) cubic-bezier(0.15, 0.85, 0.35, 1) forwards;
}

@keyframes mega-burst {
  0% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(0.5);
  }
  20% {
    opacity: 1;
    transform: translate(
      calc(-50% + var(--end-x) * 0.4), 
      calc(-50% + var(--end-y) * 0.4)
    ) scale(1.5);
  }
  100% {
    opacity: 0;
    transform: translate(
      calc(-50% + var(--end-x)), 
      calc(-50% + var(--end-y) + 80px)
    ) scale(0.2);
  }
}

/* 烟花容器 */
.firework-container {
  position: fixed;
  left: var(--firework-x);
  top: var(--firework-y);
  transform: translate(-50%, -50%);
}

/* 烟花火花 */
.firework-spark {
  position: absolute;
  width: 8px;
  height: 8px;
  background-color: var(--spark-color);
  border-radius: 50%;
  box-shadow: 0 0 20px var(--spark-color), 0 0 40px var(--spark-color);
  animation: firework-explode 1s var(--spark-delay) cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards;
  opacity: 0;
}

@keyframes firework-explode {
  0% {
    opacity: 0;
    transform: translate(0, 0) scale(0);
  }
  20% {
    opacity: 1;
    transform: translate(
      calc(var(--spark-end-x) * 0.3), 
      calc(var(--spark-end-y) * 0.3)
    ) scale(1.5);
  }
  100% {
    opacity: 0;
    transform: translate(
      var(--spark-end-x), 
      calc(var(--spark-end-y) + 40px)
    ) scale(0.3);
  }
}

/* 闪烁星星 */
.mega-star {
  position: fixed;
  left: var(--star-x);
  top: var(--star-y);
  font-size: calc(1.5rem * var(--star-scale));
  animation: star-twinkle 1s var(--star-delay) ease-in-out infinite;
  filter: drop-shadow(0 0 10px gold);
}

@keyframes star-twinkle {
  0%, 100% {
    opacity: 0;
    transform: scale(0.5) rotate(0deg);
  }
  50% {
    opacity: 1;
    transform: scale(1.2) rotate(180deg);
  }
}

/* 超级大文字 */
.mega-text-container {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  z-index: 10001;
}

.mega-text {
  font-weight: 900;
  text-align: center;
  animation: mega-text-pop 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
  opacity: 0;
}

.mega-text:first-child {
  font-size: 6rem;
  animation-delay: 0s;
}

.mega-text-main {
  font-size: 8rem;
  background: linear-gradient(
    45deg, 
    #FFD700 0%, #FF6B6B 20%, #FF1493 40%, 
    #4ECDC4 60%, #45B7D1 80%, #FFD700 100%
  );
  background-size: 300% 300%;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: mega-text-pop 0.8s 0.2s cubic-bezier(0.34, 1.56, 0.64, 1) forwards,
             rainbow-shift 2s ease infinite;
  filter: drop-shadow(0 0 30px rgba(255, 215, 0, 0.8));
}

.mega-text-sub {
  font-size: 3rem;
  color: white;
  text-shadow: 0 0 20px rgba(255, 255, 255, 0.8), 0 0 40px rgba(255, 215, 0, 0.6);
  animation-delay: 0.4s;
}

@keyframes mega-text-pop {
  0% {
    opacity: 0;
    transform: scale(0.3) rotate(-15deg);
  }
  60% {
    transform: scale(1.3) rotate(5deg);
  }
  100% {
    opacity: 1;
    transform: scale(1) rotate(0deg);
  }
}

@keyframes rainbow-shift {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}

/* 光圈效果 */
.mega-glow {
  position: fixed;
  top: 50%;
  left: 50%;
  width: 400px;
  height: 400px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 215, 0, 0.4) 0%, transparent 70%);
  transform: translate(-50%, -50%);
  animation: glow-pulse 1.5s ease-in-out infinite;
}

.mega-glow-2 {
  width: 600px;
  height: 600px;
  background: radial-gradient(circle, rgba(255, 107, 107, 0.3) 0%, transparent 70%);
  animation-delay: 0.5s;
}

@keyframes glow-pulse {
  0%, 100% {
    opacity: 0.5;
    transform: translate(-50%, -50%) scale(0.8);
  }
  50% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.2);
  }
}
</style>

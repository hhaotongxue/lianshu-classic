<template>
  <div class="galaxy-celebration">
    <!-- 星空背景粒子 -->
    <div 
      v-for="n in 100" 
      :key="`star-${n}`" 
      class="space-star"
      :style="getStarStyle(n)"
    ></div>
    
    <!-- 流星 -->
    <div 
      v-for="n in 12" 
      :key="`meteor-${n}`" 
      class="meteor"
      :style="getMeteorStyle(n)"
    ></div>
    
    <!-- 彩虹光环 -->
    <div class="rainbow-rings">
      <div v-for="n in 5" :key="n" class="ring" :style="{ '--ring-index': n }"></div>
    </div>
    
    <!-- 星云粒子 -->
    <div 
      v-for="n in 60" 
      :key="`nebula-${n}`" 
      class="nebula-particle"
      :style="getNebulaStyle(n)"
    ></div>
    
    <!-- 旋转星系 -->
    <div class="galaxy-spiral">
      <div v-for="n in 80" :key="n" class="spiral-star" :style="getSpiralStyle(n)"></div>
    </div>
    
    <!-- 主文字 -->
    <div class="galaxy-text-container">
      <div class="galaxy-icon">🌟</div>
      <div class="galaxy-text-main">LEGENDARY</div>
      <div class="galaxy-text-sub">✦ 完美成就 · 100% ✦</div>
      <div class="galaxy-sparkles">
        <span v-for="n in 5" :key="n" class="sparkle" :style="{ '--sparkle-delay': `${n * 0.2}s` }">✧</span>
      </div>
    </div>
    
    <!-- 光柱效果 -->
    <div class="light-beam"></div>
    <div class="light-beam light-beam-2"></div>
  </div>
</template>

<script setup lang="ts">
// 星星样式
const getStarStyle = (index: number) => {
  const size = 1 + Math.random() * 3;
  return {
    '--star-x': `${Math.random() * 100}vw`,
    '--star-y': `${Math.random() * 100}vh`,
    '--star-size': `${size}px`,
    '--star-delay': `${Math.random() * 3}s`,
    '--star-duration': `${1 + Math.random() * 2}s`
  };
};

// 流星样式
const getMeteorStyle = (index: number) => {
  return {
    '--meteor-x': `${20 + Math.random() * 60}vw`,
    '--meteor-delay': `${index * 0.3}s`,
    '--meteor-duration': `${0.8 + Math.random() * 0.5}s`
  };
};

// 星云粒子样式
const getNebulaStyle = (index: number) => {
  const colors = [
    'rgba(147, 112, 219, 0.8)',
    'rgba(138, 43, 226, 0.7)',
    'rgba(75, 0, 130, 0.6)',
    'rgba(255, 105, 180, 0.7)',
    'rgba(0, 191, 255, 0.6)'
  ];
  return {
    '--nebula-x': `${Math.random() * 100}vw`,
    '--nebula-y': `${Math.random() * 100}vh`,
    '--nebula-color': colors[index % colors.length],
    '--nebula-size': `${20 + Math.random() * 40}px`,
    '--nebula-delay': `${Math.random() * 2}s`
  };
};

// 螺旋星系样式
const getSpiralStyle = (index: number) => {
  const angle = (index / 80) * 720; // 两圈
  const radius = 50 + index * 2;
  return {
    '--spiral-angle': `${angle}deg`,
    '--spiral-radius': `${radius}px`,
    '--spiral-delay': `${index * 0.02}s`,
    '--spiral-size': `${2 + (index / 20)}px`
  };
};
</script>

<style scoped>
.galaxy-celebration {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  z-index: 9999;
  overflow: hidden;
  background: radial-gradient(ellipse at center, 
    rgba(25, 25, 60, 0.95) 0%, 
    rgba(10, 10, 30, 0.98) 50%,
    rgba(0, 0, 10, 1) 100%);
}

/* 星星 */
.space-star {
  position: fixed;
  left: var(--star-x);
  top: var(--star-y);
  width: var(--star-size);
  height: var(--star-size);
  background: white;
  border-radius: 50%;
  box-shadow: 0 0 10px white, 0 0 20px white;
  animation: star-twinkle var(--star-duration) var(--star-delay) ease-in-out infinite;
}

@keyframes star-twinkle {
  0%, 100% { opacity: 0.3; transform: scale(0.8); }
  50% { opacity: 1; transform: scale(1.2); }
}

/* 流星 */
.meteor {
  position: fixed;
  left: var(--meteor-x);
  top: -50px;
  width: 4px;
  height: 100px;
  background: linear-gradient(180deg, white 0%, transparent 100%);
  border-radius: 2px;
  opacity: 0;
  animation: meteor-fall var(--meteor-duration) var(--meteor-delay) ease-in forwards;
  box-shadow: 0 0 20px white, 0 0 40px rgba(255, 255, 255, 0.5);
}

@keyframes meteor-fall {
  0% {
    opacity: 1;
    transform: translateY(0) translateX(0) rotate(45deg);
  }
  100% {
    opacity: 0;
    transform: translateY(100vh) translateX(100px) rotate(45deg);
  }
}

/* 彩虹光环 */
.rainbow-rings {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

.ring {
  position: absolute;
  top: 50%;
  left: 50%;
  width: calc(150px + var(--ring-index) * 80px);
  height: calc(150px + var(--ring-index) * 80px);
  border: 3px solid;
  border-color: transparent;
  border-top-color: hsl(calc(var(--ring-index) * 60), 100%, 60%);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  animation: ring-spin 3s calc(var(--ring-index) * 0.2s) linear infinite,
             ring-pulse 2s ease-in-out infinite;
  opacity: 0.7;
}

@keyframes ring-spin {
  0% { transform: translate(-50%, -50%) rotate(0deg); }
  100% { transform: translate(-50%, -50%) rotate(360deg); }
}

@keyframes ring-pulse {
  0%, 100% { opacity: 0.4; }
  50% { opacity: 0.8; }
}

/* 星云粒子 */
.nebula-particle {
  position: fixed;
  left: var(--nebula-x);
  top: var(--nebula-y);
  width: var(--nebula-size);
  height: var(--nebula-size);
  background: var(--nebula-color);
  border-radius: 50%;
  filter: blur(10px);
  animation: nebula-float 4s var(--nebula-delay) ease-in-out infinite;
}

@keyframes nebula-float {
  0%, 100% { 
    opacity: 0.3;
    transform: translate(0, 0) scale(1);
  }
  50% { 
    opacity: 0.6;
    transform: translate(20px, -20px) scale(1.2);
  }
}

/* 螺旋星系 */
.galaxy-spiral {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  animation: galaxy-rotate 10s linear infinite;
}

.spiral-star {
  position: absolute;
  width: var(--spiral-size);
  height: var(--spiral-size);
  background: white;
  border-radius: 50%;
  transform: rotate(var(--spiral-angle)) translateX(var(--spiral-radius));
  animation: spiral-appear 2s var(--spiral-delay) ease-out forwards;
  opacity: 0;
  box-shadow: 0 0 5px white;
}

@keyframes galaxy-rotate {
  0% { transform: translate(-50%, -50%) rotate(0deg); }
  100% { transform: translate(-50%, -50%) rotate(360deg); }
}

@keyframes spiral-appear {
  0% { opacity: 0; }
  50% { opacity: 1; }
  100% { opacity: 0.6; }
}

/* 主文字 */
.galaxy-text-container {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
  z-index: 10001;
}

.galaxy-icon {
  font-size: 5rem;
  animation: galaxy-icon-spin 3s ease-in-out infinite;
  filter: drop-shadow(0 0 30px gold);
}

@keyframes galaxy-icon-spin {
  0%, 100% { transform: rotate(-10deg) scale(1); }
  50% { transform: rotate(10deg) scale(1.2); }
}

.galaxy-text-main {
  font-size: 5rem;
  font-weight: 900;
  letter-spacing: 0.2em;
  background: linear-gradient(
    90deg,
    #9370DB 0%,
    #00BFFF 25%,
    #FFD700 50%,
    #FF69B4 75%,
    #9370DB 100%
  );
  background-size: 200% 100%;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: galaxy-text-pop 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) forwards,
             galaxy-shimmer 3s ease infinite;
  opacity: 0;
  text-shadow: 0 0 60px rgba(147, 112, 219, 0.8);
}

.galaxy-text-sub {
  font-size: 1.8rem;
  color: rgba(255, 255, 255, 0.9);
  letter-spacing: 0.3em;
  text-shadow: 0 0 20px rgba(255, 255, 255, 0.5);
  animation: galaxy-text-pop 0.8s 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
  opacity: 0;
}

.galaxy-sparkles {
  display: flex;
  gap: 15px;
}

.sparkle {
  font-size: 2rem;
  color: gold;
  animation: sparkle-pop 0.5s var(--sparkle-delay) cubic-bezier(0.34, 1.56, 0.64, 1) forwards,
             sparkle-glow 1s calc(var(--sparkle-delay) + 0.5s) ease infinite;
  opacity: 0;
}

@keyframes galaxy-text-pop {
  0% { opacity: 0; transform: scale(0.3); }
  100% { opacity: 1; transform: scale(1); }
}

@keyframes galaxy-shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

@keyframes sparkle-pop {
  0% { opacity: 0; transform: scale(0); }
  100% { opacity: 1; transform: scale(1); }
}

@keyframes sparkle-glow {
  0%, 100% { filter: drop-shadow(0 0 5px gold); }
  50% { filter: drop-shadow(0 0 20px gold); }
}

/* 光柱 */
.light-beam {
  position: fixed;
  top: 0;
  left: 50%;
  width: 200px;
  height: 100vh;
  background: linear-gradient(180deg, 
    rgba(147, 112, 219, 0.4) 0%,
    rgba(147, 112, 219, 0.1) 50%,
    transparent 100%);
  transform: translateX(-50%);
  animation: beam-pulse 2s ease-in-out infinite;
}

.light-beam-2 {
  width: 400px;
  background: linear-gradient(180deg, 
    rgba(255, 215, 0, 0.2) 0%,
    rgba(255, 215, 0, 0.05) 50%,
    transparent 100%);
  animation-delay: 0.5s;
}

@keyframes beam-pulse {
  0%, 100% { opacity: 0.3; }
  50% { opacity: 0.8; }
}
</style>

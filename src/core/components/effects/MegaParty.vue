<template>
  <div class="party-celebration">
    <!-- 气球从底部升起 -->
    <div 
      v-for="n in 40" 
      :key="`balloon-${n}`" 
      class="balloon"
      :style="getBalloonStyle(n)"
    >🎈</div>
    
    <!-- 派对礼花 -->
    <div 
      v-for="n in 6" 
      :key="`popper-${n}`" 
      class="party-popper"
      :style="getPopperPosition(n)"
    >
      <div 
        v-for="ribbon in 25" 
        :key="ribbon" 
        class="ribbon"
        :style="getRibbonStyle(ribbon, n)"
      ></div>
      <div class="popper-emoji">🎊</div>
    </div>
    
    <!-- 彩色纸屑 -->
    <div 
      v-for="n in 80" 
      :key="`confetti-${n}`" 
      class="party-confetti"
      :style="getConfettiStyle(n)"
    ></div>
    
    <!-- 跳动的表情 -->
    <div 
      v-for="(emoji, i) in partyEmojis" 
      :key="`emoji-${i}`" 
      class="bouncing-emoji"
      :style="getEmojiStyle(i)"
    >{{ emoji }}</div>
    
    <!-- 主文字 -->
    <div class="party-text-container">
      <div class="party-crown">👑</div>
      <div class="party-text-main">PERFECT!</div>
      <div class="party-text-sub">全部完成 · 100%</div>
      <div class="party-stars">⭐⭐⭐⭐⭐</div>
    </div>
  </div>
</template>

<script setup lang="ts">
const partyEmojis = ['🎉', '🎊', '🥳', '🎁', '🍾', '🎂', '🏆', '💯'];

// 气球样式
const getBalloonStyle = (index: number) => {
  const colors = ['#FF6B6B', '#4ECDC4', '#FFD93D', '#6BCB77', '#4D96FF', '#FF6B9D'];
  return {
    '--balloon-left': `${5 + (index * 2.3) % 90}%`,
    '--balloon-delay': `${Math.random() * 2}s`,
    '--balloon-duration': `${3 + Math.random() * 2}s`,
    '--balloon-color': colors[index % colors.length],
    '--balloon-swing': `${-30 + Math.random() * 60}px`
  };
};

// 派对礼花位置
const getPopperPosition = (index: number) => {
  const positions = [
    { x: 10, y: 80 }, { x: 90, y: 80 },
    { x: 20, y: 60 }, { x: 80, y: 60 },
    { x: 5, y: 40 }, { x: 95, y: 40 }
  ];
  const pos = positions[index - 1] || { x: 50, y: 50 };
  return {
    '--popper-x': `${pos.x}vw`,
    '--popper-y': `${pos.y}vh`,
    '--popper-delay': `${(index - 1) * 0.4}s`,
    '--popper-direction': index % 2 === 0 ? '1' : '-1'
  };
};

// 彩带样式
const getRibbonStyle = (ribbonIndex: number, popperIndex: number) => {
  const colors = ['#FF6B6B', '#4ECDC4', '#FFD93D', '#6BCB77', '#4D96FF', '#FF6B9D', '#A855F7'];
  const angle = (ribbonIndex / 25) * 180 - 90;
  const angleRad = (angle * Math.PI) / 180;
  const distance = 100 + Math.random() * 150;
  const direction = popperIndex % 2 === 0 ? 1 : -1;
  
  return {
    '--ribbon-color': colors[ribbonIndex % colors.length],
    '--ribbon-end-x': `${Math.cos(angleRad) * distance * direction}px`,
    '--ribbon-end-y': `${Math.sin(angleRad) * distance - 50}px`,
    '--ribbon-delay': `${popperIndex * 0.4}s`
  };
};

// 纸屑样式
const getConfettiStyle = (index: number) => {
  const colors = ['#FF6B6B', '#4ECDC4', '#FFD93D', '#6BCB77', '#4D96FF', '#FF6B9D'];
  const shapes = ['circle', 'square', 'triangle'];
  return {
    '--confetti-color': colors[index % colors.length],
    '--confetti-left': `${Math.random() * 100}%`,
    '--confetti-delay': `${Math.random() * 3}s`,
    '--confetti-duration': `${2 + Math.random() * 2}s`,
    '--confetti-size': `${8 + Math.random() * 12}px`,
    '--confetti-shape': shapes[index % 3]
  };
};

// 表情样式
const getEmojiStyle = (index: number) => {
  return {
    '--emoji-x': `${10 + index * 11}vw`,
    '--emoji-delay': `${index * 0.15}s`
  };
};
</script>

<style scoped>
.party-celebration {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  z-index: 9999;
  overflow: hidden;
  background: linear-gradient(180deg, rgba(255,215,0,0.1) 0%, rgba(255,107,107,0.15) 100%);
}

/* 气球 */
.balloon {
  position: absolute;
  bottom: -80px;
  left: var(--balloon-left);
  font-size: 3rem;
  animation: balloon-rise var(--balloon-duration) var(--balloon-delay) ease-out forwards;
  filter: drop-shadow(0 5px 10px rgba(0,0,0,0.2));
}

@keyframes balloon-rise {
  0% {
    opacity: 1;
    bottom: -80px;
    transform: translateX(0) rotate(0deg);
  }
  100% {
    opacity: 0.8;
    bottom: 110vh;
    transform: translateX(var(--balloon-swing)) rotate(20deg);
  }
}

/* 派对礼花 */
.party-popper {
  position: fixed;
  left: var(--popper-x);
  top: var(--popper-y);
  transform: translate(-50%, -50%);
}

.popper-emoji {
  font-size: 3rem;
  animation: popper-pop 0.5s var(--popper-delay) cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
  opacity: 0;
}

@keyframes popper-pop {
  0% { opacity: 0; transform: scale(0) rotate(-30deg); }
  60% { transform: scale(1.5) rotate(15deg); }
  100% { opacity: 1; transform: scale(1) rotate(0deg); }
}

/* 彩带 */
.ribbon {
  position: absolute;
  width: 6px;
  height: 20px;
  background: var(--ribbon-color);
  border-radius: 3px;
  opacity: 0;
  animation: ribbon-fly 1s var(--ribbon-delay) cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards;
}

@keyframes ribbon-fly {
  0% {
    opacity: 1;
    transform: translate(0, 0) rotate(0deg);
  }
  100% {
    opacity: 0;
    transform: translate(var(--ribbon-end-x), var(--ribbon-end-y)) rotate(720deg);
  }
}

/* 纸屑 */
.party-confetti {
  position: absolute;
  top: -20px;
  left: var(--confetti-left);
  width: var(--confetti-size);
  height: var(--confetti-size);
  background-color: var(--confetti-color);
  animation: confetti-fall var(--confetti-duration) var(--confetti-delay) linear forwards;
}

.party-confetti:nth-child(3n) { border-radius: 50%; }
.party-confetti:nth-child(3n+1) { border-radius: 2px; }
.party-confetti:nth-child(3n+2) {
  clip-path: polygon(50% 0%, 0% 100%, 100% 100%);
}

@keyframes confetti-fall {
  0% { opacity: 1; top: -20px; transform: rotate(0deg); }
  100% { opacity: 0; top: 110vh; transform: rotate(720deg); }
}

/* 跳动表情 */
.bouncing-emoji {
  position: fixed;
  top: 50%;
  left: var(--emoji-x);
  font-size: 2.5rem;
  animation: emoji-bounce 0.8s var(--emoji-delay) cubic-bezier(0.34, 1.56, 0.64, 1) infinite;
}

@keyframes emoji-bounce {
  0%, 100% { transform: translateY(0) scale(1); }
  50% { transform: translateY(-30px) scale(1.2); }
}

/* 主文字 */
.party-text-container {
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

.party-crown {
  font-size: 5rem;
  animation: crown-bounce 1s ease infinite;
}

@keyframes crown-bounce {
  0%, 100% { transform: translateY(0) rotate(-5deg); }
  50% { transform: translateY(-15px) rotate(5deg); }
}

.party-text-main {
  font-size: 6rem;
  font-weight: 900;
  background: linear-gradient(45deg, #FFD700, #FF6B6B, #4ECDC4, #A855F7, #FFD700);
  background-size: 400% 400%;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: party-text-pop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards,
             rainbow-shift 2s ease infinite;
  text-shadow: 0 0 40px rgba(255, 215, 0, 0.5);
  opacity: 0;
}

.party-text-sub {
  font-size: 2rem;
  color: white;
  text-shadow: 0 2px 20px rgba(0,0,0,0.5);
  animation: party-text-pop 0.6s 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
  opacity: 0;
}

.party-stars {
  font-size: 2rem;
  animation: party-text-pop 0.6s 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards,
             stars-pulse 1s 1s ease infinite;
  opacity: 0;
}

@keyframes party-text-pop {
  0% { opacity: 0; transform: scale(0.3) rotate(-10deg); }
  100% { opacity: 1; transform: scale(1) rotate(0deg); }
}

@keyframes rainbow-shift {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}

@keyframes stars-pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.2); }
}
</style>

<template>
  <div class="celebration-text">
    {{ message }}
  </div>
</template>

<script setup lang="ts">
defineProps<{
  message?: string;
}>();
</script>

<style scoped>
.celebration-text {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 4rem;
  font-weight: 900;
  z-index: 10000;
  /* 彩虹渐变色文字 */
  background: linear-gradient(
    135deg,
    #FF6B6B 0%,
    #FF8E53 15%,
    #FFC107 30%,
    #4ECDC4 50%,
    #45B7D1 65%,
    #A855F7 80%,
    #FF6B6B 100%
  );
  background-size: 200% 200%;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  /* 文字阴影增加可读性 */
  filter: drop-shadow(0 4px 20px rgba(0, 0, 0, 0.3));
  /* 弹出动画 */
  animation: text-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards,
             gradient-flow 2s ease infinite;
  pointer-events: none;
}

@keyframes text-pop {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.3) rotate(-10deg);
  }
  60% {
    transform: translate(-50%, -50%) scale(1.2) rotate(5deg);
  }
  100% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1) rotate(0deg);
  }
}

@keyframes gradient-flow {
  0% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0% 50%;
  }
}
</style>

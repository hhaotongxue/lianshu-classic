<template>
  <Teleport to="body">
    <TransitionGroup name="effect-fade">
      <div v-for="effect in activeEffects" :key="effect.id" class="effect-wrapper">
        <!-- 雨落效果 -->
        <ConfettiRain v-if="effect.type === 'rain'" />
        
        <!-- 爆炸效果 -->
        <ConfettiExplosion 
          v-else-if="effect.type === 'explosion'" 
          :position="effect.position"
        />
        
        <!-- 超级庆祝效果 - 烟花主题 -->
        <MegaCelebration v-else-if="effect.type === 'mega'" />
        
        <!-- 超级庆祝效果 - 派对主题 -->
        <MegaParty v-else-if="effect.type === 'megaParty'" />
        
        <!-- 超级庆祝效果 - 星空主题 -->
        <MegaGalaxy v-else-if="effect.type === 'megaGalaxy'" />
        
        <!-- 庆祝文字 (非 mega 类型时显示) -->
        <CelebrationText v-if="!effect.type.startsWith('mega')" :message="effect.message" />
      </div>
    </TransitionGroup>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useEffectStore } from '@/core/stores/effectStore.ts';
import ConfettiRain from './ConfettiRain.vue';
import ConfettiExplosion from './ConfettiExplosion.vue';
import CelebrationText from './CelebrationText.vue';
import MegaCelebration from './MegaCelebration.vue';
import MegaParty from './MegaParty.vue';
import MegaGalaxy from './MegaGalaxy.vue';

const effectStore = useEffectStore();
const activeEffects = computed(() => effectStore.activeEffects);
</script>

<style scoped>
.effect-wrapper {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  z-index: 9999;
}

/* 淡出过渡动画 */
.effect-fade-enter-active {
  transition: opacity 0.3s ease;
}

.effect-fade-leave-active {
  transition: opacity 1s ease;
}

.effect-fade-enter-from {
  opacity: 0;
}

.effect-fade-leave-to {
  opacity: 0;
}
</style>

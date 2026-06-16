<script setup lang="ts">
import { computed, inject, type Ref } from 'vue';
import { useRouter } from 'vue-router';
import { useQuestGuardianStore } from '@/core/stores/questGuardianStore';
import { Leaf, X, Quote } from 'lucide-vue-next';

const router = useRouter();
const store = useQuestGuardianStore();
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme');

const handleClose = () => {
  store.closeModal();
};

const goToTodayWork = () => {
  store.closeModal();
  router.push('/cultivation/today-work');
};

const isDark = computed(() => isDarkTheme?.value ?? false);

// 根据亮/暗模式注入不同的 CSS 变量
const themeVars = computed(() => {
  const t = store.currentTheme;
  const dark = isDark.value;
  return {
    '--g-primary': t.primary,
    '--g-primary-hover': t.primaryHover,
    '--g-overlay': dark ? 'color-mix(in srgb, var(--color-bg-primary) 75%, transparent)' : 'rgba(255, 255, 255, 0.75)',
    '--g-modal-bg': 'transparent',
    '--g-modal-border': 'transparent',
    '--g-modal-shadow': 'none',
    '--g-quote-bg': 'transparent',
    '--g-quote-border': 'transparent',
    '--g-quote-text': dark ? t.darkQuoteText : t.quoteText,
    '--g-quote-icon-bg': 'transparent',
    '--g-icon-shadow': t.iconShadow,
    '--g-btn-shadow': t.btnShadow,
    '--g-btn-shadow-hover': t.btnShadowHover,
    '--g-bg-glow': t.bgGlow,
    '--g-title-color': dark ? '#f1f5f9' : '#1f2937',
    '--g-subtitle-color': dark ? '#94a3b8' : '#6b7280',
    '--g-close-color': dark ? 'rgba(148, 163, 184, 0.6)' : 'rgba(107, 114, 128, 0.6)',
    '--g-close-hover-bg': dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
    '--g-close-hover-color': dark ? '#e2e8f0' : '#4b5563',
  } as Record<string, string>;
});
</script>

<template>
  <Teleport to="body">
    <Transition name="guardian-fade">
      <div v-if="store.showModal" class="guardian-overlay" :style="themeVars">
        <!-- 清新光效背景 -->
        <div class="guardian-bg-effect"></div>
        
        <div class="guardian-modal">
          <div class="modal-header">
            <div class="icon-wrapper">
              <Leaf :size="42" class="float-animation" />
            </div>
            <h2 class="title">主线守护</h2>
            <p class="subtitle">放下一切事儿然后做主线，进入深度模式求你了🙏🙏🙏</p>
          </div>

          <div class="quote-card">
            <Quote class="quote-icon" :size="24" />
            <div class="quote-content">
              {{ store.currentQuote || '静下心来，继续前行。' }}
            </div>
          </div>

          <div class="action-buttons">
            <button class="btn primary-btn" @click="goToTodayWork">
              <span>🌱 前往完成主线</span>
            </button>
          </div>
          
          <!-- 右上角小关闭按钮 -->
          <button class="close-btn" @click="handleClose" title="关闭">
            <X :size="20" />
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.guardian-fade-enter-active,
.guardian-fade-leave-active {
  transition: opacity 0.4s ease, backdrop-filter 0.4s ease;
}

.guardian-fade-enter-from,
.guardian-fade-leave-to {
  opacity: 0;
  backdrop-filter: blur(0px);
}

.guardian-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: var(--g-overlay);
  backdrop-filter: blur(12px);
  z-index: 999999; 
  display: flex;
  align-items: center;
  justify-content: center;

}

.guardian-bg-effect {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 80vmax;
  height: 80vmax;
  background: radial-gradient(circle, var(--g-bg-glow) 0%, rgba(0, 0, 0, 0) 70%);
  z-index: 0;
  pointer-events: none;
  animation: float-bg 6s infinite alternate ease-in-out;
}

@keyframes float-bg {
  0% { transform: translate(-50%, -50%) scale(0.9); opacity: 0.6; }
  100% { transform: translate(-50%, -50%) scale(1.1); opacity: 1; }
}

.guardian-modal {
  position: relative;
  z-index: 1;
  background: var(--g-modal-bg);
  border: 1px solid var(--g-modal-border);
  border-radius: 24px;
  padding: 48px;
  width: 90%;
  max-width: 540px;
  box-shadow: var(--g-modal-shadow);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.close-btn {
  position: absolute;
  top: 24px;
  right: 24px;
  background: transparent;
  border: none;
  color: var(--g-close-color);
  cursor: pointer;
  transition: all 0.2s;
  padding: 8px;
  border-radius: 50%;
}

.close-btn:hover {
  background: var(--g-close-hover-bg);
  color: var(--g-close-hover-color);
  transform: rotate(90deg);
}

.icon-wrapper {
  color: var(--g-primary);
  margin-bottom: 20px;
  filter: drop-shadow(0 4px 6px var(--g-icon-shadow));
}

.float-animation {
  animation: floating 3s ease-in-out infinite;
}

@keyframes floating {
  0% { transform: translateY(0px); }
  50% { transform: translateY(-8px); }
  100% { transform: translateY(0px); }
}

.title {
  font-size: 26px;
  font-weight: 700;
  color: var(--g-title-color);
  margin: 0 0 8px 0;
  letter-spacing: 0.5px;
}

.subtitle {
  font-size: 15px;
  color: var(--g-subtitle-color);
  margin: 0 0 32px 0;
}

/* 寄语卡片 */
.quote-card {
  width: 100%;
  background: var(--g-quote-bg);
  border-radius: 16px;
  padding: 32px 24px;
  margin-bottom: 40px;
  border: 1px dashed var(--g-quote-border);
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
}

.quote-icon {
  position: absolute;
  top: -12px;
  left: 24px;
  color: var(--g-primary);
  background: var(--g-quote-icon-bg);
  padding: 0 8px;
  transform: rotate(180deg);
  opacity: 0.6;
}

.quote-content {
  font-size: 18px;
  font-weight: 500;
  color: var(--g-quote-text);
  line-height: 1.6;
  letter-spacing: 0.5px;
  margin-top: 8px;
}

/* 按钮组 */
.action-buttons {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.btn {
  width: 100%;
  padding: 14px 24px;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.primary-btn {
  background: var(--g-primary);
  color: white;
  border: none;
  box-shadow: 0 4px 12px var(--g-btn-shadow);
}

.primary-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px var(--g-btn-shadow-hover);
  background: var(--g-primary-hover);
}

.primary-btn:active {
  transform: translateY(1px);
}

@media (max-width: 640px) {
  .guardian-modal {
    padding: 32px 24px;
  }
  
  .title {
    font-size: 22px;
  }
  
  .quote-content {
    font-size: 16px;
  }
}
</style>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, inject, Ref } from 'vue';
import { invoke } from '@tauri-apps/api/core';
import {
  Play,
  Pause,
  RotateCcw,
  Coffee,
  Brain,
  Flame,
  ChevronDown,
  Volume2,
  VolumeX,
  Settings,
  Check,
  Timer,
  Zap,
} from 'lucide-vue-next';

// 注入主题状态
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));

// ===== 番茄钟模式定义 =====
interface PomodoroMode {
  id: string;
  label: string;
  duration: number; // 秒
  color: string;
  icon: any;
}

const modes: PomodoroMode[] = [
  { id: 'work', label: '专注', duration: 25 * 60, color: '#ff6b4a', icon: Flame },
  { id: 'shortBreak', label: '短休', duration: 5 * 60, color: '#00C896', icon: Coffee },
  { id: 'longBreak', label: '长休', duration: 15 * 60, color: '#0ea5e9', icon: Brain },
];

// ===== 状态 =====
const currentModeIndex = ref(0);
const currentMode = computed(() => modes[currentModeIndex.value]);
const timeLeft = ref(modes[0].duration); // 剩余秒数
const isRunning = ref(false);
const completedPomodoros = ref(0);
const totalFocusMinutes = ref(0);
const isSoundEnabled = ref(true);
const showSettings = ref(false);
const customDurations = ref({
  work: 25,
  shortBreak: 5,
  longBreak: 15,
});

// 今日统计（从 localStorage 恢复）
const todayStats = ref({
  date: '',
  pomodoros: 0,
  focusMinutes: 0,
});

let timerInterval: ReturnType<typeof setInterval> | null = null;

// ===== 计算属性 =====
const minutes = computed(() => Math.floor(timeLeft.value / 60));
const seconds = computed(() => timeLeft.value % 60);
const displayTime = computed(() =>
  `${String(minutes.value).padStart(2, '0')}:${String(seconds.value).padStart(2, '0')}`
);

// 圆形进度条
const progress = computed(() => {
  const totalDuration = currentMode.value.duration;
  return 1 - timeLeft.value / totalDuration;
});

const circumference = 2 * Math.PI * 140; // SVG 圆的周长
const strokeDashoffset = computed(() => circumference * (1 - progress.value));

// 今日日期字符串
const todayDateStr = computed(() => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
});

// ===== 方法 =====

// 更新托盘标题
const updateTrayTitle = async (title: string) => {
  try {
    await invoke('set_tray_title', { title });
  } catch (e) {
    console.warn('[Pomodoro] 设置托盘标题失败:', e);
  }
};

// 开始/暂停
const toggleTimer = () => {
  if (isRunning.value) {
    pauseTimer();
  } else {
    startTimer();
  }
};

const startTimer = () => {
  isRunning.value = true;
  timerInterval = setInterval(() => {
    if (timeLeft.value > 0) {
      timeLeft.value--;
      // 每秒更新菜单栏
      updateTrayTitle(displayTime.value);
    } else {
      completeSession();
    }
  }, 1000);
  // 立即更新一次
  updateTrayTitle(displayTime.value);
};

const pauseTimer = () => {
  isRunning.value = false;
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  updateTrayTitle(`⏸ ${displayTime.value}`);
};

const resetTimer = () => {
  pauseTimer();
  timeLeft.value = currentMode.value.duration;
  updateTrayTitle('');
};

// 完成一个计时周期
const completeSession = () => {
  pauseTimer();

  if (currentMode.value.id === 'work') {
    completedPomodoros.value++;
    totalFocusMinutes.value += customDurations.value.work;
    // 更新今日统计
    todayStats.value.pomodoros++;
    todayStats.value.focusMinutes += customDurations.value.work;
    saveTodayStats();
  }

  // 播放提示音
  if (isSoundEnabled.value) {
    playNotification();
  }

  // 自动切换到下一个模式
  if (currentMode.value.id === 'work') {
    // 每4个番茄后长休
    if (completedPomodoros.value % 4 === 0) {
      switchMode(2); // 长休
    } else {
      switchMode(1); // 短休
    }
  } else {
    switchMode(0); // 回到工作模式
  }

  updateTrayTitle(`✅ ${currentMode.value.label}`);
  setTimeout(() => {
    updateTrayTitle(displayTime.value);
  }, 3000);
};

// 切换模式
const switchMode = (index: number) => {
  if (isRunning.value) {
    pauseTimer();
  }
  currentModeIndex.value = index;
  timeLeft.value = modes[index].duration;
  updateTrayTitle('');
};

// 播放通知音
const playNotification = () => {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    // 悦耳的提示音：三个递进的音调
    const frequencies = [523.25, 659.25, 783.99]; // C5, E5, G5
    frequencies.forEach((freq, i) => {
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.frequency.value = freq;
      oscillator.type = 'sine';
      gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime + i * 0.2);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + i * 0.2 + 0.4);
      oscillator.start(audioCtx.currentTime + i * 0.2);
      oscillator.stop(audioCtx.currentTime + i * 0.2 + 0.4);
    });
  } catch (e) {
    console.warn('[Pomodoro] 播放提示音失败:', e);
  }
};

// 今日统计持久化
const loadTodayStats = () => {
  try {
    const saved = localStorage.getItem('pomodoro-today-stats');
    if (saved) {
      const data = JSON.parse(saved);
      if (data.date === todayDateStr.value) {
        todayStats.value = data;
        completedPomodoros.value = data.pomodoros;
        totalFocusMinutes.value = data.focusMinutes;
      } else {
        // 新的一天，重置
        todayStats.value = { date: todayDateStr.value, pomodoros: 0, focusMinutes: 0 };
      }
    } else {
      todayStats.value = { date: todayDateStr.value, pomodoros: 0, focusMinutes: 0 };
    }
  } catch {
    todayStats.value = { date: todayDateStr.value, pomodoros: 0, focusMinutes: 0 };
  }
};

const saveTodayStats = () => {
  todayStats.value.date = todayDateStr.value;
  localStorage.setItem('pomodoro-today-stats', JSON.stringify(todayStats.value));
};

// 设置自定义时间
const applySettings = () => {
  modes[0].duration = customDurations.value.work * 60;
  modes[1].duration = customDurations.value.shortBreak * 60;
  modes[2].duration = customDurations.value.longBreak * 60;
  // 如果当前没有在计时，更新显示
  if (!isRunning.value) {
    timeLeft.value = currentMode.value.duration;
  }
  showSettings.value = false;
  localStorage.setItem('pomodoro-settings', JSON.stringify(customDurations.value));
};

const loadSettings = () => {
  try {
    const saved = localStorage.getItem('pomodoro-settings');
    if (saved) {
      const data = JSON.parse(saved);
      customDurations.value = { ...customDurations.value, ...data };
      modes[0].duration = customDurations.value.work * 60;
      modes[1].duration = customDurations.value.shortBreak * 60;
      modes[2].duration = customDurations.value.longBreak * 60;
      timeLeft.value = currentMode.value.duration;
    }
  } catch { /* ignore */ }
};

// ===== 生命周期 =====
onMounted(() => {
  loadSettings();
  loadTodayStats();
});

onUnmounted(() => {
  if (timerInterval) {
    clearInterval(timerInterval);
  }
  // 离开页面时清除托盘标题
  updateTrayTitle('');
});

// 监听模式变化
watch(currentModeIndex, () => {
  if (!isRunning.value) {
    timeLeft.value = currentMode.value.duration;
  }
});
</script>

<template>
  <div class="pomodoro-page" :class="{ 'dark': isDarkTheme }">
    <!-- 页面头部 -->
    <div class="page-header">
      <h1 class="page-title">
        <Timer class="title-icon" :size="22" />
        番茄钟
      </h1>
      <div class="header-actions">
        <button
          class="icon-btn"
          @click="isSoundEnabled = !isSoundEnabled"
          :title="isSoundEnabled ? '关闭提示音' : '开启提示音'"
        >
          <Volume2 v-if="isSoundEnabled" :size="18" />
          <VolumeX v-else :size="18" />
        </button>
        <button class="icon-btn" @click="showSettings = !showSettings" title="设置">
          <Settings :size="18" />
        </button>
      </div>
    </div>

    <!-- 主体内容 -->
    <div class="pomodoro-main">
      <!-- 模式切换 -->
      <div class="mode-tabs">
        <button
          v-for="(mode, index) in modes"
          :key="mode.id"
          class="mode-tab"
          :class="{ active: currentModeIndex === index }"
          :style="{ '--mode-color': mode.color }"
          @click="switchMode(index)"
        >
          <component :is="mode.icon" :size="16" />
          <span>{{ mode.label }}</span>
        </button>
      </div>

      <!-- 圆形计时器 -->
      <div class="timer-container">
        <!-- 背景光效 -->
        <div
          class="timer-glow"
          :style="{ background: `radial-gradient(circle, ${currentMode.color}20 0%, transparent 70%)` }"
        ></div>

        <svg class="timer-ring" viewBox="0 0 320 320">
          <!-- 背景环 -->
          <circle
            cx="160"
            cy="160"
            r="140"
            fill="none"
            :stroke="isDarkTheme ? '#2a2a2a' : '#f0f0f0'"
            stroke-width="6"
          />
          <!-- 进度环 -->
          <circle
            class="progress-ring"
            cx="160"
            cy="160"
            r="140"
            fill="none"
            :stroke="currentMode.color"
            stroke-width="6"
            stroke-linecap="round"
            :stroke-dasharray="circumference"
            :stroke-dashoffset="strokeDashoffset"
            transform="rotate(-90 160 160)"
          />
        </svg>

        <!-- 中心内容 -->
        <div class="timer-center">
          <div class="timer-mode-label" :style="{ color: currentMode.color }">
            <component :is="currentMode.icon" :size="20" />
            <span>{{ currentMode.label }}</span>
          </div>
          <div class="timer-display">{{ displayTime }}</div>
          <div class="timer-session" v-if="currentMode.id === 'work'">
            第 {{ completedPomodoros + 1 }} 个番茄
          </div>
          <div class="timer-session" v-else>
            {{ currentMode.id === 'longBreak' ? '好好休息一下' : '短暂放松' }}
          </div>
        </div>
      </div>

      <!-- 控制按钮 -->
      <div class="controls">
        <button class="control-btn secondary" @click="resetTimer" title="重置">
          <RotateCcw :size="20" />
        </button>
        <button
          class="control-btn primary"
          :style="{ '--btn-color': currentMode.color }"
          @click="toggleTimer"
        >
          <Pause v-if="isRunning" :size="28" />
          <Play v-else :size="28" style="margin-left: 3px;" />
        </button>
        <button
          class="control-btn secondary"
          @click="switchMode((currentModeIndex + 1) % modes.length)"
          title="跳到下一阶段"
        >
          <ChevronDown :size="20" style="transform: rotate(-90deg);" />
        </button>
      </div>

      <!-- 今日统计 -->
      <div class="today-stats">
        <div class="stat-card">
          <div class="stat-icon" style="background: rgba(255, 107, 74, 0.1);">
            <Flame :size="18" style="color: #ff6b4a;" />
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ todayStats.pomodoros }}</span>
            <span class="stat-label">完成番茄</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background: rgba(14, 165, 233, 0.1);">
            <Zap :size="18" style="color: #0ea5e9;" />
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ todayStats.focusMinutes }}</span>
            <span class="stat-label">专注分钟</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background: rgba(0, 200, 150, 0.1);">
            <Coffee :size="18" style="color: #00C896;" />
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ Math.floor(todayStats.focusMinutes / 25) * 5 }}</span>
            <span class="stat-label">休息分钟</span>
          </div>
        </div>
      </div>

      <!-- 番茄计数小圆点 -->
      <div class="pomodoro-dots" v-if="completedPomodoros > 0">
        <div
          v-for="i in completedPomodoros"
          :key="i"
          class="pomodoro-dot"
          :class="{ 'fourth': i % 4 === 0 }"
          :style="{ animationDelay: `${i * 0.05}s` }"
        >
          <Check :size="10" />
        </div>
      </div>
    </div>

    <!-- 设置面板 -->
    <Transition name="settings">
      <div v-if="showSettings" class="settings-overlay" @click.self="showSettings = false">
        <div class="settings-panel">
          <h3 class="settings-title">计时设置</h3>
          <div class="settings-group">
            <label class="setting-item">
              <span class="setting-label">
                <Flame :size="16" style="color: #ff6b4a;" />
                专注时间
              </span>
              <div class="setting-input-wrap">
                <input
                  type="number"
                  v-model.number="customDurations.work"
                  min="1"
                  max="120"
                  class="setting-input"
                />
                <span class="setting-unit">分钟</span>
              </div>
            </label>
            <label class="setting-item">
              <span class="setting-label">
                <Coffee :size="16" style="color: #00C896;" />
                短休时间
              </span>
              <div class="setting-input-wrap">
                <input
                  type="number"
                  v-model.number="customDurations.shortBreak"
                  min="1"
                  max="30"
                  class="setting-input"
                />
                <span class="setting-unit">分钟</span>
              </div>
            </label>
            <label class="setting-item">
              <span class="setting-label">
                <Brain :size="16" style="color: #0ea5e9;" />
                长休时间
              </span>
              <div class="setting-input-wrap">
                <input
                  type="number"
                  v-model.number="customDurations.longBreak"
                  min="1"
                  max="60"
                  class="setting-input"
                />
                <span class="setting-unit">分钟</span>
              </div>
            </label>
          </div>
          <button class="settings-apply-btn" @click="applySettings">
            <Check :size="16" />
            应用设置
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.pomodoro-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-page);
  overflow: hidden;
}

/* ===== 头部 ===== */
.page-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 40px 0 40px;
  max-width: 800px;
  width: 100%;
  margin: 0 auto;
}

.page-title {
  font-size: 22px;
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.title-icon {
  color: var(--color-primary);
}

.header-actions {
  display: flex;
  gap: 4px;
}

.icon-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: transparent;
  color: var(--color-text-tertiary);
  border-radius: var(--radius-sm);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.icon-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

/* ===== 主体 ===== */
.pomodoro-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 28px;
  padding: 0 40px 40px;
  max-width: 800px;
  width: 100%;
  margin: 0 auto;
  overflow-y: auto;
}

/* ===== 模式切换 ===== */
.mode-tabs {
  display: flex;
  gap: 6px;
  background: var(--color-bg-tertiary, #f5f5f5);
  padding: 4px;
  border-radius: var(--radius-full);
}

.mode-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 20px;
  border: none;
  background: transparent;
  color: var(--color-text-tertiary);
  font-size: 14px;
  font-weight: 500;
  border-radius: var(--radius-full);
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.mode-tab:hover {
  color: var(--color-text-secondary);
}

.mode-tab.active {
  background: var(--color-bg-card);
  color: var(--mode-color);
  box-shadow: var(--shadow-sm);
}

/* ===== 圆形计时器 ===== */
.timer-container {
  position: relative;
  width: 300px;
  height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.timer-glow {
  position: absolute;
  inset: -40px;
  border-radius: 50%;
  opacity: 0.6;
  transition: background 0.5s;
  pointer-events: none;
}

.timer-ring {
  position: absolute;
  width: 100%;
  height: 100%;
}

.progress-ring {
  transition: stroke-dashoffset 0.5s cubic-bezier(0.4, 0, 0.2, 1), stroke 0.3s;
  filter: drop-shadow(0 0 6px currentColor);
}

.timer-center {
  text-align: center;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.timer-mode-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
  transition: color 0.3s;
}

.timer-display {
  font-size: 64px;
  font-weight: 200;
  color: var(--color-text-primary);
  font-variant-numeric: tabular-nums;
  letter-spacing: 2px;
  line-height: 1.1;
  font-family: 'SF Mono', 'JetBrains Mono', Menlo, monospace;
}

.timer-session {
  font-size: 13px;
  color: var(--color-text-tertiary);
  margin-top: 2px;
}

/* ===== 控制按钮 ===== */
.controls {
  display: flex;
  align-items: center;
  gap: 16px;
}

.control-btn {
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.control-btn.primary {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--btn-color, var(--color-primary));
  color: white;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.control-btn.primary:hover {
  transform: scale(1.08);
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.2);
}

.control-btn.primary:active {
  transform: scale(0.95);
}

.control-btn.secondary {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: var(--color-bg-tertiary, #f5f5f5);
  color: var(--color-text-tertiary);
}

.control-btn.secondary:hover {
  background: var(--color-bg-active);
  color: var(--color-text-primary);
  transform: scale(1.05);
}

/* ===== 今日统计 ===== */
.today-stats {
  display: flex;
  gap: 16px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 20px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  min-width: 130px;
}

.stat-icon {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 20px;
  font-weight: 700;
  color: var(--color-text-primary);
  line-height: 1.2;
}

.stat-label {
  font-size: 12px;
  color: var(--color-text-tertiary);
}

/* ===== 番茄计数小圆点 ===== */
.pomodoro-dots {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: center;
  max-width: 320px;
}

.pomodoro-dot {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #ff6b4a;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: dot-appear 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

.pomodoro-dot.fourth {
  background: linear-gradient(135deg, #ff6b4a, #ff8c6e);
  box-shadow: 0 2px 8px rgba(255, 107, 74, 0.4);
}

@keyframes dot-appear {
  from {
    transform: scale(0);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}

/* ===== 设置面板 ===== */
.settings-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: var(--z-modal);
}

.settings-panel {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: 28px;
  width: 380px;
  box-shadow: var(--shadow-xl);
}

.settings-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0 0 20px 0;
}

.settings-group {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 24px;
}

.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
}

.setting-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
}

.setting-input-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
}

.setting-input {
  width: 60px;
  height: 36px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-bg-tertiary);
  color: var(--color-text-primary);
  font-size: 15px;
  font-weight: 600;
  text-align: center;
  outline: none;
  transition: border-color 0.2s;
}

.setting-input:focus {
  border-color: var(--color-primary);
}

.setting-unit {
  font-size: 13px;
  color: var(--color-text-tertiary);
}

.settings-apply-btn {
  width: 100%;
  height: 40px;
  border: none;
  background: var(--color-primary);
  color: white;
  font-size: 14px;
  font-weight: 600;
  border-radius: var(--radius-sm);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all 0.2s;
}

.settings-apply-btn:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

/* 设置面板过渡动画 */
.settings-enter-active,
.settings-leave-active {
  transition: opacity 0.25s;
}

.settings-enter-active .settings-panel,
.settings-leave-active .settings-panel {
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.25s;
}

.settings-enter-from,
.settings-leave-to {
  opacity: 0;
}

.settings-enter-from .settings-panel,
.settings-leave-to .settings-panel {
  transform: scale(0.95) translateY(10px);
  opacity: 0;
}

/* ===== 响应式 ===== */
@media (max-width: 640px) {
  .page-header {
    padding: 16px 20px 0;
  }

  .pomodoro-main {
    padding: 0 20px 20px;
    gap: 20px;
  }

  .timer-container {
    width: 250px;
    height: 250px;
  }

  .timer-display {
    font-size: 48px;
  }

  .today-stats {
    flex-direction: column;
    width: 100%;
  }

  .stat-card {
    min-width: 0;
  }

  .mode-tab {
    padding: 6px 14px;
    font-size: 13px;
  }
}
</style>

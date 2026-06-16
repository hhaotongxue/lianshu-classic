<template>
  <div class="shortcut-settings-panel">
    <div class="panel-header">
      <h3 class="panel-title">快捷键设置</h3>
    </div>

    <div class="settings-content">
      <!-- 闪念快捷唤起 -->
      <div class="setting-item">
        <div class="setting-info">
          <div class="setting-label">
            <Zap :size="16" class="label-icon" />
            <span>闪念快捷唤起</span>
          </div>
          <p class="setting-description">
            在任意位置按下此快捷键，快速唤起闪念输入框
          </p>
        </div>
        
        <div class="shortcut-display">
          <kbd v-for="key in shortcutKeys" :key="key" class="key">{{ key }}</kbd>
        </div>
      </div>

      <!-- 使用说明 -->
      <div class="usage-tips">
        <div class="tip-header">
          <Info :size="14" />
          <span>使用说明</span>
        </div>
        <ul class="tip-list">
          <li>按下 <kbd>{{ isMac ? '⌘' : 'Ctrl' }}+Shift+L</kbd> 唤起闪念输入框</li>
          <li>输入内容后按 <kbd>Enter</kbd> 快速保存</li>
          <li>按 <kbd>Esc</kbd> 或点击窗口外部关闭</li>
          <li>拖拽窗口顶部可调整位置，位置会自动记忆</li>
        </ul>
      </div>

      <!-- 快捷键冲突提示 -->
      <div class="conflict-notice">
        <AlertTriangle :size="14" />
        <span>如果快捷键与其他应用冲突，可在系统设置中修改该应用的快捷键</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { Zap, Info, AlertTriangle } from 'lucide-vue-next';

// 检测是否为 macOS
const isMac = computed(() => {
  return navigator.platform.toUpperCase().indexOf('MAC') >= 0;
});

// 当前快捷键
const currentShortcut = computed(() => {
  return isMac.value ? 'Cmd+Shift+L' : 'Ctrl+Shift+L';
});

// 快捷键分解
const shortcutKeys = computed(() => {
  if (isMac.value) {
    return ['⌘', 'Shift', 'L'];
  }
  return ['Ctrl', 'Shift', 'L'];
});
</script>

<style scoped>
.shortcut-settings-panel {
  padding: 0;
}

.panel-header {
  padding: 20px 24px;
  border-bottom: 1px solid var(--color-border);
}

.panel-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.settings-content {
  padding: 24px;
}

.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  background: var(--color-bg-secondary);
  border-radius: 12px;
  margin-bottom: 20px;
}

.setting-info {
  flex: 1;
}

.setting-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 500;
  color: var(--color-text-primary);
  margin-bottom: 4px;
}

.label-icon {
  color: #3B82F6;
}

.setting-description {
  margin: 0;
  font-size: 13px;
  color: var(--color-text-secondary);
}

.shortcut-display {
  display: flex;
  align-items: center;
  gap: 4px;
}

.shortcut-display .key {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  padding: 0 8px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-primary);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.usage-tips {
  background: rgba(59, 130, 246, 0.05);
  border: 1px solid rgba(59, 130, 246, 0.1);
  border-radius: 12px;
  padding: 16px 20px;
  margin-bottom: 16px;
}

.tip-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #3B82F6;
  margin-bottom: 12px;
}

.tip-list {
  margin: 0;
  padding-left: 20px;
  font-size: 13px;
  color: var(--color-text-secondary);
  line-height: 1.8;
}

.tip-list kbd {
  display: inline-flex;
  align-items: center;
  padding: 1px 5px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 4px;
  font-size: 11px;
  font-family: inherit;
  color: var(--color-text-primary);
}

.conflict-notice {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: rgba(245, 158, 11, 0.08);
  border: 1px solid rgba(245, 158, 11, 0.15);
  border-radius: 8px;
  font-size: 13px;
  color: #B45309;
}

/* Dark mode */
:root[data-theme='dark'] .conflict-notice {
  color: #FCD34D;
}
</style>

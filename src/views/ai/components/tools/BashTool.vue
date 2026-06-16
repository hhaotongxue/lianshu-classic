<template>
  <div class="bash-tool">
    <div class="tool-header" @click="toggleExpanded">
      <div class="tool-header-left">
        <svg class="tool-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="4 17 10 11 4 5"></polyline>
          <line x1="12" y1="19" x2="20" y2="19"></line>
        </svg>
        <span class="tool-name">bash</span>
        <span v-if="tool.isLoading" class="tool-status loading">
          <svg class="animate-spin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
          </svg>
          执行中
        </span>
        <span v-else-if="tool.isError" class="tool-status error">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
          </svg>
          失败
        </span>
        <span v-else class="tool-status success">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          完成
        </span>
      </div>
      <svg
        class="chevron"
        :class="{ expanded: isExpanded }"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <polyline points="9 18 15 12 9 6"></polyline>
      </svg>
    </div>

    <div v-if="isExpanded" class="tool-body">
      <!-- 命令 -->
      <div class="terminal">
        <div class="terminal-line">
          <span class="terminal-prompt">$</span>
          <span class="terminal-command">{{ command }}</span>
        </div>

        <!-- 输出 -->
        <div v-if="tool.result" class="terminal-output">
          <pre>{{ tool.result }}</pre>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';

interface ToolCall {
  name: string;
  args: any;
  result?: string;
  isLoading?: boolean;
  isError?: boolean;
}

const props = defineProps<{
  tool: ToolCall;
}>();

const userToggled = ref(false);
const isExpanded = ref(props.tool.isLoading !== false);

watch(() => props.tool.isLoading, (loading) => {
  if (!loading && !userToggled.value) {
    isExpanded.value = false;
  }
});

const command = computed(() => {
  return props.tool.args?.command || '';
});

const toggleExpanded = () => {
  userToggled.value = true;
  isExpanded.value = !isExpanded.value;
};
</script>

<style scoped>
.bash-tool {
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  background: var(--color-bg-primary);
  margin: 8px 0;
}

.tool-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  cursor: pointer;
  user-select: none;
  transition: background-color 0.2s;
}

.tool-header:hover {
  background-color: var(--color-bg-secondary);
}

.tool-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.tool-icon {
  color: var(--color-text-secondary);
  flex-shrink: 0;
}

.tool-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-primary);
}

.tool-status {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 10px;
}

.tool-status.loading {
  background: rgba(59, 130, 246, 0.1);
  color: #3b82f6;
}

.tool-status.success {
  background: rgba(34, 197, 94, 0.1);
  color: #22c55e;
}

.tool-status.error {
  background: rgba(239, 68, 68, 0.1);
  color: #ef4444;
}

.chevron {
  color: var(--color-text-tertiary);
  transition: transform 0.3s ease;
  flex-shrink: 0;
}

.chevron.expanded {
  transform: rotate(90deg);
}

.tool-body {
  padding: 0 12px 12px 12px;
}

.terminal {
  background: #1e1e1e;
  border-radius: 6px;
  padding: 12px;
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  font-size: 13px;
  line-height: 1.5;
}

.terminal-line {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.terminal-prompt {
  color: #4ade80;
  font-weight: bold;
}

.terminal-command {
  color: #e5e7eb;
}

.terminal-output {
  margin-top: 8px;
}

.terminal-output pre {
  margin: 0;
  color: #d1d5db;
  white-space: pre-wrap;
  word-break: break-all;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.animate-spin {
  animation: spin 1s linear infinite;
}
</style>

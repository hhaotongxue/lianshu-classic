<template>
  <div class="generic-tool">
    <div class="tool-header" @click="toggleExpanded">
      <div class="tool-header-left">
        <svg class="tool-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
        </svg>
        <span class="tool-name">{{ tool.name }}</span>
        <span v-if="tool.isLoading" class="tool-status loading">
          <svg class="animate-spin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
          </svg>
          执行中
        </span>
        <span v-else-if="tool.isError" class="tool-status error">失败</span>
        <span v-else class="tool-status success">完成</span>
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
      <!-- 参数 -->
      <div v-if="hasArgs" class="tool-section">
        <div class="section-title">参数</div>
        <pre class="section-content">{{ formattedArgs }}</pre>
      </div>

      <!-- 结果 -->
      <div v-if="tool.result" class="tool-section">
        <div class="section-title">结果</div>
        <pre class="section-content">{{ tool.result }}</pre>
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

// 用户手动切换过就不再自动控制
const userToggled = ref(false);
// 默认：正在加载的展开，已完成的收起
const isExpanded = ref(props.tool.isLoading !== false);

// 工具完成后自动收起
watch(() => props.tool.isLoading, (loading) => {
  if (!loading && !userToggled.value) {
    isExpanded.value = false;
  }
});

const hasArgs = computed(() => {
  return props.tool.args && Object.keys(props.tool.args).length > 0;
});

const formattedArgs = computed(() => {
  try {
    return JSON.stringify(props.tool.args, null, 2);
  } catch {
    return String(props.tool.args);
  }
});

const toggleExpanded = () => {
  userToggled.value = true;
  isExpanded.value = !isExpanded.value;
};
</script>

<style scoped>
.generic-tool {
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

.tool-section {
  margin-bottom: 12px;
}

.tool-section:last-child {
  margin-bottom: 0;
}

.section-title {
  font-size: 12px;
  font-weight: 500;
  color: var(--color-text-secondary);
  margin-bottom: 6px;
}

.section-content {
  margin: 0;
  padding: 12px;
  background: var(--color-bg-secondary);
  border-radius: 6px;
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-text-primary);
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 400px;
  overflow-y: auto;
}

.section-content::-webkit-scrollbar {
  width: 6px;
}

.section-content::-webkit-scrollbar-track {
  background: var(--color-bg-tertiary);
}

.section-content::-webkit-scrollbar-thumb {
  background: var(--color-border);
  border-radius: 3px;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.animate-spin {
  animation: spin 1s linear infinite;
}
</style>

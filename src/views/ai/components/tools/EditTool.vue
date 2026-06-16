<template>
  <div class="edit-tool">
    <div class="tool-header" @click="toggleExpanded">
      <div class="tool-header-left">
        <svg class="tool-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
        </svg>
        <span class="tool-name">edit</span>
        <span class="file-path">{{ filePath }}</span>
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
      <!-- Diff 显示 -->
      <div class="diff-container">
        <div v-for="(line, index) in diffLines" :key="index" class="diff-line" :class="line.type">
          <span class="line-number">{{ line.lineNumber }}</span>
          <span class="line-prefix">{{ line.prefix }}</span>
          <span class="line-content">{{ line.content }}</span>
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

const filePath = computed(() => {
  return props.tool.args?.file_path || '';
});

const diffLines = computed(() => {
  const oldString = props.tool.args?.old_string || '';
  const newString = props.tool.args?.new_string || '';

  const lines: Array<{ type: string; lineNumber: string; prefix: string; content: string }> = [];

  // 简单的 diff 显示（实际项目中可以使用 diff 库）
  const oldLines = oldString.split('\n');
  const newLines = newString.split('\n');

  // 显示删除的行
  oldLines.forEach((line, i) => {
    lines.push({
      type: 'removed',
      lineNumber: String(i + 1),
      prefix: '-',
      content: line
    });
  });

  // 显示添加的行
  newLines.forEach((line, i) => {
    lines.push({
      type: 'added',
      lineNumber: String(i + 1),
      prefix: '+',
      content: line
    });
  });

  return lines;
});

const toggleExpanded = () => {
  userToggled.value = true;
  isExpanded.value = !isExpanded.value;
};
</script>

<style scoped>
.edit-tool {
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
  flex: 1;
  min-width: 0;
}

.tool-icon {
  color: var(--color-text-secondary);
  flex-shrink: 0;
}

.tool-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-primary);
  flex-shrink: 0;
}

.file-path {
  font-size: 12px;
  color: var(--color-text-secondary);
  font-family: 'SFMono-Regular', Consolas, monospace;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tool-status {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 10px;
  flex-shrink: 0;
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

.diff-container {
  background: #1e1e1e;
  border-radius: 6px;
  padding: 8px 0;
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  font-size: 13px;
  line-height: 1.5;
  overflow-x: auto;
}

.diff-line {
  display: flex;
  padding: 2px 12px;
}

.diff-line.removed {
  background: rgba(239, 68, 68, 0.15);
}

.diff-line.added {
  background: rgba(34, 197, 94, 0.15);
}

.line-number {
  color: #6b7280;
  min-width: 40px;
  text-align: right;
  margin-right: 12px;
  user-select: none;
}

.line-prefix {
  color: #9ca3af;
  margin-right: 8px;
  user-select: none;
}

.diff-line.removed .line-prefix {
  color: #ef4444;
}

.diff-line.added .line-prefix {
  color: #22c55e;
}

.line-content {
  color: #e5e7eb;
  white-space: pre;
}

.diff-line.removed .line-content {
  color: #fca5a5;
}

.diff-line.added .line-content {
  color: #86efac;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.animate-spin {
  animation: spin 1s linear infinite;
}
</style>

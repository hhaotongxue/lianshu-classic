<template>
  <div class="write-tool">
    <div class="tool-header" @click="toggleExpanded">
      <div class="tool-header-left">
        <svg class="tool-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
          <polyline points="14 2 14 8 20 8"></polyline>
          <line x1="16" y1="13" x2="8" y2="13"></line>
          <line x1="16" y1="17" x2="8" y2="17"></line>
          <polyline points="10 9 9 9 8 9"></polyline>
        </svg>
        <span class="tool-name">write</span>
        <span class="file-path">{{ filePath }}</span>
        <span v-if="tool.isLoading" class="tool-status loading">
          <svg class="animate-spin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
          </svg>
          写入中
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
      <!-- 文件内容预览 -->
      <div class="file-preview">
        <div class="preview-header">
          <span class="preview-label">文件内容</span>
          <span class="preview-size">{{ contentSize }}</span>
        </div>
        <pre class="preview-content">{{ content }}</pre>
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

const content = computed(() => {
  return props.tool.args?.content || '';
});

const contentSize = computed(() => {
  const bytes = new Blob([content.value]).size;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
});

const toggleExpanded = () => {
  userToggled.value = true;
  isExpanded.value = !isExpanded.value;
};
</script>

<style scoped>
.write-tool {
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

.file-preview {
  background: #1e1e1e;
  border-radius: 6px;
  overflow: hidden;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #2d2d2d;
  border-bottom: 1px solid #3d3d3d;
}

.preview-label {
  font-size: 12px;
  color: #9ca3af;
}

.preview-size {
  font-size: 11px;
  color: #6b7280;
}

.preview-content {
  margin: 0;
  padding: 12px;
  color: #e5e7eb;
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  font-size: 13px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 400px;
  overflow-y: auto;
}

.preview-content::-webkit-scrollbar {
  width: 6px;
}

.preview-content::-webkit-scrollbar-track {
  background: #2d2d2d;
}

.preview-content::-webkit-scrollbar-thumb {
  background: #4b5563;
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

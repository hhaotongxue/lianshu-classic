<template>
  <div class="tool-approval-panel">
    <div class="approval-header">
      <span class="approval-label">需要审批</span>
      <span class="tool-name">{{ toolCall.name }}</span>
    </div>

    <div class="tool-args" v-if="argsExpanded">
      <pre class="args-content">{{ formattedArgs }}</pre>
    </div>

    <div class="approval-actions">
      <button
        class="btn btn-text"
        @click="argsExpanded = !argsExpanded"
      >
        {{ argsExpanded ? '收起参数' : '查看参数' }}
      </button>
      <button
        class="btn btn-approve"
        @click="handleApprove"
        :disabled="isProcessing"
      >
        批准
      </button>
      <button
        class="btn btn-approve-all"
        @click="handleApproveAll"
        :disabled="isProcessing"
        title="批准此工具的所有后续调用"
      >
        全部批准
      </button>
      <button
        class="btn btn-reject"
        @click="handleReject"
        :disabled="isProcessing"
      >
        拒绝
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';

interface ToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
}

interface Props {
  toolCall: ToolCall;
  allowedDecisions?: string[];
}

const props = withDefaults(defineProps<Props>(), {
  allowedDecisions: () => ['approve', 'reject']
});

const emit = defineEmits<{
  approve: [];
  approveAll: [];
  reject: [];
}>();

const argsExpanded = ref(false);
const isProcessing = ref(false);

const formattedArgs = computed(() => {
  return JSON.stringify(props.toolCall.args, null, 2);
});

const handleApprove = () => {
  isProcessing.value = true;
  emit('approve');
};

const handleApproveAll = () => {
  isProcessing.value = true;
  emit('approveAll');
};

const handleReject = () => {
  isProcessing.value = true;
  emit('reject');
};
</script>

<style scoped>
.tool-approval-panel {
  background: #f8f9fa;
  border: 1px solid #e0e0e0;
  border-left: 3px solid #ff9800;
  border-radius: 4px;
  padding: 12px 16px;
  margin: 8px 0;
}

.approval-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.approval-label {
  font-size: 12px;
  color: #ff9800;
  font-weight: 500;
}

.tool-name {
  font-size: 13px;
  color: #666;
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
}

.tool-args {
  margin-bottom: 12px;
}

.args-content {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  padding: 8px;
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
  font-size: 11px;
  line-height: 1.4;
  color: #333;
  overflow-x: auto;
  max-height: 200px;
  overflow-y: auto;
  margin: 0;
}

.approval-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.btn {
  padding: 6px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
  background: white;
  color: #666;
}

.btn:hover:not(:disabled) {
  background: #f5f5f5;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-text {
  border: none;
  background: none;
  color: #666;
  padding: 6px 8px;
}

.btn-text:hover:not(:disabled) {
  background: #f0f0f0;
  color: #333;
}

.btn-approve {
  background: #4caf50;
  color: white;
  border-color: #4caf50;
}

.btn-approve:hover:not(:disabled) {
  background: #45a049;
  border-color: #45a049;
}

.btn-approve-all {
  background: #2196f3;
  color: white;
  border-color: #2196f3;
}

.btn-approve-all:hover:not(:disabled) {
  background: #1976d2;
  border-color: #1976d2;
}

.btn-reject {
  background: #f44336;
  color: white;
  border-color: #f44336;
}

.btn-reject:hover:not(:disabled) {
  background: #da190b;
  border-color: #da190b;
}
</style>

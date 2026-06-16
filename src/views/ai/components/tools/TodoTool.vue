<template>
  <div class="todo-tool">
    <div class="tool-header" @click="toggleExpanded">
      <div class="tool-header-left">
        <svg class="tool-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M9 11l3 3L22 4"></path>
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
        </svg>
        <span class="tool-name">执行计划</span>
        <span class="tool-progress">{{ completedCount }}/{{ totalCount }}</span>
        <span v-if="tool.isLoading" class="tool-status loading">
          <svg class="animate-spin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
          </svg>
          更新中
        </span>
        <span v-else class="tool-status success">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          已更新
        </span>
      </div>
      <svg class="chevron" :class="{ expanded: isExpanded }" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="9 18 15 12 9 6"></polyline>
      </svg>
    </div>

    <div v-if="isExpanded" class="tool-body">
      <div v-for="(todo, idx) in todos" :key="idx" class="todo-row" :class="todo.status">
        <span class="todo-check">
          <svg v-if="todo.status === 'completed'" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
          <svg v-else-if="todo.status === 'in_progress'" class="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg>
          <span v-else class="empty-circle"></span>
        </span>
        <span class="todo-content">{{ todo.content }}</span>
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

const props = defineProps<{ tool: ToolCall }>();

const userToggled = ref(false);
const isExpanded = ref(true);

watch(() => props.tool.isLoading, (loading, prev) => {
  if (prev && !loading && !userToggled.value) {
    isExpanded.value = false;
  }
});

const todos = computed(() => props.tool.args?.todos || []);
const totalCount = computed(() => todos.value.length);
const completedCount = computed(() => todos.value.filter((t: any) => t.status === 'completed').length);

const toggleExpanded = () => {
  userToggled.value = true;
  isExpanded.value = !isExpanded.value;
};
</script>

<style scoped>
.todo-tool { border: 1px solid var(--color-border); border-radius: 8px; overflow: hidden; background: var(--color-bg-primary); margin: 8px 0; }
.tool-header { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; cursor: pointer; user-select: none; transition: background-color 0.2s; }
.tool-header:hover { background-color: var(--color-bg-secondary); }
.tool-header-left { display: flex; align-items: center; gap: 8px; }
.tool-icon { color: var(--color-text-secondary); flex-shrink: 0; }
.tool-name { font-size: 13px; font-weight: 500; color: var(--color-text-primary); }
.tool-progress { font-size: 11px; color: var(--color-text-tertiary); font-variant-numeric: tabular-nums; }
.tool-status { display: flex; align-items: center; gap: 4px; font-size: 11px; padding: 2px 8px; border-radius: 10px; }
.tool-status.loading { background: rgba(59,130,246,0.1); color: #3b82f6; }
.tool-status.success { background: rgba(34,197,94,0.1); color: #22c55e; }
.chevron { color: var(--color-text-tertiary); transition: transform 0.3s ease; flex-shrink: 0; }
.chevron.expanded { transform: rotate(90deg); }
.tool-body { padding: 6px 12px 10px; display: flex; flex-direction: column; gap: 2px; }
.todo-row { display: flex; align-items: center; gap: 10px; padding: 5px 8px; border-radius: 6px; }
.todo-row.in_progress { background: rgba(59,130,246,0.06); }
.todo-check { width: 16px; height: 16px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.empty-circle { width: 14px; height: 14px; border: 1.5px solid var(--color-border); border-radius: 50%; display: block; }
.todo-content { font-size: 13px; color: var(--color-text-secondary); line-height: 1.4; }
.todo-row.completed .todo-content { text-decoration: line-through; color: var(--color-text-tertiary); }
.todo-row.in_progress .todo-content { color: #3b82f6; font-weight: 500; }
@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
.animate-spin { animation: spin 1s linear infinite; }
</style>

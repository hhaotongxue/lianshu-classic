<template>
  <component :is="toolComponent" :tool="tool" />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import BashTool from './BashTool.vue';
import EditTool from './EditTool.vue';
import WriteTool from './WriteTool.vue';
import TodoTool from './TodoTool.vue';
import GenericTool from './GenericTool.vue';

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

// 工具特定组件映射（使用 deepagents 实际的工具名）
const TOOL_COMPONENTS: Record<string, any> = {
  execute: BashTool,
  bash: BashTool,
  edit_file: EditTool,
  edit: EditTool,
  write_file: WriteTool,
  write: WriteTool,
  read_file: WriteTool,
  read: WriteTool,
  write_todos: TodoTool,
};

const toolComponent = computed(() => {
  const component = TOOL_COMPONENTS[props.tool.name];
  return component || GenericTool;
});
</script>

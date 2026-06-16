<template>
  <div class="tree-node">
    <!-- 当前节点 -->
    <div
      class="node-content"
      :style="{ paddingLeft: `${depth * 16 + 8}px` }"
      @click="handleClick"
    >
      <!-- 展开/收起图标 (仅文件夹显示) -->
      <span class="chevron-icon">
        <svg
          v-if="node.isDirectory"
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          :class="{ 'rotated': node.isExpanded }"
        >
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </span>

      <!-- 文件/文件夹图标 -->
      <svg
        v-if="node.isDirectory"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        class="folder-icon"
        :class="{ 'open': node.isExpanded }"
      >
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
      </svg>
      <svg
        v-else
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        class="file-icon"
      >
        <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path>
        <polyline points="13 2 13 9 20 9"></polyline>
      </svg>

      <!-- 文件/文件夹名称 -->
      <span class="node-name">{{ node.name }}</span>
    </div>

    <!-- 子节点 (递归渲染) -->
    <template v-if="node.isDirectory && node.isExpanded && node.children">
      <FileTreeNode
        v-for="child in node.children"
        :key="child.path"
        :node="child"
        :depth="depth + 1"
        @toggle="$emit('toggle', $event)"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import type { TreeNode } from './FileTreePanel.vue';

interface Props {
  node: TreeNode;
  depth: number;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  toggle: [node: TreeNode];
}>();

const handleClick = () => {
  if (props.node.isDirectory) {
    emit('toggle', props.node);
  } else {
    console.log('📄 点击文件:', props.node.name);
    // TODO: 打开文件预览
  }
};
</script>

<style scoped>
.tree-node {
  user-select: none;
}

.node-content {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-right: 8px;
  height: 28px;
  cursor: pointer;
  transition: background 0.15s;
  color: var(--color-text-primary);
  font-size: 13px;
}

.node-content:hover {
  background: var(--color-bg-hover);
}

.chevron-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  color: var(--color-text-tertiary);
}

.chevron-icon svg {
  transition: transform 0.2s ease;
}

.chevron-icon svg.rotated {
  transform: rotate(90deg);
}

.folder-icon,
.file-icon {
  flex-shrink: 0;
  color: var(--color-text-secondary);
}

.folder-icon {
  color: #f59e0b;
}

.folder-icon.open {
  color: #f59e0b;
}

.file-icon {
  color: var(--color-text-tertiary);
}

.node-name {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 400;
}

.node-content:hover .node-name {
  color: var(--color-text-primary);
}
</style>

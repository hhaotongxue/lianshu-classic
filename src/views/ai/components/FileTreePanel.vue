<template>
  <div class="file-tree-panel">
    <div class="panel-header">
      <h3>文件浏览器</h3>
      <button class="icon-btn" @click="refreshFiles" title="刷新">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="23 4 23 10 17 10"></polyline>
          <polyline points="1 20 1 14 7 14"></polyline>
          <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
        </svg>
      </button>
    </div>

    <div class="file-list">
      <div v-if="loading" class="loading-state">
        <div class="spinner"></div>
        <div>加载中...</div>
      </div>

      <div v-else-if="rootFiles.length === 0" class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
        </svg>
        <div>工作区为空</div>
      </div>

      <div v-else class="file-items">
        <FileTreeNode
          v-for="file in rootFiles"
          :key="file.path"
          :node="file"
          :depth="0"
          @toggle="handleToggle"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { readDir } from '@tauri-apps/plugin-fs';
import FileTreeNode from './FileTreeNode.vue';

export interface TreeNode {
  name: string;
  path: string;
  isDirectory: boolean;
  isExpanded?: boolean;
  children?: TreeNode[];
  childrenLoaded?: boolean;
}

interface Props {
  workspacePath: string;
}

const props = defineProps<Props>();

const rootFiles = ref<TreeNode[]>([]);
const loading = ref(false);

// 加载指定目录的文件列表
const loadDirectory = async (dirPath: string): Promise<TreeNode[]> => {
  try {
    const entries = await readDir(dirPath);

    return entries
      .filter(entry => !entry.name.startsWith('.'))  // 过滤隐藏文件
      .map(entry => ({
        name: entry.name,
        path: `${dirPath}/${entry.name}`,
        isDirectory: entry.isDirectory,
        isExpanded: false,
        children: [],
        childrenLoaded: false
      }))
      .sort((a, b) => {
        // 文件夹排在前面
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      });
  } catch (error) {
    console.error('❌ 加载目录失败:', dirPath, error);
    return [];
  }
};

// 加载根目录文件列表
const loadFiles = async () => {
  if (!props.workspacePath) return;

  loading.value = true;
  try {
    rootFiles.value = await loadDirectory(props.workspacePath);
    console.log('✅ 加载文件列表:', rootFiles.value.length, '个文件');
  } catch (error) {
    console.error('❌ 加载文件列表失败:', error);
    rootFiles.value = [];
  } finally {
    loading.value = false;
  }
};

// 刷新文件列表
const refreshFiles = () => {
  loadFiles();
};

// 处理文件夹展开/收起
const handleToggle = async (node: TreeNode) => {
  if (!node.isDirectory) return;

  // 切换展开状态
  node.isExpanded = !node.isExpanded;

  // 如果是展开且子目录未加载，则加载子目录
  if (node.isExpanded && !node.childrenLoaded) {
    try {
      node.children = await loadDirectory(node.path);
      node.childrenLoaded = true;
      console.log('✅ 加载子目录:', node.path, node.children.length, '个文件');
    } catch (error) {
      console.error('❌ 加载子目录失败:', node.path, error);
      node.children = [];
    }
  }
};

// 监听工作区变化
watch(() => props.workspacePath, () => {
  loadFiles();
}, { immediate: true });
</script>

<style scoped>
.file-tree-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--color-bg-primary);
  width: 280px;
  border-left: 1px solid var(--color-border);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.panel-header h3 {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  color: var(--color-text-secondary);
  transition: all 0.2s;
}

.icon-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.file-list {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  min-height: 0;
}

.loading-state,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px 16px;
  color: var(--color-text-tertiary);
  font-size: 13px;
  gap: 12px;
}

.spinner {
  width: 24px;
  height: 24px;
  border: 2px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.file-items {
  padding: 4px 0;
}

/* 滚动条样式 */
.file-list::-webkit-scrollbar {
  width: 6px;
}

.file-list::-webkit-scrollbar-track {
  background: transparent;
}

.file-list::-webkit-scrollbar-thumb {
  background: var(--color-border);
  border-radius: 3px;
}

.file-list::-webkit-scrollbar-thumb:hover {
  background: var(--color-border-hover);
}
</style>

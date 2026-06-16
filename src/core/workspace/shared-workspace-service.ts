/**
 * 共享工作区服务
 * AI 功能和终端功能共用同一个工作区选择
 */

import { ref, computed } from 'vue';
import { appDataDir } from '@tauri-apps/api/path';
import { join } from '@tauri-apps/api/path';

/**
 * 当前选中的工作区路径
 */
const currentWorkspacePath = ref<string>('');

/**
 * 知识空间路径（默认工作区）
 */
const knowledgeSpacePath = ref<string>('');

/**
 * 是否已初始化
 */
let initialized = false;

/**
 * 初始化工作区服务
 * 加载知识空间路径和上次选中的工作区
 */
export async function initSharedWorkspace(): Promise<void> {
  if (initialized) return;

  try {
    // 1. 加载知识空间路径（默认工作区）
    const base = await appDataDir();
    const isDev = import.meta.env.DEV;
    const workspaceName = isDev ? 'dev-workspace' : 'workspace';
    knowledgeSpacePath.value = await join(base, workspaceName);

    // 2. 尝试从 localStorage 恢复上次选中的工作区
    const stored = localStorage.getItem('shared_workspace_path');
    if (stored) {
      currentWorkspacePath.value = stored;
    } else {
      // 默认使用知识空间
      currentWorkspacePath.value = knowledgeSpacePath.value;
    }

    initialized = true;
    console.log('✅ 共享工作区已初始化:', currentWorkspacePath.value);
  } catch (error) {
    console.error('初始化共享工作区失败:', error);
    // 失败时使用空字符串
    currentWorkspacePath.value = '';
  }
}

/**
 * 切换工作区
 */
export function switchWorkspace(path: string): void {
  currentWorkspacePath.value = path;
  // 保存到 localStorage
  localStorage.setItem('shared_workspace_path', path);
  console.log('✅ 切换工作区:', path);
}

/**
 * 获取当前工作区路径
 */
export function getCurrentWorkspace(): string {
  return currentWorkspacePath.value;
}

/**
 * 获取知识空间路径
 */
export function getKnowledgeSpacePath(): string {
  return knowledgeSpacePath.value;
}

/**
 * 导出响应式引用（用于 Vue 组件）
 */
export function useSharedWorkspace() {
  return {
    currentWorkspacePath: computed(() => currentWorkspacePath.value),
    knowledgeSpacePath: computed(() => knowledgeSpacePath.value),
    switchWorkspace,
    initSharedWorkspace,
  };
}

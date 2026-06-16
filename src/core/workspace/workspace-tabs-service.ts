/**
 * 工作区 Tab 管理服务
 * 管理多个打开的工作区标签页
 */

import { ref, computed } from 'vue';
import { getWorkspaceName } from './workspace-service';

/**
 * 工作区 Tab 接口
 */
export interface WorkspaceTab {
  id: string;
  name: string;
  path: string;
  createdAt: number;
}

/**
 * 打开的工作区 Tab 列表
 */
const openTabs = ref<WorkspaceTab[]>([]);

/**
 * 当前激活的 Tab ID
 */
const activeTabId = ref<string>('');

/**
 * 最大 Tab 数量
 */
const MAX_TABS = 10;

/**
 * 从 localStorage 加载 Tab 列表
 * 并确保知识空间始终在列表中
 */
export async function loadTabsFromStorage(): Promise<void> {
  try {
    const stored = localStorage.getItem('workspace_tabs');
    if (stored) {
      const tabs = JSON.parse(stored);
      openTabs.value = tabs;
    }

    const activeId = localStorage.getItem('active_workspace_tab');
    if (activeId) {
      activeTabId.value = activeId;
    }

    // 确保知识空间在列表中
    await ensureKnowledgeSpaceTab();
  } catch (error) {
    console.error('加载工作区 Tab 失败:', error);
  }
}

/**
 * 确保知识空间在工作区列表中
 */
async function ensureKnowledgeSpaceTab(): Promise<void> {
  try {
    // 获取知识空间路径
    const { appDataDir } = await import('@tauri-apps/api/path');
    const { join } = await import('@tauri-apps/api/path');
    const base = await appDataDir();
    const isDev = import.meta.env.DEV;
    const workspaceName = isDev ? 'dev-workspace' : 'workspace';
    const knowledgeSpacePath = await join(base, workspaceName);

    // 检查是否已存在
    const existing = openTabs.value.find(tab => tab.path === knowledgeSpacePath);
    if (existing) {
      return;
    }

    // 添加知识空间到列表开头
    const knowledgeSpaceTab: WorkspaceTab = {
      id: 'knowledge_space',
      name: '知识空间',
      path: knowledgeSpacePath,
      createdAt: 0, // 使用 0 确保排在最前面
    };

    openTabs.value.unshift(knowledgeSpaceTab);
    saveTabsToStorage();
  } catch (error) {
    console.error('添加知识空间失败:', error);
  }
}

/**
 * 保存 Tab 列表到 localStorage
 */
function saveTabsToStorage(): void {
  try {
    localStorage.setItem('workspace_tabs', JSON.stringify(openTabs.value));
    localStorage.setItem('active_workspace_tab', activeTabId.value);
  } catch (error) {
    console.error('保存工作区 Tab 失败:', error);
  }
}

/**
 * 添加新的工作区 Tab
 */
export function addWorkspaceTab(path: string): WorkspaceTab | null {
  // 检查是否已存在
  const existing = openTabs.value.find(tab => tab.path === path);
  if (existing) {
    // 如果已存在，切换到该 Tab
    activeTabId.value = existing.id;
    saveTabsToStorage();
    return existing;
  }

  // 检查数量限制
  if (openTabs.value.length >= MAX_TABS) {
    console.warn(`最多只能打开 ${MAX_TABS} 个工作区`);
    return null;
  }

  // 创建新 Tab
  const tab: WorkspaceTab = {
    id: `tab_${Date.now()}`,
    name: getWorkspaceName(path),
    path,
    createdAt: Date.now()
  };

  openTabs.value.push(tab);
  activeTabId.value = tab.id;
  saveTabsToStorage();

  console.log('✅ 添加工作区 Tab:', tab.name);
  return tab;
}

/**
 * 关闭工作区 Tab
 */
export function closeWorkspaceTab(tabId: string): void {
  const index = openTabs.value.findIndex(tab => tab.id === tabId);
  if (index === -1) return;

  const closedTab = openTabs.value[index];
  openTabs.value.splice(index, 1);

  // 如果关闭的是当前激活的 Tab，切换到相邻的 Tab
  if (activeTabId.value === tabId) {
    if (openTabs.value.length > 0) {
      // 优先切换到右边的 Tab，如果没有则切换到左边
      const newIndex = Math.min(index, openTabs.value.length - 1);
      activeTabId.value = openTabs.value[newIndex].id;
    } else {
      activeTabId.value = '';
    }
  }

  saveTabsToStorage();
  console.log('✅ 关闭工作区 Tab:', closedTab.name);
}

/**
 * 切换到指定的 Tab
 */
export function switchToTab(tabId: string): void {
  const tab = openTabs.value.find(t => t.id === tabId);
  if (!tab) {
    console.warn('Tab 不存在:', tabId);
    return;
  }

  activeTabId.value = tabId;
  saveTabsToStorage();
  console.log('✅ 切换到工作区 Tab:', tab.name);
}

/**
 * 获取当前激活的 Tab
 */
export function getActiveTab(): WorkspaceTab | null {
  return openTabs.value.find(tab => tab.id === activeTabId.value) || null;
}

/**
 * 获取所有打开的 Tab
 */
export function getOpenTabs(): WorkspaceTab[] {
  return openTabs.value;
}

/**
 * 获取当前激活的 Tab ID
 */
export function getActiveTabId(): string {
  return activeTabId.value;
}

/**
 * 清空所有 Tab
 */
export function clearAllTabs(): void {
  openTabs.value = [];
  activeTabId.value = '';
  saveTabsToStorage();
}

/**
 * 响应式的打开 Tab 列表
 */
export function useWorkspaceTabs() {
  return {
    openTabs: computed(() => openTabs.value),
    activeTabId: computed(() => activeTabId.value),
    activeTab: computed(() => getActiveTab()),
    addTab: addWorkspaceTab,
    closeTab: closeWorkspaceTab,
    switchTab: switchToTab,
    loadTabs: loadTabsFromStorage,
    clearTabs: clearAllTabs
  };
}

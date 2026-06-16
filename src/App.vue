<template>
  <!-- Capture页面：纯净渲染，不包含任何App容器 -->
  <RouterView v-if="isCapturePage" />

  <!-- 正常页面：完整App结构 -->
  <div v-else class="app-root" :class="{ 'with-right-panel': activeRightPanel !== null && !isPopoutWindow && activePanelPosition === 'right', 'with-bottom-panel': activeRightPanel !== null && !isPopoutWindow && activePanelPosition === 'bottom', 'dark-theme': isDarkTheme }" :style="appRootStyle">
    <!-- 主容器 - 包含滚动内容 -->
    <div class="main-container">
      <!-- 主要内容 - 仪表盘 -->
      <RouterView />
    </div>

    <!-- 以下 shell 元素在弹出窗口模式下全部隐藏 -->
    <template v-if="!isPopoutWindow">
      <!-- 右侧工具栏 -->
      <RightToolbar
        :active-panel="activeRightPanel"
        @toggle-panel="handleToggleRightPanel"
        @open-settings="openSettings"
        @open-shuling="openWorkspace"
        @button-positions-change="handleButtonPositionsChange"
      />

      <!-- 统一的右侧侧边栏容器 - 只用于 AI 和终端 -->
      <RightSidebarPanel
        :is-open="activeRightPanel === 'ai' || activeRightPanel === 'terminal'"
        :panel-type="activeRightPanel || 'ai'"
        :panel-position="activePanelPosition"
        @close="closeRightPanel"
        @position-change="handlePanelPositionChange"
        @resize="handlePanelResize"
      >
        <!-- AI 面板内容 -->
        <AiPanel
          v-if="activeRightPanel === 'ai'"
          :is-open="true"
          :display-mode="'sidebar'"
          :shared-workspace-path="currentWorkspacePath"
          @update:isOpen="handleAiPanelClose"
        />

        <!-- 终端面板内容 - 首次打开后保持实例 -->
        <TerminalPanel
          v-if="terminalEverOpened"
          v-show="activeRightPanel === 'terminal'"
          :isDark="isDarkTheme"
        />
      </RightSidebarPanel>

      <!-- 自动更新模态框 -->
      <UpdateModal
        :visible="showUpdateModal"
        :version="updateInfo.version"
        :notes="updateInfo.notes"
        :is-downloading="isUpdating"
        :progress="updateDownloadProgress"
        :total="updateDownloadTotal"
        :is-dark-mode="isDarkTheme"
        @close="showUpdateModal = false"
        @update="performUpdate"
      />
      
      <!-- 全局特效容器 -->
      <EffectContainer />

      <!-- 全局搜索弹窗 -->
      <GlobalSearchModal
        :visible="isSearchModalVisible"
        :initial-keyword="searchInitialKeyword"
        @close="isSearchModalVisible = false"
      />

      <!-- 全局设置弹窗 - 独立的模态框 -->
      <GlobalSettingsModal
        :visible="showGlobalSettings"
        @close="showGlobalSettings = false"
      />

      <!-- 工作空间弹窗 -->
      <WorkspaceModal
        :visible="showWorkspaceModal"
        @close="showWorkspaceModal = false"
      />
    </template>

    <!-- 主线守护全屏弹窗 - 所有窗口都渲染（包括弹出窗口） -->
    <QuestGuardianModal />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, provide, computed } from 'vue';
import { useRouter } from 'vue-router';
import AiPanel from '@/views/ai/components/AiPanel.vue';
import UpdateModal from '@/core/components/common/UpdateModal.vue';
import GlobalSearchModal from '@/core/components/common/GlobalSearchModal.vue';
import GlobalSettingsModal from '@/core/components/common/GlobalSettingsModal.vue';
import WorkspaceModal from '@/core/components/common/WorkspaceModal.vue';
import QuestGuardianModal from '@/core/components/common/QuestGuardianModal.vue';
import TerminalPanel from '@/core/components/terminal/TerminalPanel.vue';
import RightToolbar from '@/core/components/toolbar/RightToolbar.vue';
import RightSidebarPanel from '@/core/components/toolbar/RightSidebarPanel.vue';
import { EffectContainer } from '@/core/components/effects';
import { effectService } from '@/core/services/effectService';
import { useQuestGuardianStore } from '@/core/stores/questGuardianStore';
import type { User } from '@/core/types/user';
import useUserStore from '@/core/stores/user';
import { check } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';
import type { Update } from '@tauri-apps/plugin-updater';
import { invoke } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { open as shellOpen } from '@tauri-apps/plugin-shell';
import { useSharedWorkspace } from '@/core/workspace/shared-workspace-service';

const router = useRouter();
const userStore = useUserStore();

// 共享工作区服务
const { currentWorkspacePath, initSharedWorkspace } = useSharedWorkspace();

const isDarkTheme = ref(false);
const themeMode = ref<'light' | 'dark' | 'system'>('system'); // 主题模式：浅色、深色、跟随系统
const currentUser = ref<User | null>(null);

// 右侧面板状态管理
const activeRightPanel = ref<string | null>(null);

// 终端是否曾经打开过（用于保持终端实例）
const terminalEverOpened = ref(false);

// 面板位置状态（根据按钮在工具栏的位置决定）
const buttonPositions = ref<Record<string, 'right' | 'bottom'>>(
  (() => {
    try {
      const saved = localStorage.getItem('toolbar-button-positions');
      if (saved) return JSON.parse(saved);
    } catch {}
    return { ai: 'right', terminal: 'bottom' };
  })()
);

// 面板尺寸（与 RightSidebarPanel 拖拽同步）
const panelWidth = ref(parseInt(localStorage.getItem('sidebar-panel-width') || '') || 450);
const panelHeight = ref(parseInt(localStorage.getItem('sidebar-panel-height') || '') || 350);

// 当前激活面板的位置
const activePanelPosition = computed(() => {
  if (!activeRightPanel.value) return 'right';
  return buttonPositions.value[activeRightPanel.value] || 'right';
});

// 动态计算 app-root 的 padding
const appRootStyle = computed(() => {
  const isPanelOpen = activeRightPanel.value !== null && !isPopoutWindow.value;
  if (!isPanelOpen) return {};
  if (activePanelPosition.value === 'right') {
    return { paddingRight: `calc(48px + ${panelWidth.value}px)` };
  } else {
    return { paddingBottom: `${panelHeight.value}px` };
  }
});

// 全局设置弹窗状态
const showGlobalSettings = ref(false);

// 工作空间弹窗状态
const showWorkspaceModal = ref(false);

// Tauri 主题监听器的清理函数
let themeUnlisten: (() => void) | null = null;

// 全局搜索弹窗状态
const isSearchModalVisible = ref(false);
const searchInitialKeyword = ref('');

// 计算属性：检查是否在托盘弹窗页面（独立窗口，不需要App结构）
const isCapturePage = computed(() => {
  return router.currentRoute.value.path === '/tray-popup';
});

// 计算属性：检查是否为弹出窗口模式
const isPopoutWindow = computed(() => {
  return router.currentRoute.value.query.popout === 'true';
});

// 计算属性：检查是否在 AI 主页面
const isAiMainPage = computed(() => {
  return router.currentRoute.value.path === '/ai-main';
});

// 切换右侧面板
const handleToggleRightPanel = (panel: string) => {
  if (activeRightPanel.value === panel) {
    // 如果点击的是当前激活的面板，则关闭
    activeRightPanel.value = null;
  } else {
    // 否则切换到新面板
    activeRightPanel.value = panel;
    // 标记终端已打开过
    if (panel === 'terminal') {
      terminalEverOpened.value = true;
    }
  }
};

// 打开设置弹窗
const openSettings = () => {
  showGlobalSettings.value = true;
};

// 打开工作空间弹窗
const openWorkspace = () => {
  showWorkspaceModal.value = true;
};

// 关闭右侧面板
const closeRightPanel = () => {
  activeRightPanel.value = null;
};

// 面板位置变化处理（拖拽结束时同步尺寸）
const handlePanelPositionChange = (_position: 'right' | 'bottom') => {
  panelWidth.value = parseInt(localStorage.getItem('sidebar-panel-width') || '') || 450;
  panelHeight.value = parseInt(localStorage.getItem('sidebar-panel-height') || '') || 350;
};

// 按钮位置变化（从工具栏右键菜单移动按钮）
const handleButtonPositionsChange = (positions: Record<string, 'right' | 'bottom'>) => {
  buttonPositions.value = positions;
};

// 面板拖拽调整大小（实时同步）
const handlePanelResize = (dimension: { width: number; height: number }) => {
  panelWidth.value = dimension.width;
  panelHeight.value = dimension.height;
};

// AI 面板关闭处理
const handleAiPanelClose = (isOpen: boolean) => {
  if (!isOpen) {
    closeRightPanel();
  }
};

// 打开AI面板（兼容旧代码）
const openAiPanel = () => {
  activeRightPanel.value = 'ai';
};

// 获取系统主题偏好（使用 Tauri 后端函数）
const getSystemTheme = async () => {
  try {
    // 调用 Rust 后端函数获取真实的系统主题
    const theme = await invoke<string>('get_system_theme');
    return theme === 'dark';
  } catch (error) {
    console.error('[Theme] 获取系统主题失败，使用降级方案:', error);
    // 降级到 matchMedia
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
};

// 更新实际主题状态（根据模式）
const updateThemeState = async () => {
  if (themeMode.value === 'system') {
    isDarkTheme.value = await getSystemTheme();
  } else {
    isDarkTheme.value = themeMode.value === 'dark';
  }
};

// 设置主题模式
const setThemeMode = (mode: 'light' | 'dark' | 'system') => {
  themeMode.value = mode;
  updateThemeState();
  localStorage.setItem('themeMode', mode);
};

// 切换主题（循环切换：浅色 -> 深色 -> 跟随系统）
const toggleTheme = () => {
  if (themeMode.value === 'light') {
    setThemeMode('dark');
  } else if (themeMode.value === 'dark') {
    setThemeMode('system');
  } else {
    setThemeMode('light');
  }
};

// 应用主题到body元素
const applyTheme = () => {
  if (isDarkTheme.value) {
    document.body.classList.add('dark-theme');
    document.documentElement.classList.add('dark-theme');
  } else {
    document.body.classList.remove('dark-theme');
    document.documentElement.classList.remove('dark-theme');
  }
};

// 更新窗口主题（标题栏）
const updateWindowTheme = async () => {
  try {
    // 根据主题模式设置窗口主题
    let themeToSet: string;
    if (themeMode.value === 'system') {
      themeToSet = 'system'; // 让窗口跟随系统
    } else {
      themeToSet = isDarkTheme.value ? 'dark' : 'light';
    }

    await invoke('set_window_theme', {
      theme: themeToSet
    });
  } catch (error) {
    console.error('Failed to update window theme:', error);
  }
};

// 已禁用: 不再需要处理显示模式更新
// const handleDisplayModeUpdate = (mode: 'sidebar' | 'modal') => {
//   aiPanelMode.value = mode;
//   localStorage.setItem('ai-panel-display-mode', mode);
// };

// 提供上下文和更新方法给所有子组件
provide('currentUser', currentUser);
provide('isDarkTheme', isDarkTheme); // 提供主题变量给子组件
provide('themeMode', themeMode); // 提供主题模式给子组件
provide('toggleTheme', toggleTheme); // 提供主题切换函数给子组件
provide('setThemeMode', setThemeMode); // 提供设置主题模式函数给子组件
provide('isPopoutWindow', isPopoutWindow); // 提供弹出窗口状态给子组件
provide('sharedWorkspace', { currentWorkspacePath, initSharedWorkspace }); // 提供共享工作区
provide('openAiPanel', openAiPanel); // 提供打开 AI 面板函数
provide('activeRightPanel', activeRightPanel); // 提供右侧面板状态

// 初始化用户状态
onMounted(async () => {
  // 🔥 初始化共享工作区
  await initSharedWorkspace();

  // 🔥 初始化数据库 已移动到 main.ts

  // 检查本地存储中是否有保存的主题模式
  const savedThemeMode = localStorage.getItem('themeMode') as 'light' | 'dark' | 'system' | null;
  if (savedThemeMode && ['light', 'dark', 'system'].includes(savedThemeMode)) {
    themeMode.value = savedThemeMode;
  } else {
    // 兼容旧版本：如果有旧的 theme 设置，迁移到新的 themeMode
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark' || savedTheme === 'light') {
      themeMode.value = savedTheme;
      localStorage.setItem('themeMode', savedTheme);
      localStorage.removeItem('theme'); // 清理旧设置
    } else {
      // 默认跟随系统
      themeMode.value = 'system';
      localStorage.setItem('themeMode', 'system');
    }
  }

  // 更新主题状态
  await updateThemeState();

  // 🔥 使用 Tauri API 监听系统主题变化
  try {
    const appWindow = getCurrentWindow();
    themeUnlisten = await appWindow.onThemeChanged(({ payload: theme }) => {
      // 如果当前是跟随系统模式，更新主题
      if (themeMode.value === 'system') {
        isDarkTheme.value = theme === 'dark';
      }
    });
  } catch (error) {
    console.error('[Theme] 启动主题监听器失败:', error);
    // 降级到 matchMedia 监听
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = (e: MediaQueryListEvent) => {
      if (themeMode.value === 'system') {
        isDarkTheme.value = e.matches;
      }
    };
    mediaQuery.addEventListener('change', handleSystemThemeChange);
  }

  // 已禁用：不再从 localStorage 恢复 AI 面板模式（始终使用侧边栏）
  // const savedAiMode = localStorage.getItem('ai-panel-display-mode');
  // if (savedAiMode === 'sidebar' || savedAiMode === 'modal') {
  //   aiPanelMode.value = savedAiMode;
  // }

  // 应用主题到body元素
  applyTheme();

  // 更新窗口主题（标题栏）- 添加延迟确保窗口完全初始化
  setTimeout(() => {
    updateWindowTheme();
  }, 100);

  // 初始化特效服务
  effectService.init();

  // 初始化主线守护
  const questGuardianStore = useQuestGuardianStore();
  questGuardianStore.init();

  // 隐藏启动加载遮罩（等待路由内容渲染完成）
  setTimeout(() => {
    const loadingElement = document.getElementById('app-loading');
    if (loadingElement) {
      loadingElement.classList.add('hidden');
      // 动画结束后移除元素
      setTimeout(() => {
        loadingElement.remove();
      }, 500);
    }
  }, 500); // 给路由一点时间渲染

  // 监听打开 AI 面板事件（从主页面切换回弹窗）
  window.addEventListener('open-ai-panel', (() => {
    activeRightPanel.value = 'ai';
  }) as EventListener);

  // 检查更新
  checkForUpdates();

  // 添加全局快捷键监听
  window.addEventListener('keydown', handleGlobalKeydown);

  // 🔗 全局拦截 target="_blank" 链接，使用系统浏览器打开
  // 使用 capture 阶段，确保即使组件内部 stopPropagation 也能捕获到
  document.addEventListener('click', handleExternalLinkClick, true);
});

// 全局快捷键处理
const handleGlobalKeydown = (e: KeyboardEvent) => {
  // Command+F (Mac) 或 Ctrl+F (Windows/Linux)
  if ((e.metaKey || e.ctrlKey) && e.key === 'f') {
    e.preventDefault();

    // 获取当前选中的文本
    const selection = window.getSelection();
    const selectedText = selection?.toString().trim() || '';

    // 将选中的文本设置为初始关键词
    searchInitialKeyword.value = selectedText;

    // 打开搜索弹窗
    isSearchModalVisible.value = true;
  }
};

// 组件卸载时清理事件监听
onUnmounted(() => {
  window.removeEventListener('keydown', handleGlobalKeydown);
  document.removeEventListener('click', handleExternalLinkClick, true);

  // 清理 Tauri 主题监听器
  if (themeUnlisten) {
    themeUnlisten();
  }
});

// 全局拦截外部链接，使用系统浏览器打开
const handleExternalLinkClick = (e: MouseEvent) => {
  const anchor = (e.target as HTMLElement).closest('a[target="_blank"]') as HTMLAnchorElement | null;
  if (anchor) {
    const href = anchor.getAttribute('href');
    if (href && (href.startsWith('http://') || href.startsWith('https://'))) {
      e.preventDefault();
      shellOpen(href).catch(err => console.error('[Shell] 打开链接失败:', err));
    }
  }
};

// --------------- 自动更新逻辑 Start ---------------
const showUpdateModal = ref(false);
const isUpdating = ref(false);
const updateDownloadProgress = ref(0);
const updateDownloadTotal = ref(0);
const updateInfo = ref({
  version: '',
  notes: '',
  date: ''
});
let pendingUpdate: Update | null = null;

const checkForUpdates = async () => {
  try {
    const update = await check();
    if (update) {
      console.log(`[Updater] 发现新版本: ${update.version}`);
      pendingUpdate = update;
      updateInfo.value = {
        version: update.version,
        notes: update.body || '暂无更新日志',
        date: update.date || ''
      };
      showUpdateModal.value = true;
    }
  } catch (error) {
    console.error(`[Updater] 检查更新失败:`, error);
  }
};

const performUpdate = async () => {
  if (!pendingUpdate) return;
  
  isUpdating.value = true;
  updateDownloadProgress.value = 0;
  updateDownloadTotal.value = 0;

  try {
    await pendingUpdate.downloadAndInstall((event) => {
      switch (event.event) {
        case 'Started':
          updateDownloadTotal.value = event.data.contentLength || 0;
          console.log(`[Updater] 开始下载, 总大小: ${updateDownloadTotal.value}`);
          break;
        case 'Progress':
          updateDownloadProgress.value += event.data.chunkLength;
          console.log(`[Updater] 下载进度: ${updateDownloadProgress.value}/${updateDownloadTotal.value}`);
          break;
        case 'Finished':
          console.log(`[Updater] 下载完成`);
          break;
      }
    });

    // 下载完成后重启
    await relaunch();
  } catch (error) {
    console.error(`[Updater] 更新失败:`, error);
    isUpdating.value = false;
    alert('更新失败，请稍后重试');
  }
};
// --------------- 自动更新逻辑 End ---------------

// 监听主题变化
watch(isDarkTheme, () => {
  // 应用主题
  applyTheme();
  // 更新窗口主题（标题栏）
  updateWindowTheme();
});
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

:root {
  /* ===== 应用特定变量 App-specific Variables ===== */
  /* 这些变量用于旧代码兼容，将逐步迁移到variables.css中的新变量名 */

  /* 兼容旧变量名 - 映射到新的设计系统变量 */
  --bg-color: var(--color-bg-primary);
  --text-color: var(--color-text-primary);
  --card-bg: var(--color-bg-primary);
  --border-color: var(--color-border);
  --primary-color: var(--color-primary);
  --secondary-bg: var(--color-bg-tertiary);
  --muted-text: var(--color-text-secondary);

  /* AI面板特定变量 - 动态宽度 */
  --ai-panel-width: clamp(400px, 30vw, 500px);
  --ai-trigger-size: 50px;
}

.dark-theme {
  /* 深色主题下的兼容变量 */
  --bg-color: var(--color-bg-primary);
  --text-color: var(--color-text-primary);
  --card-bg: var(--color-bg-primary);
  --border-color: var(--color-border);
  --primary-color: var(--color-primary);
  --secondary-bg: var(--color-bg-tertiary);
  --muted-text: var(--color-text-secondary);
}

html, body {
  height: 100%;
  width: 100%;
  overflow: hidden; /* 防止整个页面出现滚动条 */
  background-color: var(--bg-color); /* macOS WKWebView 读 html 元素背景色决定标题栏深浅 */
}

body {
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  line-height: 1.6;
  color: var(--text-color);
  background-color: var(--bg-color);
  transition: background-color 0.3s, color 0.3s;
}

.app-root {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  padding-right: 48px; /* 始终为 RightToolbar 留出空间 */
  border-top: 1px solid var(--color-border);
  transition: padding-right 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.main-container {
  flex: 1;
  overflow-y: auto; /* 改回auto，允许默认滚动 */
  overflow-x: hidden;
  height: 100%;
  /* 隐藏滚动条 - Webkit浏览器 (Chrome, Safari) */
  &::-webkit-scrollbar {
    display: none;
  }

  /* 隐藏滚动条 - Firefox */
  scrollbar-width: none;

  /* 隐藏滚动条 - IE和Edge */
  -ms-overflow-style: none;
}

.with-right-panel {
  /* padding-right 由 :style 动态绑定 */
  transition: padding-right 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.with-bottom-panel {
  /* padding-bottom 由 :style 动态绑定 */
  transition: padding-bottom 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

/* 移动设备响应式样式 */
@media (max-width: 768px) {
  .with-right-panel {
    padding-right: 0 !important;
  }

  .with-bottom-panel {
    padding-bottom: 60vh !important;
  }

  .main-container {
    padding-bottom: 70px; /* 为移动设备上的底部工具栏留出空间 */
  }
}

/* 小屏幕设备 */
@media (max-width: 480px) {
  .main-container {
    padding-bottom: 60px; /* 为小屏幕设备上的底部工具栏留出空间 */
  }
}

/* 修改面板的z-index，确保它低于工具栏 */
.right-sidebar-panel {
  z-index: 1050; /* 确保低于工具栏的1100 */
}
</style>
<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, computed } from 'vue';
import { invoke } from '@tauri-apps/api/core';
import { Folder, ChevronDown, Check } from 'lucide-vue-next';
import { getWorkspaceName } from '@/core/workspace/workspace-service';
import { useWorkspaceTabs, switchToTab, addWorkspaceTab } from '@/core/workspace/workspace-tabs-service';
import { terminalRegistry } from './TerminalRegistry';
import TerminalTabBar from './TerminalTabBar.vue';
import '@xterm/xterm/css/xterm.css';

const props = withDefaults(defineProps<{
  workspacePath?: string;
  isDark?: boolean;
}>(), {
  isDark: false
});

// 终端挂载点
const terminalMount = ref<HTMLDivElement>();

// 标签页管理
const tabs = ref<Array<{ id: string; title: string }>>([]);
const activeTabId = ref<string>('');

// 工作区相关
const { openTabs: workspaceTabs, loadTabs } = useWorkspaceTabs();

// 同步初始化当前工作区路径
const getInitialWorkspacePath = (): string => {
  if (props.workspacePath) return props.workspacePath;

  try {
    const activeId = localStorage.getItem('active_workspace_tab');
    if (activeId) {
      const stored = localStorage.getItem('workspace_tabs');
      if (stored) {
        const tabs = JSON.parse(stored);
        const activeTab = tabs.find((tab: any) => tab.id === activeId);
        if (activeTab) {
          return activeTab.path;
        }
      }
    }
  } catch (error) {
    console.error('读取工作区失败:', error);
  }

  return '';
};

const currentWorkspacePath = ref(getInitialWorkspacePath());
const showWorkspaceMenu = ref(false);

// AI 模式
const aiMode = ref<'claude' | 'gemini' | 'codex' | null>(null);

// ResizeObserver
let resizeObserver: ResizeObserver | null = null;
let resizeTimeout: number | null = null;

// 工作区名称
const workspaceName = computed(() => {
  return currentWorkspacePath.value ? getWorkspaceName(currentWorkspacePath.value) : '选择工作区';
});

// 切换工作区
const handleWorkspaceSelect = async (path: string) => {
  currentWorkspacePath.value = path;
  showWorkspaceMenu.value = false;

  const tab = addWorkspaceTab(path);
  if (tab) {
    switchToTab(tab.id);
  }

  // 为当前激活的终端创建新会话（切换工作区）
  if (activeTabId.value) {
    await terminalRegistry.closeSession(activeTabId.value);
    const newSessionId = await terminalRegistry.createSession(path, props.isDark);

    // 更新标签
    const tabIndex = tabs.value.findIndex(t => t.id === activeTabId.value);
    if (tabIndex !== -1) {
      const sessionInfo = terminalRegistry.sessionList.value.find(s => s.id === newSessionId);
      tabs.value[tabIndex].id = newSessionId;
      tabs.value[tabIndex].title = sessionInfo?.title || tabs.value[tabIndex].title;
      activeTabId.value = newSessionId;

      // Attach 到挂载点
      if (terminalMount.value) {
        terminalRegistry.attachToContainer(newSessionId, terminalMount.value);
      }
    }
  }
};

// 切换 AI 模式
const switchAIMode = async (mode: 'claude' | 'gemini' | 'codex') => {
  aiMode.value = mode;

  const session = terminalRegistry.getSession(activeTabId.value);
  if (session) {
    const commandMap = {
      claude: 'claude\r',
      gemini: 'gemini\r',
      codex: 'codex\r'
    };
    const command = commandMap[mode];

    try {
      const encoder = new TextEncoder();
      const bytes = Array.from(encoder.encode(command));
      await invoke('terminal_write', {
        terminalId: session.terminalId,
        data: bytes,
      });
    } catch (error) {
      console.error('切换 AI 模式失败:', error);
    }
  }
};

// 切换工作区菜单
const toggleWorkspaceMenu = () => {
  showWorkspaceMenu.value = !showWorkspaceMenu.value;
};

// 标签页操作
const handleTabClick = (id: string) => {
  if (id === activeTabId.value) return;

  // Detach 当前终端
  if (activeTabId.value) {
    terminalRegistry.detachToHost(activeTabId.value);
  }

  // Attach 新终端
  activeTabId.value = id;
  if (terminalMount.value) {
    terminalRegistry.attachToContainer(id, terminalMount.value);
  }
};

const handleTabClose = async (id: string) => {
  const tabIndex = tabs.value.findIndex(t => t.id === id);
  if (tabIndex === -1) return;

  // 关闭会话
  await terminalRegistry.closeSession(id);

  // 从标签列表移除
  tabs.value.splice(tabIndex, 1);

  // 如果关闭的是当前标签
  if (id === activeTabId.value) {
    if (tabs.value.length === 0) {
      // 最后一个标签被关闭，创建新的
      await handleAddTab();
    } else {
      // 切换到相邻标签
      const newActiveIndex = Math.min(tabIndex, tabs.value.length - 1);
      handleTabClick(tabs.value[newActiveIndex].id);
    }
  }
};

const handleAddTab = async () => {
  const sessionId = await terminalRegistry.createSession(
    currentWorkspacePath.value,
    props.isDark
  );

  // 从 registry 获取标题
  const sessionList = terminalRegistry.sessionList.value;
  const session = sessionList.find(s => s.id === sessionId);

  if (session) {
    tabs.value.push({
      id: session.id,
      title: session.title,
    });

    // 切换到新标签
    handleTabClick(sessionId);
  }
};

// Resize 处理
const handleResize = () => {
  if (!activeTabId.value) return;

  const session = terminalRegistry.getSession(activeTabId.value);
  if (session) {
    session.fitAddon.fit();
  }
};

// 点击容器时 focus 终端
const focusActiveTerminal = () => {
  const session = terminalRegistry.getSession(activeTabId.value);
  if (session) {
    session.terminal.focus();
  }
};

// 监听主题变化
watch(() => props.isDark, (newIsDark) => {
  terminalRegistry.updateTheme(newIsDark);
});

onMounted(async () => {
  // 加载工作区列表
  await loadTabs();

  // 检查 registry 中是否已有会话（面板关闭后再打开的情况）
  const existingSessions = terminalRegistry.sessionList.value;

  if (existingSessions.length > 0) {
    // 恢复已有会话
    tabs.value = existingSessions.map(s => ({ id: s.id, title: s.title }));
    activeTabId.value = tabs.value[0].id;

    // Attach 第一个会话到挂载点
    if (terminalMount.value) {
      terminalRegistry.attachToContainer(activeTabId.value, terminalMount.value);
    }
  } else {
    // 创建第一个终端会话
    const sessionId = await terminalRegistry.createSession(
      currentWorkspacePath.value,
      props.isDark
    );

    const sessionList = terminalRegistry.sessionList.value;
    const session = sessionList.find(s => s.id === sessionId);

    if (session) {
      tabs.value.push({
        id: session.id,
        title: session.title,
      });
      activeTabId.value = sessionId;

      if (terminalMount.value) {
        terminalRegistry.attachToContainer(sessionId, terminalMount.value);
      }
    }
  }

  // 设置 ResizeObserver
  if (terminalMount.value) {
    resizeObserver = new ResizeObserver(() => {
      if (resizeTimeout) {
        clearTimeout(resizeTimeout);
      }
      resizeTimeout = window.setTimeout(() => {
        handleResize();
      }, 100);
    });
    resizeObserver.observe(terminalMount.value);
  }
});

onUnmounted(() => {
  if (resizeTimeout) {
    clearTimeout(resizeTimeout);
  }

  if (resizeObserver) {
    resizeObserver.disconnect();
  }

  // Detach 当前终端到隐藏宿主，保留会话
  if (activeTabId.value) {
    terminalRegistry.detachToHost(activeTabId.value);
  }
});
</script>

<template>
  <div class="terminal-panel" :class="{ 'dark': isDark }">
    <!-- 顶部栏：工作区选择器 + 标签栏 + AI按钮 -->
    <div class="terminal-header">
      <!-- 工作区选择器 -->
      <div class="workspace-selector">
        <div class="workspace-dropdown" @click.stop="toggleWorkspaceMenu">
          <Folder :size="16" />
          <span class="workspace-dropdown-label">{{ workspaceName }}</span>
          <ChevronDown :size="14" />

          <!-- 下拉菜单 -->
          <div v-if="showWorkspaceMenu" class="workspace-dropdown-menu" @click.stop>
            <div class="workspace-menu-header">工作区列表</div>
            <div class="workspace-list">
              <div class="workspace-list-section-title">当前打开</div>
              <div
                v-for="tab in workspaceTabs"
                :key="tab.id"
                class="workspace-item"
                :class="{ active: tab.path === currentWorkspacePath }"
                @click="handleWorkspaceSelect(tab.path)"
              >
                <Folder :size="14" />
                <div class="workspace-info">
                  <div class="workspace-name">{{ getWorkspaceName(tab.path) }}</div>
                </div>
                <Check v-if="tab.path === currentWorkspacePath" :size="16" class="workspace-check-icon" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 标签栏 -->
      <TerminalTabBar
        :tabs="tabs"
        :activeTabId="activeTabId"
        @tabClick="handleTabClick"
        @tabClose="handleTabClose"
        @addTab="handleAddTab"
      />

      <!-- AI 模式切换按钮 -->
      <div class="ai-mode-buttons">
        <button
          class="ai-mode-btn"
          :class="{ active: aiMode === 'claude' }"
          @click="switchAIMode('claude')"
          title="Claude"
        >
          <img src="@/assets/icons/claude.svg" alt="Claude" class="ai-icon" />
        </button>
        <button
          class="ai-mode-btn"
          :class="{ active: aiMode === 'gemini' }"
          @click="switchAIMode('gemini')"
          title="Gemini"
        >
          <img src="@/assets/icons/gemini.svg" alt="Gemini" class="ai-icon" />
        </button>
        <button
          class="ai-mode-btn"
          :class="{ active: aiMode === 'codex' }"
          @click="switchAIMode('codex')"
          title="Codex"
        >
          <img src="@/assets/icons/openai.svg" alt="Codex" class="ai-icon codex-icon" />
        </button>
      </div>
    </div>

    <!-- 终端挂载点 -->
    <div ref="terminalMount" class="terminal-container" @click="focusActiveTerminal"></div>
  </div>
</template>

<style scoped>
.terminal-panel {
  width: 100%;
  height: 100%;
  background: var(--color-bg-primary);
  overflow: hidden;
  transition: background-color 0.2s ease;
  display: flex;
  flex-direction: column;
  position: relative;
}

.terminal-panel.dark {
  background: var(--color-bg-primary);
}

/* 顶部栏 */
.terminal-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 8px;
  height: 36px;
  flex-shrink: 0;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-bg-secondary);
}

/* 工作区选择器 */
.workspace-selector {
  flex-shrink: 0;
}

.workspace-dropdown {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s;
  color: var(--color-text-primary);
}

.workspace-dropdown:hover {
  background: var(--color-bg-hover);
}

.workspace-dropdown-label {
  font-size: 13px;
  font-weight: 500;
  max-width: 120px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.workspace-dropdown-menu {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  width: 240px;
  max-height: 400px;
  background: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  overflow: hidden;
  z-index: 1001;
  display: flex;
  flex-direction: column;
}

.workspace-menu-header {
  padding: 12px 16px;
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  border-bottom: 1px solid var(--color-border);
}

.workspace-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.workspace-list-section-title {
  font-size: 11px;
  font-weight: 600;
  color: var(--color-text-tertiary);
  padding: 8px 8px 4px 8px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.workspace-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;
  color: var(--color-text-secondary);
}

.workspace-item:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.workspace-item.active {
  background: var(--color-primary-subtle);
  color: var(--color-text-primary);
}

.workspace-info {
  flex: 1;
  min-width: 0;
}

.workspace-name {
  font-size: 13px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.workspace-check-icon {
  color: var(--color-primary);
  flex-shrink: 0;
}

/* AI 模式切换按钮 */
.ai-mode-buttons {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.ai-mode-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s;
  opacity: 0.7;
}

.ai-mode-btn:hover {
  background: var(--color-bg-hover);
  opacity: 1;
}

.ai-mode-btn.active {
  background: var(--color-primary-subtle);
  opacity: 1;
}

.ai-icon {
  width: 18px;
  height: 18px;
  object-fit: contain;
}

.dark .codex-icon {
  filter: brightness(0) invert(1);
}

/* 终端容器 */
.terminal-container {
  flex: 1;
  width: 100%;
  padding: 8px;
  overflow: hidden;
  box-sizing: border-box;
  min-width: 0;
  min-height: 0;
  background: #ffffff;
}

.dark .terminal-container {
  background: #191919;
}

.terminal-container :deep(.xterm) {
  width: 100% !important;
  height: 100% !important;
}

.terminal-container :deep(.xterm-viewport) {
  width: 100% !important;
  overflow-y: auto;
  background-color: inherit !important;
}

.terminal-container :deep(.xterm-screen) {
  width: 100% !important;
}
</style>

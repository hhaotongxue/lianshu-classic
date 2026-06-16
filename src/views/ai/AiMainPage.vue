<template>
  <div class="ai-main-page">
    <!-- 主内容区 -->
    <div class="main-content">
      <!-- 聊天区域 -->
      <div class="chat-area">
        <AiPanel
          :is-open="true"
          display-mode="main"
          :workspace="workspace"
          :conversation-id-prop="currentChatId"
          @update:isOpen="() => {}"
          @conversationCreated="handleConversationCreated"
        />
      </div>

      <!-- 右侧：拓展区（可收起） -->
      <transition name="slide-panel">
        <div v-if="showFilePanel" class="extension-panel">
          <!-- 空间目录模块 -->
          <div class="extension-section">
            <div class="section-header" @click="toggleSection('files')">
              <ChevronRight :size="14" :class="{ rotated: expandedSections.files }" />
              <Folder :size="14" />
              <span class="section-title">空间目录</span>
            </div>
            <div v-show="expandedSections.files" class="section-content">
              <FileTreePanel :workspace-path="workspace" />
            </div>
          </div>

          <!-- Skills 模块 -->
          <div class="extension-section">
            <div class="section-header" @click="toggleSection('skills')">
              <ChevronRight :size="14" :class="{ rotated: expandedSections.skills }" />
              <Sparkles :size="14" />
              <span class="section-title">技能</span>
            </div>
            <div v-show="expandedSections.skills" class="section-content">
              <div class="section-placeholder">技能模块开发中...</div>
            </div>
          </div>
        </div>
      </transition>
    </div>

    <!-- 左上角：工作区选择器 -->
    <div class="floating-toolbar floating-toolbar-left">
      <div class="floating-dropdown" @click.stop="toggleWorkspaceMenu">
        <Folder :size="16" />
        <span class="dropdown-label">{{ currentWorkspaceName }}</span>
        <ChevronDown :size="14" />

        <!-- 下拉菜单 -->
        <div v-if="showWorkspaceMenu" class="dropdown-menu" @click.stop>
          <div class="menu-header">工作区列表</div>
          <div class="workspace-list">
            <div class="list-section-title">当前打开</div>
            <div
              v-for="tab in workspaceTabs"
              :key="tab.id"
              class="workspace-item"
              :class="{ active: tab.path === workspace }"
              @click="selectWorkspace(tab.path)"
            >
              <Folder :size="14" />
              <div class="workspace-info">
                <div class="workspace-name">{{ getWorkspaceName(tab.path) }}</div>
                <div class="workspace-path">{{ tab.path }}</div>
              </div>
              <Check v-if="tab.path === workspace" :size="16" class="check-icon" />
            </div>

            <div v-if="workspaceHistory.length > 0" class="list-section-title">最近使用</div>
            <div
              v-for="ws in workspaceHistory"
              :key="ws.id"
              class="workspace-item"
              @click="selectWorkspace(ws.path)"
            >
              <Folder :size="14" />
              <div class="workspace-info">
                <div class="workspace-name">{{ ws.name }}</div>
                <div class="workspace-path">{{ ws.path }}</div>
              </div>
            </div>
          </div>
          <div class="menu-footer">
            <button class="menu-footer-btn" @click="goToWorkspaceSettings">
              <Settings :size="14" />
              AI空间
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 右上角：操作按钮 -->
    <div class="floating-toolbar floating-toolbar-right" :class="{ shifted: showFilePanel }">
      <!-- 新建会话 -->
      <button class="floating-btn" @click="createNewChat" title="新建会话">
        <PenSquare :size="18" />
      </button>

      <!-- 历史记录 -->
      <button class="floating-btn" @click="showConversationHistory = true" title="历史记录">
        <History :size="18" />
      </button>

      <!-- 拓展区开关 -->
      <button 
        class="floating-btn" 
        :class="{ active: showFilePanel }"
        @click="showFilePanel = !showFilePanel" 
        title="拓展区"
      >
        <LayoutGrid :size="18" />
      </button>
    </div>

    <!-- 会话历史弹窗 -->
    <ConversationHistoryModal
      :is-open="showConversationHistory"
      :conversations="chatHistory"
      :current-conversation-id="currentChatId"
      @close="showConversationHistory = false"
      @select="switchChat"
      @delete="deleteChat"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { PenSquare, History, Settings, Folder, Check, Plus, ChevronDown, ChevronRight, Sparkles, LayoutGrid } from 'lucide-vue-next';
import AiPanel from './components/AiPanel.vue';
import FileTreePanel from './components/FileTreePanel.vue';
import ConversationHistoryModal from './components/ConversationHistoryModal.vue';
import {
  getConversations,
  deleteConversation
} from '@/core/data/db/ai-conversation-repository';
import {
  getCurrentWorkspace,
  setCurrentWorkspace,
  getWorkspaceName,
  addWorkspaceToHistory,
  getWorkspaceHistory
} from '@/core/workspace/workspace-service';
import {
  useWorkspaceTabs,
  addWorkspaceTab
} from '@/core/workspace/workspace-tabs-service';

const router = useRouter();

// 工作区 Tab 管理
const { openTabs, activeTabId, activeTab, switchTab, closeTab, addTab, loadTabs } = useWorkspaceTabs();
const workspaceTabs = openTabs;

// 当前工作区（从激活的 Tab 获取）
const workspace = ref<string>('');
const workspaceName = ref<string>('');

// 当前工作区名称（计算属性）
const currentWorkspaceName = computed(() => {
  if (!workspace.value) return '选择工作区';
  return getWorkspaceName(workspace.value);
});

// 工作区菜单
const showWorkspaceMenu = ref(false);
const workspaceHistory = ref<Array<{ id: string; name: string; path: string }>>([]);

// 文件浏览器显示状态
const showFilePanel = ref(false);

// 拓展区模块展开状态
const expandedSections = ref<Record<string, boolean>>({
  files: true,
  skills: false
});

const toggleSection = (section: string) => {
  expandedSections.value[section] = !expandedSections.value[section];
};

// 会话历史弹窗
const showConversationHistory = ref(false);

// 会话历史
const chatHistory = ref<Array<{ id: string; title: string; timestamp: number }>>([]);
const currentChatId = ref('');

// 加载会话列表（严格按工作区过滤）
const loadChatHistory = async () => {
  try {
    console.log('📋 加载会话列表...');
    console.log('🗂️ 当前工作区:', workspace.value);

    // 必须传入工作区，严格按工作区过滤
    if (!workspace.value) {
      console.error('❌ 工作区未设置');
      return;
    }

    const conversations = await getConversations(workspace.value);
    console.log('✅ 获取到', conversations.length, '个会话');

    chatHistory.value = conversations.map(c => ({
      id: c.id,
      title: c.title,
      timestamp: new Date(c.lastMessageAt || c.createTime).getTime()
    }));

    console.log('📊 会话列表:', chatHistory.value);

    // 如果有会话，选中第一个
    if (chatHistory.value.length > 0) {
      currentChatId.value = chatHistory.value[0].id;
      console.log('✅ 选中第一个会话:', currentChatId.value);
    } else {
      console.log('ℹ️ 当前工作区没有会话');
      // 不需要在这里创建，AiPanel 会自动创建
    }
  } catch (error) {
    console.error('❌ 加载会话列表失败:', error);
    console.error('错误详情:', error);
  }
};

// 切换工作区菜单显示
const toggleWorkspaceMenu = (event: Event) => {
  event.stopPropagation();
  showWorkspaceMenu.value = !showWorkspaceMenu.value;

  // 打开菜单时加载历史记录
  if (showWorkspaceMenu.value) {
    loadWorkspaceHistory();
  }
};

// 加载工作区历史记录
const loadWorkspaceHistory = () => {
  const history = getWorkspaceHistory();

  // 过滤掉已经打开的工作区
  const openPaths = workspaceTabs.value.map(tab => tab.path);

  workspaceHistory.value = history
    .filter(w => !openPaths.includes(w.path))  // 排除已打开的
    .map(w => ({
      id: w.id,
      name: getWorkspaceName(w.path),
      path: w.path
    }));
};

// 选择历史工作区
const selectHistoryWorkspace = (path: string) => {
  const tab = addWorkspaceTab(path);
  if (tab) {
    addWorkspaceToHistory(path);
  }
  showWorkspaceMenu.value = false;
};

// 选择工作区
const selectWorkspace = (path: string) => {
  // 检查是否已在当前 Tab 中
  const existingTab = workspaceTabs.value.find(tab => tab.path === path);
  if (existingTab) {
    // 已存在，切换到该 Tab
    switchTab(existingTab.id);
  } else {
    // 不存在，添加新 Tab
    const tab = addWorkspaceTab(path);
    if (tab) {
      addWorkspaceToHistory(path);
    }
  }
  showWorkspaceMenu.value = false;
};

// 添加工作区
const handleAddWorkspace = async () => {
  try {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const selected = await open({
      directory: true,
      multiple: false,
      title: '选择工作区目录'
    });

    if (selected) {
      const tab = addWorkspaceTab(selected);
      if (tab) {
        addWorkspaceToHistory(selected);
        console.log('✅ 添加工作区:', selected);
      }
    }
  } catch (error) {
    console.error('选择工作区失败:', error);
  } finally {
    showWorkspaceMenu.value = false;
  }
};

// 处理 Tab 点击（切换工作区）
const handleTabClick = async (tabId: string) => {
  switchTab(tabId);
};

// 处理 Tab 关闭
const handleTabClose = async (tabId: string) => {
  // 如果只剩一个 Tab，不允许关闭
  if (workspaceTabs.value.length <= 1) {
    console.warn('⚠️ 至少需要保留一个工作区');
    return;
  }

  closeTab(tabId);
};

// 处理添加 Tab
const handleAddTab = async () => {
  showWorkspaceMenu.value = false;  // 关闭菜单
  await selectWorkspace();
};

// 监听激活的 Tab 变化，更新当前工作区
watch(activeTab, async (newTab) => {
  if (newTab) {
    workspace.value = newTab.path;
    workspaceName.value = newTab.name;
    await setCurrentWorkspace(newTab.path);
    await loadChatHistory();
    console.log('✅ 切换到工作区:', newTab.name);
  }
}, { immediate: true });



// 跳转到AI空间
const goToWorkspaceSettings = () => {
  router.push('/workspace-home');
};

// 创建新会话
const createNewChat = () => {
  console.log('🆕 切换到新的临时对话窗口');
  // 不立即创建数据库记录，只是清空当前会话 ID
  // 当用户发送第一条消息时，AiPanel 会自动创建会话
  currentChatId.value = '';
};

// 切换会话
const switchChat = async (chatId: string) => {
  currentChatId.value = chatId;
  // 这里可以加载会话的消息历史，但由于 AiPanel 是独立的，
  // 我们可能需要通过 props 或事件来通知 AiPanel 加载历史消息
};

// 删除会话
const deleteChat = async (chatId: string) => {
  try {
    await deleteConversation(chatId);
    chatHistory.value = chatHistory.value.filter(chat => chat.id !== chatId);
    if (currentChatId.value === chatId && chatHistory.value.length > 0) {
      currentChatId.value = chatHistory.value[0].id;
    }
    console.log('✅ 删除会话:', chatId);
  } catch (error) {
    console.error('❌ 删除会话失败:', error);
  }
};

// 格式化时间
const formatTime = (timestamp: number) => {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`;
  return date.toLocaleDateString();
};

// 处理会话创建事件
const handleConversationCreated = async (conversationId: string) => {
  console.log('📝 收到会话创建事件:', conversationId);

  // 重新加载会话列表
  await loadChatHistory();

  // 切换到新创建的会话
  currentChatId.value = conversationId;
};

// 组件挂载时初始化工作区和加载会话列表
onMounted(async () => {
  // 加载已保存的 Tab 列表
  loadTabs();

  // 如果没有打开的 Tab，创建默认工作区 Tab
  if (workspaceTabs.value.length === 0) {
    const defaultWorkspace = await getCurrentWorkspace();
    addWorkspaceTab(defaultWorkspace);
    console.log('✅ 创建默认工作区 Tab:', defaultWorkspace);
  }

  // 添加点击外部关闭菜单的监听
  document.addEventListener('click', handleClickOutside);

  // activeTab 的 watch 会自动加载会话列表
});

// 组件卸载时移除监听
onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
});

// 点击外部关闭菜单
const handleClickOutside = (event: MouseEvent) => {
  const target = event.target as HTMLElement;
  const selector = target.closest('.workspace-selector');
  if (!selector && showWorkspaceMenu.value) {
    showWorkspaceMenu.value = false;
  }
};
</script>

<style scoped>
.ai-main-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100%;
  background: var(--color-bg-primary);
  position: relative;
}

/* 主内容区 */
.main-content {
  display: flex;
  flex: 1;
  overflow: hidden;
  position: relative;
}

/* 聊天区域 */
.chat-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
}

/* 拓展区面板 */
.extension-panel {
  width: 280px;
  flex-shrink: 0;
  border-left: 1px solid var(--color-border);
  background: var(--color-bg-secondary);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  padding-top: 16px;
}

/* 拓展区模块 */
.extension-section {
  /* Removed border-bottom */
}

.section-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  cursor: pointer;
  color: var(--color-text-secondary);
  transition: all 0.15s;
  user-select: none;
}

.section-header:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.section-header svg:first-child {
  transition: transform 0.2s ease;
}

.section-header svg.rotated {
  transform: rotate(90deg);
}

.section-title {
  font-size: 13px;
  font-weight: 500;
}

.section-content {
  max-height: 300px;
  overflow-y: auto;
}

.section-placeholder {
  padding: 20px;
  text-align: center;
  font-size: 13px;
  color: var(--color-text-tertiary);
}

/* 文件面板滑动动画 */
.slide-panel-enter-active,
.slide-panel-leave-active {
  transition: all 0.3s ease;
}

.slide-panel-enter-from,
.slide-panel-leave-to {
  width: 0;
  opacity: 0;
}

/* 悬浮工具栏 */
.floating-toolbar {
  position: fixed;
  top: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  z-index: 10001;
}

.floating-toolbar-left {
  left: 16px;
}

.floating-toolbar-right {
  right: 16px;
  flex-direction: column;
  transition: right 0.3s ease;
}

.floating-toolbar-right.shifted {
  right: 296px;
}

/* 工作区下拉选择器 */
.floating-dropdown {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background: var(--color-bg-secondary);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  color: var(--color-text-primary);
}

.floating-dropdown:hover {
  background: var(--color-bg-hover);
}

.dropdown-label {
  font-size: 13px;
  font-weight: 500;
  max-width: 120px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 下拉菜单 */
.dropdown-menu {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  width: 240px;
  max-height: 300px;
  background: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  z-index: 9999;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.menu-header {
  padding: 10px 12px;
  font-size: 11px;
  font-weight: 600;
  color: var(--color-text-tertiary);
  border-bottom: 1px solid var(--color-border);
}

.workspace-list {
  flex: 1;
  overflow-y: auto;
  padding: 4px;
}

.list-section-title {
  padding: 8px 12px 4px;
  font-size: 11px;
  font-weight: 600;
  color: var(--color-text-tertiary);
}

.workspace-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s;
  color: var(--color-text-secondary);
}

.workspace-item:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.workspace-item.active {
  background: transparent;
  border: 1px solid var(--color-primary);
  color: var(--color-text-primary);
}

.workspace-info {
  flex: 1;
  min-width: 0;
}

.workspace-name {
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.workspace-path {
  display: none;
}

.check-icon {
  color: var(--color-primary);
  flex-shrink: 0;
}

.menu-footer {
  padding: 6px;
  border-top: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.menu-footer-btn {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  font-size: 12px;
  font-weight: 500;
  color: var(--color-text-secondary);
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s;
}

.menu-footer-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

/* 工具栏分隔线 */
.toolbar-divider {
  width: 1px;
  height: 20px;
  background: var(--color-border);
  margin: 0 4px;
}

/* 悬浮按钮 */
.floating-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-text-secondary);
  transition: all 0.2s;
}

.floating-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-primary);
}

.floating-btn.active {
  background: transparent;
  color: var(--color-primary);
}
</style>


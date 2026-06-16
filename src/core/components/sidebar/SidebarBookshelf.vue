<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import {
  Notebook,
  Plus,
  MoreHorizontal,
  Scissors,
  Lock,
  Settings,
  Trash,
  RefreshCw,
  NotebookPen,
  ChevronRight,
  ChevronDown,
  Globe
} from 'lucide-vue-next';
import { VueDraggable } from 'vue-draggable-plus';
import BookSettingsModal from '@/core/components/book/BookSettingsModal.vue';
import type { KnowledgeBase } from '@/api/trajectory/knowledge-base/knowledgeBaseData.ts';

const props = defineProps<{
  knowledgeBases: KnowledgeBase[];
  selectedKnowledgeBaseId?: string;
  isCollapsed?: boolean;
}>();

const emit = defineEmits<{
  selectKnowledgeBase: [knowledgeBase: KnowledgeBase];
  createKnowledgeBase: [];
  deleteKnowledgeBase: [knowledgeBase: KnowledgeBase];
  reorderKnowledgeBases: [knowledgeBases: KnowledgeBase[]];
  updateFrequent: [knowledgeBaseId: string, frequent: boolean];
  refreshKnowledgeBases: [];
}>();

const router = useRouter();
const route = useRoute();
const { t } = useI18n();

// 拖拽排序 (VueDraggable 版本，兼容 Tauri/WKWebView)
// 使用 computed 来双向绑定知识库列表
const localKnowledgeBases = computed({
  get: () => props.knowledgeBases,
  set: (value: KnowledgeBase[]) => {
    // 更新 sort 值并触发重排事件
    const reordered = value.map((knowledgeBase, index) => ({
      ...knowledgeBase,
      sort: index
    }));
    emit('reorderKnowledgeBases', reordered);
  }
});

// 计算是否在知识库相关页面
const isKnowledgeBasePageActive = computed(() => {
  // 只有在知识库列表页时才高亮"知识库"标题行
  // 如果在具体知识库详情页，则不高亮标题行（让具体知识库项高亮）
  return route.path === '/cultivation/knowledge-base';
});

// 书架展开状态
const isExpanded = ref(true);

// 导航到知识库列表页面
const navigateToKnowledgeBaseList = () => {
  router.push('/cultivation/knowledge-base');
};

// 悬浮弹出菜单状态 (收起时)
const showFlyout = ref(false);
const menuItemRef = ref<HTMLElement | null>(null);
const flyoutPosition = ref<Record<string, string>>({ top: '0px', left: '0px' });
const flyoutMaxHeight = ref('none');
let flyoutHideTimer: ReturnType<typeof setTimeout> | null = null;

// 处理菜单悬浮
const handleMenuEnter = () => {
  if (!props.isCollapsed) return;

  // 清除隐藏定时器
  if (flyoutHideTimer) {
    clearTimeout(flyoutHideTimer);
    flyoutHideTimer = null;
  }

  // 计算弹出位置，确保不超出视口
  if (menuItemRef.value) {
    const rect = menuItemRef.value.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const margin = 12; // 距离视口边缘的安全间距
    const headerHeight = 45; // flyout-header 大约高度

    let top = rect.top;
    const availableBelow = viewportHeight - top - margin;

    // 如果下方空间不够，往上挪，但不超出顶部
    if (availableBelow < 200) {
      top = Math.max(margin, viewportHeight - 400);
    }

    const maxH = viewportHeight - top - margin;

    flyoutPosition.value = {
      top: `${top}px`,
      left: `${rect.right + 8}px`
    };
    flyoutMaxHeight.value = `${maxH}px`;
  }
  showFlyout.value = true;
};

const handleMenuLeave = () => {
  if (!props.isCollapsed) return;
  // 延迟隐藏，给用户时间移动到弹出菜单
  flyoutHideTimer = setTimeout(() => {
    showFlyout.value = false;
  }, 100);
};

// Flyout 鼠标进入时保持显示
const handleFlyoutEnter = () => {
  if (flyoutHideTimer) {
    clearTimeout(flyoutHideTimer);
    flyoutHideTimer = null;
  }
};

// Flyout 鼠标离开时隐藏
const handleFlyoutLeave = () => {
  showFlyout.value = false;
};

// 右键菜单状态
const contextMenuKnowledgeBase = ref<KnowledgeBase | null>(null);
const contextMenuPosition = ref({ top: '0px', left: '0px' });
const contextMenuRef = ref<HTMLElement | null>(null);

// 知识库设置弹窗状态
const showKnowledgeBaseSettingsModal = ref(false);
const settingsModalKnowledgeBase = ref<KnowledgeBase | null>(null);
const settingsModalTab = ref('settings');

// 切换展开状态
const toggleExpand = () => {
  isExpanded.value = !isExpanded.value;
};

// 选择知识库
const handleSelectKnowledgeBase = (knowledgeBase: KnowledgeBase) => {
  emit('selectKnowledgeBase', knowledgeBase);
};

// 打开知识库右键菜单
const openKnowledgeBaseContextMenu = (knowledgeBase: KnowledgeBase, event: MouseEvent) => {
  contextMenuKnowledgeBase.value = knowledgeBase;
  
  // 先设置一个临时位置，避免闪烁或影响计算
  const rect = (event.target as HTMLElement).getBoundingClientRect();
  contextMenuPosition.value = {
    top: `${rect.bottom + 5}px`,
    left: `${rect.left - 140}px`
  };

  // 使用 nextTick 等待 DOM 更新，获取菜单实际高度
  nextTick(() => {
    const menuEl = contextMenuRef.value;
    if (menuEl) {
      const menuHeight = menuEl.offsetHeight;
      const windowHeight = window.innerHeight;
      
      // 检查底部空间是否足够
      if (rect.bottom + menuHeight + 10 > windowHeight) {
        // 空间不足，向上弹出
        contextMenuPosition.value = {
          top: `${rect.top - menuHeight - 5}px`,
          left: `${rect.left - 140}px`
        };
      }
      // 否则保持默认向下弹出
    }
  });
};

// 关闭右键菜单
const closeContextMenu = () => {
  contextMenuKnowledgeBase.value = null;
};

// 处理右键菜单操作
const handleContextAction = (action: string) => {
  const knowledgeBase = contextMenuKnowledgeBase.value;
  closeContextMenu();

  if (!knowledgeBase) return;

  switch (action) {
    case 'removeFromFavorites':
      if (knowledgeBase.id) {
        emit('updateFrequent', knowledgeBase.id, false);
      }
      break;
    case 'setOffline':
      console.log('设为离线可用:', knowledgeBase.name);
      break;
    case 'permissions':
      settingsModalKnowledgeBase.value = knowledgeBase;
      settingsModalTab.value = 'permissions';
      showKnowledgeBaseSettingsModal.value = true;
      break;
    case 'settings':
      settingsModalKnowledgeBase.value = knowledgeBase;
      settingsModalTab.value = 'settings';
      showKnowledgeBaseSettingsModal.value = true;
      break;
    case 'delete':
      emit('deleteKnowledgeBase', knowledgeBase);
      break;
  }
};

// 知识库设置保存回调
const handleKnowledgeBaseSettingsSaved = () => {
  console.log('✅ 知识库设置已保存');
  showKnowledgeBaseSettingsModal.value = false;
  emit('refreshKnowledgeBases');
};

// 点击空白处关闭菜单
const handleClickOutside = (event: MouseEvent) => {
  if (contextMenuKnowledgeBase.value && !(event.target as HTMLElement).closest('.context-menu')) {
    closeContextMenu();
  }
};

// 获取书名开头的 emoji（如果有的话）
const getBookEmoji = (name: string): string | null => {
  if (!name) return null;
  // 匹配开头的 emoji（包括组合 emoji，如表情符号+肤色修饰符等）
  const emojiRegex = /^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)(\u200D(\p{Emoji_Presentation}|\p{Emoji}\uFE0F))*/u;
  const match = name.match(emojiRegex);
  return match ? match[0] : null;
};

// 获取去掉 emoji 后的书名
const getBookNameWithoutEmoji = (name: string): string => {
  const emoji = getBookEmoji(name);
  if (emoji) {
    return name.slice(emoji.length).trimStart();
  }
  return name;
};

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
});
</script>

<template>
  <div class="bookshelf-section" :class="{ collapsed: isCollapsed }">
    <!-- 分割线 (仅收起时显示) -->
    <div v-if="isCollapsed" class="sidebar-divider"></div>

    <!-- 标题栏 / 顶部操作栏 -->
    <!-- 标题栏 / 顶部操作栏 -->
     <div
      v-if="!isCollapsed"
      class="menu-item bookshelf-header"
      :class="{ active: isKnowledgeBasePageActive }"
    >
      <div class="header-left">
        <!-- 折叠/展开图标 -->
        <div class="toggle-icon-wrapper" @click.stop="toggleExpand">
          <ChevronDown v-if="isExpanded" class="item-icon-small" />
          <ChevronRight v-else class="item-icon-small" />
        </div>
        <!-- 标题点击跳转 -->
        <div class="header-title" @click="navigateToKnowledgeBaseList">
          <span class="menu-text">{{ $t('cultivation.noteBook') }}</span>
        </div>
      </div>

      <div class="header-actions">
        <!-- 刷新按钮 -->
        <button
          class="action-btn refresh-btn"
          title="刷新知识库列表"
          @click.stop="emit('refreshKnowledgeBases')"
        >
          <RefreshCw class="action-icon" />
        </button>
        <!-- 新增按钮 -->
        <button
          v-ai="{ id: 'btn_add_book', description: '打开新增知识库弹窗' }"
          class="action-btn add-btn"
          :title="$t('cultivation.addNewBook')"
          @click.stop="emit('createKnowledgeBase')"
        >
          <Plus class="action-icon" />
        </button>
      </div>
    </div>

    <!-- 收起状态下的图标 (仅显示一个图标，点击展开/弹出) -->
    <div
      v-else
      ref="menuItemRef"
      class="menu-item bookshelf-menu-item-collapsed"
      @click="toggleExpand"
      @mouseenter="handleMenuEnter"
      @mouseleave="handleMenuLeave"
    >
       <NotebookPen class="item-icon" />
    </div>

    <!-- 知识库列表 (展开状态) - 使用 VueDraggable -->
    <VueDraggable
      v-if="isExpanded"
      v-model="localKnowledgeBases"
      class="sidebar-book-list"
      :animation="150"
      ghost-class="ghost-book"
      handle=".book-item-content"
    >
      <div
        v-for="knowledgeBase in localKnowledgeBases"
        :key="knowledgeBase.id"
        class="sidebar-book-item"
        :class="{ active: selectedKnowledgeBaseId === knowledgeBase.id }"
      >
        <div class="book-item-content" @click="handleSelectKnowledgeBase(knowledgeBase)">
          <div class="book-icon" :class="{ 'emoji-icon': getBookEmoji(knowledgeBase.name) }">
            <span v-if="getBookEmoji(knowledgeBase.name)" class="book-emoji">{{ getBookEmoji(knowledgeBase.name) }}</span>
            <Notebook v-else class="book-icon-svg" />
          </div>
          <div class="book-info">
            <span class="book-title">{{ getBookEmoji(knowledgeBase.name) ? getBookNameWithoutEmoji(knowledgeBase.name) : knowledgeBase.name }}</span>
            <Globe v-if="knowledgeBase.groupType === 'PUBLIC'" class="public-icon" :size="14" />
          </div>
        </div>
        <button class="book-action-btn" @click.stop="openKnowledgeBaseContextMenu(knowledgeBase, $event)" title="更多操作">
          <MoreHorizontal class="action-icon" />
        </button>
      </div>
    </VueDraggable>

    <!-- 收起状态下的悬浮弹出菜单 (使用 Teleport 到 body) -->
    <Teleport to="body">
      <div
        v-if="isCollapsed && showFlyout"
        class="flyout-menu"
        :style="{ ...flyoutPosition, maxHeight: flyoutMaxHeight }"
        @mouseenter="handleFlyoutEnter"
        @mouseleave="handleFlyoutLeave"
      >
        <div class="flyout-header">
          <span class="flyout-title" @click="navigateToKnowledgeBaseList()" style="cursor: pointer;">{{ $t('cultivation.noteBook') }}</span>
          <button class="flyout-add-btn" @click.stop="emit('createKnowledgeBase')" :title="$t('cultivation.addNewBook')">
            <Plus class="flyout-add-icon" />
          </button>
        </div>
        <VueDraggable
          v-model="localKnowledgeBases"
          class="flyout-list"
          :animation="150"
          ghost-class="ghost-book"
          handle=".book-item-content"
        >
          <div
            v-for="knowledgeBase in localKnowledgeBases"
            :key="knowledgeBase.id"
            class="sidebar-book-item"
            :class="{ active: selectedKnowledgeBaseId === knowledgeBase.id }"
          >
            <div class="book-item-content" @click="handleSelectKnowledgeBase(knowledgeBase)">
              <div class="book-icon" :class="{ 'emoji-icon': getBookEmoji(knowledgeBase.name) }">
                <span v-if="getBookEmoji(knowledgeBase.name)" class="book-emoji">{{ getBookEmoji(knowledgeBase.name) }}</span>
                <Notebook v-else class="book-icon-svg" />
              </div>
              <div class="book-info">
                <span class="book-title">{{ getBookEmoji(knowledgeBase.name) ? getBookNameWithoutEmoji(knowledgeBase.name) : knowledgeBase.name }}</span>
                <Globe v-if="knowledgeBase.groupType === 'PUBLIC'" class="public-icon" :size="14" />
              </div>
            </div>
          </div>
          <div v-if="localKnowledgeBases.length === 0" class="flyout-empty">
            暂无知识库
          </div>
        </VueDraggable>
      </div>
    </Teleport>

    <!-- 知识库右键菜单 -->
    <div
      v-if="contextMenuKnowledgeBase"
      ref="contextMenuRef"
      class="context-menu"
      :style="contextMenuPosition"
      @click.stop
    >
      <div class="context-menu-item" @click="handleContextAction('removeFromFavorites')">
        <Scissors class="context-icon" />
        <span>移出常用</span>
      </div>
      <div class="context-menu-item" @click="handleContextAction('permissions')">
        <Lock class="context-icon" />
        <span>权限</span>
      </div>
      <div class="context-menu-item" @click="handleContextAction('settings')">
        <Settings class="context-icon" />
        <span>更多设置</span>
      </div>
      <div class="context-menu-divider"></div>
      <div class="context-menu-item danger" @click="handleContextAction('delete')">
        <Trash class="context-icon" />
        <span>删除</span>
      </div>
    </div>

    <!-- 知识库设置弹窗 -->
    <BookSettingsModal
      :visible="showKnowledgeBaseSettingsModal"
      :knowledge-base="settingsModalKnowledgeBase"
      :initialTab="settingsModalTab"
      @close="showKnowledgeBaseSettingsModal = false"
      @saved="handleKnowledgeBaseSettingsSaved"
    />
  </div>
</template>

<style lang="less">
/* 书架区域样式 - 精确复制自 SidebarView.vue */
.bookshelf-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  margin-top: 0;
  padding-top: 0;
}

.bookshelf-menu-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  border-radius: var(--radius-md);
  margin: 1px 8px;
  color: var(--color-text-secondary);
}

.bookshelf-menu-item:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.bookshelf-menu-item .add-book-btn {
  margin-left: auto;
  opacity: 0;
  transition: opacity 0.2s;
}

.bookshelf-menu-item:hover .add-book-btn {
  opacity: 1;
}

/* 侧边栏中的知识库列表样式 */
.sidebar-book-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 2px 0;
  margin-left: 20px;
}

.sidebar-book-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  border-radius: var(--radius-md);
  transition: all 0.2s ease;
  position: relative;
  background: transparent;
  margin: 1px 8px;
}

.sidebar-book-item:hover {
  background-color: var(--color-bg-hover);
}

.sidebar-book-item.active {
  background-color: var(--color-bg-active);
}

/* VueDraggable 拖拽样式 */
.ghost-book {
  opacity: 0.4;
  background: var(--color-bg-hover);
  border-radius: var(--radius-md);
}

.book-item-content {
  display: flex;
  align-items: center;
  flex: 1;
  cursor: pointer;
}

.book-action-btn {
  opacity: 0;
  background: transparent;
  border: none;
  color: var(--color-text-tertiary);
  cursor: pointer;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.2s;
}

.sidebar-book-item:hover .book-action-btn {
  opacity: 1;
}

.book-action-btn:hover {
  background: #ffffff;
  color: var(--color-text-primary);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.action-icon {
  width: 14px;
  height: 14px;
}

.book-icon {
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 8px;
  color: var(--color-text-secondary);
  flex-shrink: 0;
}

.book-icon-svg {
  width: 16px;
  height: 16px;
}

/* Emoji 图标样式 */
.book-icon.emoji-icon {
  color: inherit;
}

.book-emoji {
  font-size: 16px;
  line-height: 1;
}

.book-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: 1;
  min-width: 0;
}

.book-title {
  font-size: 14px;
  font-weight: 400;
  color: var(--color-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 公开图标样式 */
.public-icon {
  color: #0ea5e9;
  flex-shrink: 0;
  margin-left: 4px;
}

/* 新增知识库按钮 */
.add-book-btn {
  background: none;
  border: none;
  color: var(--color-text-tertiary);
  cursor: pointer;
  width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.2s;
}

.add-book-btn:hover {
  background: #ffffff;
  color: var(--color-text-primary);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.add-icon {
  width: 16px;
  height: 16px;
}

.item-icon {
  width: 16px;
  height: 16px;
}

.menu-text {
  white-space: nowrap;
  font-size: 14px;
  font-weight: 400;
}

/* 顶部操作栏样式 */
.bookshelf-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 12px; /* 改为 6px，与 menu-item 一致 */
  margin: 1px 8px;
  border-radius: var(--radius-md);
  color: var(--color-text-secondary);
  user-select: none;
}

.bookshelf-header:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.bookshelf-header.active {
  background-color: var(--color-bg-active);
  color: var(--color-text-primary);
  font-weight: 500;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px; /* 改为12px，与 menu-item 的 gap 一致 */
  flex: 1;
}

.toggle-icon-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px; /* 改为16px，与 item-icon 一致 */
  height: 16px; /* 改为16px，与 item-icon 一致 */
  border-radius: 4px;
  cursor: pointer;
  color: var(--color-text-tertiary);
  transition: color 0.2s;
  flex-shrink: 0; /* 防止收缩 */
}

.toggle-icon-wrapper:hover {
  /* Removed separate background color for icon interaction to support unified look */
  /* background-color: rgba(0, 0, 0, 0.05); */
  /* color: var(--color-text-primary); */
}

.item-icon-small {
  width: 16px; /* 改为16px，与 item-icon 一致 */
  height: 16px;
  /* Ensure icon color inherits correctly for hover states */
  color: inherit;
}

.header-title {
  flex: 1;
  cursor: pointer;
  /* padding: 0 4px; */ /* 移除 padding，避免影响对齐 */
  border-radius: 4px;
  /* transition: background-color 0.2s; - Removed to support unified look */
}

.header-title:hover {
  /* background-color: rgba(0, 0, 0, 0.05); - Removed to support unified look */
}

.header-actions {
  display: flex;
  align-items: center;
}

.action-btn {
  background: none;
  border: none;
  color: var(--color-text-tertiary);
  cursor: pointer;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.2s;
  opacity: 0; /* 默认隐藏，hover时显示 */
}

/* 始终显示全部按钮，或者hover时显示？用户需求是“右边有一个加号...左边再增加一个按钮” */
/* 这里我们让hover时显示，保持整洁，或者始终显示 */
.bookshelf-header:hover .action-btn {
  opacity: 1;
}

.action-btn:hover {
  background: #ffffff;
  color: var(--color-text-primary);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.action-icon {
  width: 14px;
  height: 14px;
}

/* 收起状态的样式复用/调整 */
.bookshelf-menu-item-collapsed {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px;
  margin: 1px 6px;
  border-radius: var(--radius-md);
  cursor: pointer;
  color: var(--color-text-secondary);
}

.bookshelf-menu-item-collapsed:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

/* 右键菜单样式 */
.context-menu {
  position: fixed;
  z-index: 3000;
  background-color: var(--color-bg-primary, #ffffff);
  border-radius: 8px;
  min-width: 180px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  border: 1px solid var(--color-border, #e5e7eb);
  padding: 6px 0;
  overflow: hidden;
}

.context-menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.15s;
  color: var(--color-text-primary, #1f2937);
}

.context-menu-item:hover {
  background-color: var(--color-bg-secondary, #f3f4f6);
}

.context-menu-item.danger {
  color: #EF4444;
}

.context-menu-item.danger:hover {
  background-color: rgba(239, 68, 68, 0.1);
}

.context-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.context-menu-divider {
  height: 1px;
  background-color: var(--color-border, #e5e7eb);
  margin: 6px 0;
}

/* 收起状态样式 */
.bookshelf-section.collapsed {
  border-top: none;
  padding-top: 0;
  margin-top: 8px;
}

.bookshelf-section.collapsed .menu-text {
  display: none;
}

.bookshelf-section.collapsed .add-book-btn {
  display: none;
}

.bookshelf-section.collapsed .bookshelf-menu-item {
  justify-content: center;
  padding: 8px;
  margin: 1px 6px;
  gap: 0;
}

.bookshelf-section.collapsed .item-icon {
  margin: 0;
  width: 18px;
  height: 18px;
}

.bookshelf-section.collapsed .sidebar-book-list {
  display: none;
}

/* Flyout 菜单样式 */
.flyout-menu {
  position: fixed;
  min-width: 200px;
  background: var(--color-bg-primary, #ffffff);
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  border: 1px solid var(--color-border, #e5e7eb);
  z-index: 9999;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.flyout-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border-bottom: 1px solid var(--color-border, #e5e7eb);
}

.flyout-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-primary, #1f2937);
}

.flyout-add-btn {
  background: none;
  border: none;
  color: var(--color-text-tertiary);
  cursor: pointer;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.2s;
}

.flyout-add-btn:hover {
  background: #ffffff;
  color: var(--color-text-primary);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.flyout-add-icon {
  width: 14px;
  height: 14px;
}

.flyout-list {
  flex: 1;
  overflow-y: auto;
  padding: 6px 0;
}

.flyout-empty {
  padding: 20px 14px;
  text-align: center;
  color: var(--color-text-tertiary);
  font-size: 13px;
}



/* 确保菜单项有相对定位以便 flyout 正确定位 */
.bookshelf-section.collapsed .bookshelf-menu-item {
  position: relative;
}

/* 分割线样式 */
.sidebar-divider {
  height: 1px;
  background-color: var(--color-border, #e5e7eb);
  width: 20px;
  margin: 0 auto 10px auto;
  flex-shrink: 0;
}
</style>

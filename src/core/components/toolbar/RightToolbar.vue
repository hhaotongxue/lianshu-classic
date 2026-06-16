<template>
  <div class="right-toolbar" :class="{ 'dark-theme': isDarkTheme }">
    <!-- 上方按钮区域（打开右侧面板） -->
    <div class="toolbar-section toolbar-top">
      <template v-for="btn in topButtons" :key="btn.id">
        <button
          class="toolbar-button"
          :class="{ active: activePanel === btn.id }"
          @click="togglePanel(btn.id)"
          @contextmenu.prevent="showContextMenu($event, btn.id)"
          :title="btn.title"
        >
          <component :is="btn.icon" class="item-icon" />
        </button>
      </template>

      <!-- 固定按钮：工作空间、设置、新窗口 -->
      <button class="toolbar-button" @click="handleOpenWorkspace" title="工作空间">
        <LayoutDashboard class="item-icon" />
      </button>
      <button class="toolbar-button" @click="handleOpenSettings" title="设置">
        <Settings class="item-icon" />
      </button>
      <button class="toolbar-button" @click="handleOpenNewWindow" title="新窗口打开">
        <ExternalLink class="item-icon" />
      </button>
    </div>

    <!-- 下方按钮区域（打开底部面板） -->
    <div class="toolbar-section toolbar-bottom">
      <template v-for="btn in bottomButtons" :key="btn.id">
        <button
          class="toolbar-button"
          :class="{ active: activePanel === btn.id }"
          @click="togglePanel(btn.id)"
          @contextmenu.prevent="showContextMenu($event, btn.id)"
          :title="btn.title"
        >
          <component :is="btn.icon" class="item-icon" />
        </button>
      </template>
    </div>

    <!-- 右键菜单 -->
    <Teleport to="body">
      <div
        v-if="contextMenu.visible"
        class="context-menu"
        :style="{ top: contextMenu.y + 'px', left: contextMenu.x + 'px' }"
      >
        <div
          class="context-menu-item"
          @click="moveButton(contextMenu.panelId, isInTop(contextMenu.panelId) ? 'bottom' : 'right')"
        >
          {{ isInTop(contextMenu.panelId) ? '移到底部' : '移到右侧' }}
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, inject, onMounted, onUnmounted, type Ref, type Component } from 'vue';
import { Sparkles, Terminal, Settings, ExternalLink, LayoutDashboard } from 'lucide-vue-next';
import { usePopoutWindow } from '@/core/composables/usePopoutWindow';

// 可移动的面板按钮定义
interface PanelButton {
  id: string;
  title: string;
  icon: Component;
}

const allPanelButtons: PanelButton[] = [
  { id: 'ai', title: 'AI 助手', icon: Sparkles },
  { id: 'terminal', title: '终端', icon: Terminal },
];

// Props
defineProps<{
  activePanel: string | null;
}>();

// Emits
const emit = defineEmits<{
  togglePanel: [panel: string];
  openSettings: [];
  openShuling: [];
  buttonPositionsChange: [positions: Record<string, 'right' | 'bottom'>];
}>();

// 注入主题状态
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme');

// 弹出窗口功能
const { openInNewWindow } = usePopoutWindow();

// 按钮位置存储
const STORAGE_KEY = 'toolbar-button-positions';
const buttonPositions = ref<Record<string, 'right' | 'bottom'>>(loadPositions());

function loadPositions(): Record<string, 'right' | 'bottom'> {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  // 默认：AI 在右侧，终端在底部
  return { ai: 'right', terminal: 'bottom' };
}

function savePositions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(buttonPositions.value));
  emit('buttonPositionsChange', { ...buttonPositions.value });
}

// 计算上方（右侧面板）和下方（底部面板）的按钮
const topButtons = computed(() =>
  allPanelButtons.filter(b => (buttonPositions.value[b.id] || 'right') === 'right')
);

const bottomButtons = computed(() =>
  allPanelButtons.filter(b => buttonPositions.value[b.id] === 'bottom')
);

const isInTop = (panelId: string) => (buttonPositions.value[panelId] || 'right') === 'right';

// 右键菜单
const contextMenu = ref({
  visible: false,
  x: 0,
  y: 0,
  panelId: '',
});

const showContextMenu = (e: MouseEvent, panelId: string) => {
  // 菜单高度约 40px，如果靠近底部就向上弹
  const menuHeight = 40;
  const y = e.clientY + menuHeight > window.innerHeight
    ? e.clientY - menuHeight
    : e.clientY;
  contextMenu.value = {
    visible: true,
    x: e.clientX - 140,
    y,
    panelId,
  };
};

const hideContextMenu = () => {
  contextMenu.value.visible = false;
};

const moveButton = (panelId: string, to: 'right' | 'bottom') => {
  buttonPositions.value[panelId] = to;
  savePositions();
  hideContextMenu();
};

// 点击外部关闭菜单
const onDocClick = () => hideContextMenu();
onMounted(() => {
  document.addEventListener('click', onDocClick);
  // 初始通知父组件
  emit('buttonPositionsChange', { ...buttonPositions.value });
});
onUnmounted(() => document.removeEventListener('click', onDocClick));

// 切换面板
const togglePanel = (panel: string) => {
  emit('togglePanel', panel);
};

const handleOpenWorkspace = () => emit('openShuling');
const handleOpenSettings = () => emit('openSettings');
const handleOpenNewWindow = () => openInNewWindow();
</script>

<style scoped>
.right-toolbar {
  position: fixed;
  right: 0;
  top: 0;
  bottom: 0;
  width: 48px;
  background: var(--color-bg-primary);
  border-left: 0px solid var(--color-border);
  border-top: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  z-index: 1100;
  transition: all 0.3s ease;
}

.toolbar-section {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 4px;
}

.toolbar-bottom {
}

.toolbar-button {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 8px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s ease;
}

.toolbar-button:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.item-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.toolbar-button.active {
  background: var(--color-primary-alpha);
  color: var(--color-primary);
}

.toolbar-button.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 24px;
  background: var(--color-primary);
  border-radius: 0 2px 2px 0;
}

/* 深色主题 */
.dark-theme .toolbar-button:hover {
  background: rgba(255, 255, 255, 0.08);
}

/* 右键菜单 */
.context-menu {
  position: fixed;
  background: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  z-index: 99999;
  padding: 4px;
  min-width: 120px;
}

.context-menu-item {
  padding: 8px 12px;
  font-size: 13px;
  color: var(--color-text-primary);
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;
  white-space: nowrap;
}

.context-menu-item:hover {
  background: var(--color-bg-hover);
}

/* 响应式 - 移动端隐藏 */
@media (max-width: 768px) {
  .right-toolbar {
    display: none;
  }
}
</style>

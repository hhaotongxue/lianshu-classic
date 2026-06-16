<script setup lang="ts">
// CultivationPage 作为容器页面，默认路由指向 CheckInPage
import SidebarView from './SidebarView.vue';
import { ref, watch, onMounted, onUnmounted, inject, Ref, provide, computed } from 'vue';
import { useRoute } from 'vue-router';
import { PanelLeftOpen, Menu, X } from 'lucide-vue-next';
import { useGlobalEvents } from '@/views/ai/composables/useEvents';

// 直接从路由获取弹出窗口状态，确保可靠性
const route = useRoute();
const isPopoutWindow = computed(() => route.query.popout === 'true');

// 添加侧边栏收起状态
const isSidebarCollapsed = ref(false);

// 移动端菜单状态
const isMobileMenuOpen = ref(false);

// 设备类型检测
const windowWidth = ref(window.innerWidth);
const isMobile = computed(() => windowWidth.value < 768);
const isTablet = computed(() => windowWidth.value >= 768 && windowWidth.value < 1024);
const isDesktop = computed(() => windowWidth.value >= 1024);

// 响应式自动收起阈值
const COLLAPSE_THRESHOLD = 1200;
// 记录上一次是否在阈值之上，用于检测"穿越"
const wasAboveThreshold = ref(window.innerWidth >= COLLAPSE_THRESHOLD);

// 监听窗口大小变化
const handleResize = () => {
  windowWidth.value = window.innerWidth;
  // 当从移动端切换到桌面端时，关闭移动菜单
  if (!isMobile.value) {
    isMobileMenuOpen.value = false;
  }

  const isNowAbove = windowWidth.value >= COLLAPSE_THRESHOLD;

  // 从大变小，穿越阈值 → 自动收起
  if (wasAboveThreshold.value && !isNowAbove) {
    isSidebarCollapsed.value = true;
  }
  // 从小变大，穿越阈值 → 自动展开
  if (!wasAboveThreshold.value && isNowAbove) {
    isSidebarCollapsed.value = false;
  }

  wasAboveThreshold.value = isNowAbove;
};

// 注入全局主题状态
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));

// 注入其他全局状态（如果存在的话）
const isAiPanelOpen = inject<Ref<boolean>>('isAiPanelOpen', ref(false));
const currentUser = inject('currentUser', ref(null));

// 切换侧边栏状态
const toggleSidebar = () => {
  isSidebarCollapsed.value = !isSidebarCollapsed.value;
  // 保存状态到本地存储
  localStorage.setItem('sidebar-collapsed', isSidebarCollapsed.value.toString());
};

// 切换移动端菜单
const toggleMobileMenu = () => {
  isMobileMenuOpen.value = !isMobileMenuOpen.value;
};

// 关闭移动端菜单
const closeMobileMenu = () => {
  isMobileMenuOpen.value = false;
};

// 监听侧边栏状态变化
const checkSidebarState = () => {
  const state = localStorage.getItem('sidebar-collapsed');
  isSidebarCollapsed.value = state === 'true';
};

// 初始化检查侧边栏状态
onMounted(() => {
  // 如果窗口宽度小于阈值，初始就收起，忽略 localStorage
  if (window.innerWidth < COLLAPSE_THRESHOLD) {
    isSidebarCollapsed.value = true;
  } else {
    checkSidebarState();
  }

  // 添加窗口大小监听
  window.addEventListener('resize', handleResize);

  // 监听localStorage变化
  const handleStorageChange = (e: StorageEvent) => {
    if (e.key === 'sidebar-collapsed') {
      checkSidebarState();
    }
  };

  window.addEventListener('storage', handleStorageChange);

  // 监听自定义事件（同一页面内的变化）
  const handleSidebarToggle = () => {
    checkSidebarState();
  };

  window.addEventListener('sidebar-toggle', handleSidebarToggle);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
});

// 提供侧边栏收起状态给子组件
provide('isSidebarCollapsed', isSidebarCollapsed);
provide('isMobile', isMobile);
provide('closeMobileMenu', closeMobileMenu);

// 注册全局事件监听
useGlobalEvents({
  // 切换侧边栏
  onSidebarToggle: () => {
    toggleSidebar();
  }
});
</script>

<template>
  <div class="cultivation-container" :class="{ 'dark-theme': isDarkTheme, 'is-mobile': isMobile }">
    <!-- 移动端顶部导航栏 -->
    <div v-if="isMobile && !isPopoutWindow" class="mobile-header">
      <div class="mobile-header-left">
        <button class="mobile-menu-btn" @click="toggleMobileMenu">
          <Menu v-if="!isMobileMenuOpen" :size="24" />
          <X v-else :size="24" />
        </button>
        <span class="mobile-title">炼书</span>
      </div>
    </div>

    <!-- 移动端菜单遮罩层 -->
    <transition name="fade">
      <div v-if="isMobile && isMobileMenuOpen && !isPopoutWindow" class="mobile-menu-overlay" @click="closeMobileMenu"></div>
    </transition>

    <!-- 移动端下拉菜单 -->
    <transition name="slide-down">
      <div v-if="isMobile && isMobileMenuOpen && !isPopoutWindow" class="mobile-menu-dropdown">
        <SidebarView @toggle-sidebar="closeMobileMenu" :is-mobile-mode="true" />
      </div>
    </transition>

    <!-- 桌面端侧边栏 - 移动端和弹出窗口模式下隐藏 -->
    <div
      v-if="!isMobile && !isPopoutWindow"
      class="sidebar-container"
      :class="{ 'collapsed': isSidebarCollapsed }"
      :style="{ width: isSidebarCollapsed ? '60px' : '300px' }"
    >
      <SidebarView @toggle-sidebar="toggleSidebar" />
    </div>

    <!-- 主内容容器 - 自动填充剩余空间 -->
    <div class="content-wrapper" :class="{ 'mobile-content': isMobile }">
      <!-- 主内容区域 -->
      <div class="main-content">
        <router-view />
      </div>
    </div>
  </div>
</template>

<style scoped>
.cultivation-container {
  height: 100%;
  width: 100%;
  display: flex;
  overflow: hidden;
  position: relative;
}

/* 移动端布局调整为垂直方向 */
.cultivation-container.is-mobile {
  flex-direction: column;
}

.sidebar-container {
  height: 100%;
  flex-shrink: 0;
  transition: width 0.1s ease-out;
  overflow: visible;
  z-index: 3;
}

.content-wrapper {
  display: flex;
  flex: 1;
  height: 100%;
  background-color: var(--color-bg-primary);
  transition: all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  min-width: 0;
}

/* 移动端内容区域 */
.content-wrapper.mobile-content {
  height: calc(100% - 56px); /* 减去顶部导航栏高度 */
}

.main-content {
  flex: 1;
  height: 100%;
  overflow: auto;
  min-width: 0;
}

/* ==================== 移动端样式 ==================== */

/* 移动端顶部导航栏 */
.mobile-header {
  height: 56px;
  background-color: var(--color-bg-primary);
  border-bottom: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  flex-shrink: 0;
  z-index: 100;
}

.mobile-header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.mobile-menu-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: none;
  background: transparent;
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-text-primary);
  transition: background-color 0.2s;
}

.mobile-menu-btn:hover {
  background-color: var(--color-bg-hover);
}

.mobile-menu-btn:active {
  background-color: var(--color-bg-active);
}

.mobile-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary);
}

/* 移动端菜单遮罩层 */
.mobile-menu-overlay {
  position: fixed;
  top: 56px;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.4);
  z-index: 90;
}

/* 移动端下拉菜单 */
.mobile-menu-dropdown {
  position: fixed;
  top: 56px;
  left: 0;
  right: 0;
  max-height: 70vh;
  background-color: var(--color-bg-primary);
  border-bottom: 1px solid var(--color-border);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 95;
  overflow-y: auto;
  overflow-x: hidden;
}

/* 动画效果 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-down-enter-active {
  transition: transform 0.25s ease-out, opacity 0.25s ease-out;
}

.slide-down-leave-active {
  transition: transform 0.2s ease-in, opacity 0.2s ease-in;
}

.slide-down-enter-from {
  transform: translateY(-100%);
  opacity: 0;
}

.slide-down-leave-to {
  transform: translateY(-100%);
  opacity: 0;
}

/* ==================== 平板端样式 ==================== */
@media (min-width: 768px) and (max-width: 1024px) {
  /* 侧边栏收起/展开由 JS 阈值逻辑统一控制 */
}

/* ==================== 桌面端样式 ==================== */
@media (min-width: 1024px) {
  .sidebar-container {
    /* 保持默认行为 */
  }
}
</style>
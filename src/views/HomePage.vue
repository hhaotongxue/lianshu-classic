<template>
  <div class="home-page" :class="{ 'dark-theme': isDarkTheme }">
    <!-- 主内容区域 - 可滚动 -->
    <div class="home-content">
      <!-- 欢迎区域 -->
      <div class="welcome-section">
        <div class="welcome-header">
          <div class="welcome-text">
            <h1 class="welcome-title">欢迎回来，{{ userName }}</h1>
            <p class="welcome-subtitle">{{ currentGreeting }}</p>
          </div>
        </div>
      </div>

      <!-- 模块卡片列表 -->
      <div class="modules-container">
        <ModuleCard
          v-for="module in visibleHomeModules"
          :key="module.id"
          :module="module"
          @navigate="handleNavigate"
          @toggle-menu="handleToggleMenu"
        />

        <!-- 空状态 -->
        <div v-if="visibleHomeModules.length === 0" class="empty-state">
          <div class="empty-icon">📦</div>
          <p class="empty-text">暂无模块</p>
          <p class="empty-hint">前往设置添加模块到主页</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, inject, onMounted, type Ref } from 'vue';
import { useRouter } from 'vue-router';
import { useModuleConfig } from '@/core/composables/useModuleConfig';
import ModuleCard from '@/core/components/home/ModuleCard.vue';
import useUserStore from '@/core/stores/user';

const router = useRouter();
const userStore = useUserStore();
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));

// 获取可见的主页模块
const { visibleHomeModules, toggleMenuModule, isInMenu, loadConfig } = useModuleConfig();

// 加载配置
onMounted(() => {
  loadConfig();
});

// 用户名
const userName = computed(() => {
  return userStore.userInfo?.user?.nickName || '修炼者';
});

// 根据时间显示不同的问候语
const currentGreeting = computed(() => {
  const hour = new Date().getHours();
  if (hour < 6) return '夜深了，注意休息 🌙';
  if (hour < 12) return '早上好，新的一天开始了 ☀️';
  if (hour < 14) return '中午好，记得休息一下 🌤️';
  if (hour < 18) return '下午好，继续加油 ⛅';
  if (hour < 22) return '晚上好，今天过得怎么样 🌆';
  return '夜深了，早点休息 🌙';
});

// 导航到详情页
const handleNavigate = (route: string) => {
  router.push(route);
};

// 切换菜单栏显示
const handleToggleMenu = (moduleId: string) => {
  const currentState = isInMenu(moduleId as any);
  toggleMenuModule(moduleId as any, !currentState);
};
</script>

<style scoped>
.home-page {
  width: 100%;
  height: 100%;
  background: var(--color-bg-page);
  overflow: hidden;
}

.home-content {
  width: 100%;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 32px 40px;
  max-width: 1400px;
  margin: 0 auto;
}

/* 隐藏滚动条 */
.home-content::-webkit-scrollbar {
  display: none;
}

.home-content {
  scrollbar-width: none;
  -ms-overflow-style: none;
}

/* 欢迎区域 */
.welcome-section {
  margin-bottom: 40px;
}

.welcome-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.welcome-text {
  flex: 1;
}

.welcome-title {
  font-size: 32px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0 0 8px 0;
}

.welcome-subtitle {
  font-size: 16px;
  color: var(--color-text-secondary);
  margin: 0;
}

/* 模块容器 */
.modules-container {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
  text-align: center;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-text {
  font-size: 18px;
  font-weight: 500;
  color: var(--color-text-secondary);
  margin: 0 0 8px 0;
}

.empty-hint {
  font-size: 14px;
  color: var(--color-text-tertiary);
  margin: 0;
}

/* 响应式 */
@media (max-width: 768px) {
  .home-content {
    padding: 24px 20px;
  }

  .welcome-title {
    font-size: 24px;
  }

  .welcome-subtitle {
    font-size: 14px;
  }

  .modules-container {
    gap: 16px;
  }
}
</style>

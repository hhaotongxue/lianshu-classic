<template>
  <header class="site-header" :class="{ 'dark-theme': isDarkTheme }">
    <div class="logo">
      <router-link to="/">炼书</router-link>
    </div>
    <nav class="main-nav">
      <router-link to="/" :class="{ active: currentRoute === '/' }">{{ $t('nav.home') }}</router-link>
      <router-link to="/cultivation" :class="{ active: currentRoute === '/cultivation' }">{{ $t('nav.cultivation') }}</router-link>
      <router-link to="/world" :class="{ active: currentRoute === '/world' }">{{ $t('nav.world') }}</router-link>
    </nav>
    <!-- 移除了用户区域，只保留主题切换按钮 -->
    <div class="theme-toggle-container">
      <button class="theme-toggle" @click="toggleTheme" title="切换主题">
        <span v-if="isDarkTheme">☀️</span>
        <span v-else>🌙</span>
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import { useRoute } from 'vue-router';

// 获取路由信息
const route = useRoute();
const currentRoute = computed(() => route.path);

// 注入主题变量和切换方法
const isDarkTheme = inject<boolean>('isDarkTheme', false);
const toggleTheme = inject<Function>(() => {});
</script>

<style scoped>
.site-header {
  background-color: var(--color-bg-primary);
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--spacing-2xl);
  box-shadow: var(--shadow-md);
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 50;
  transition: var(--transition-base);
}

.site-header.dark-theme {
  background-color: var(--color-bg-primary);
  color: var(--color-text-primary);
  box-shadow: var(--shadow-lg);
}

.logo a {
  color: var(--color-primary);
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  text-decoration: none;
  transition: var(--transition-fast);
}

.logo a:hover {
  color: var(--color-primary-dark);
}

.main-nav {
  display: flex;
  gap: var(--spacing-2xl);
}

.main-nav a {
  color: var(--color-text-primary);
  text-decoration: none;
  font-weight: var(--font-weight-medium);
  padding: var(--spacing-sm) 0;
  position: relative;
  transition: var(--transition-fast);
}

.main-nav a:hover {
  color: var(--color-primary);
}

.main-nav a.active {
  color: var(--color-primary);
}

.main-nav a.active::after {
  content: '';
  position: absolute;
  bottom: -2px;
  left: 0;
  width: 100%;
  height: 2px;
  background-color: var(--color-primary);
}

/* 主题切换按钮样式 */
.theme-toggle-container {
  display: flex;
  align-items: center;
}

.theme-toggle {
  background: none;
  border: none;
  cursor: pointer;
  font-size: var(--font-size-lg);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-full);
  transition: var(--transition-base);
}

.theme-toggle:hover {
  background-color: var(--color-bg-tertiary);
}

@media (max-width: 768px) {
  .site-header {
    padding: 0 var(--spacing-base);
  }

  .main-nav {
    gap: var(--spacing-base);
  }
}

@media (max-width: 480px) {
  .main-nav a {
    font-size: var(--font-size-sm);
  }
}
</style>
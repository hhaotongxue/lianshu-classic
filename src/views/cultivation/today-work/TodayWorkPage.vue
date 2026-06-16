<script setup lang="ts">
import { computed } from 'vue';
import MainWorkPanel from './components/MainWorkPanel.vue';
import SideWorkPanel from './components/SideWorkPanel.vue';

// 今日日期
const todayStr = computed(() => {
  const today = new Date();
  return `${today.getFullYear()}年${today.getMonth() + 1}月${today.getDate()}日`;
});
</script>

<template>
  <div class="today-work-page">
    <!-- 页面头部 -->
    <div class="page-header">
      <h1 class="page-title">今日工作</h1>
      <span class="date-text">{{ todayStr }}</span>
    </div>

    <!-- 两栏主体 -->
    <div class="today-work-layout">
      <!-- 左侧：主线（打卡） -->
      <aside class="main-work-column">
        <MainWorkPanel />
      </aside>

      <!-- 右侧：支线（闪念） -->
      <main class="side-work-column">
        <SideWorkPanel />
      </main>
    </div>
  </div>
</template>

<style scoped>
.today-work-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-page);
  overflow: hidden;
}

.page-header {
  flex-shrink: 0;
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 20px 40px 0 40px;
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
}

.page-title {
  font-size: 22px;
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0;
}

.date-text {
  font-size: 14px;
  color: var(--color-text-tertiary);
}

.today-work-layout {
  flex: 1;
  display: flex;
  gap: 32px;
  padding: 20px 40px 24px 40px;
  min-height: 0;
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
}

.main-work-column {
  width: 40%;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
  padding-right: 16px; /* 为滚动条预留空间，避免紧贴卡片 */
}

.side-work-column {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}
</style>

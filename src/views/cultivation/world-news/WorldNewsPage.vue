<template>
  <div class="world-news-page" :class="{ 'dark-theme': isDarkTheme }">
    <div class="news-container">
      <!-- 今日推送 -->
      <TodayNews />

      <!-- 知识库推送 -->
      <BookRecommendations />

      <!-- 预留扩展空间 -->
      <div class="placeholder-section">
        <!-- 未来可以在这里添加更多板块 -->
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, inject, Ref } from 'vue';
import TodayNews from './components/TodayNews.vue';
import BookRecommendations from './components/BookRecommendations.vue';

const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));
</script>

<style scoped>
.world-news-page {
  height: 100%;
  overflow-y: auto;
  background-color: var(--color-bg-primary);
}

.news-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.placeholder-section {
  min-height: 100px;
  /* 预留扩展空间 */
}

/* 响应式 */
@media (max-width: 768px) {
  .news-container {
    padding: 1rem;
    gap: 1rem;
  }
}
</style>

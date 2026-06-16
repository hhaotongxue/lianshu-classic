<template>
  <div class="news-overview">
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-state">加载中...</div>

    <!-- 新闻列表 -->
    <div v-else-if="newsList.length > 0" class="news-list">
      <div
        v-for="item in newsList.slice(0, 4)"
        :key="item.id || item.title"
        class="news-item"
      >
        <div class="news-source">{{ item.source || '未知来源' }}</div>
        <div class="news-title">{{ item.title }}</div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="empty-state">
      <span class="empty-text">暂无新闻</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

interface NewsItem {
  id?: string;
  title: string;
  source?: string;
  url?: string;
}

const newsList = ref<NewsItem[]>([]);
const loading = ref(false);
</script>

<style scoped>
.news-overview {
  width: 100%;
}

.news-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.news-item {
  padding: 12px 16px;
  background: var(--color-bg-secondary);
  border-radius: 8px;
  border: 1px solid var(--color-border);
}

.news-source {
  font-size: 12px;
  color: var(--color-text-tertiary);
  margin-bottom: 4px;
}

.news-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.loading-state,
.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 80px;
  color: var(--color-text-tertiary);
  font-size: 14px;
}
</style>

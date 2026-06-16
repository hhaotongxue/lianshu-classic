<template>
  <div class="reading-overview">
    <div class="overview-stats">
      <div class="stat-item">
        <div class="stat-value">{{ readingCount }}</div>
        <div class="stat-label">在读知识库</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">{{ finishedCount }}</div>
        <div class="stat-label">已完成</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">{{ totalPages }}</div>
        <div class="stat-label">总页数</div>
      </div>
    </div>

    <div class="recent-books">
      <div class="section-title">最近阅读</div>
      <div class="empty-hint">
        暂无阅读记录
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const readingCount = ref(3);
const finishedCount = ref(12);
const totalPages = ref(2456);
</script>

<style scoped>
.reading-overview {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.overview-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.stat-item {
  text-align: center;
  padding: 16px;
  background: var(--color-bg-secondary);
  border-radius: 8px;
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  color: var(--color-primary);
  margin-bottom: 4px;
}

.stat-label {
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.recent-books {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-secondary);
}

.empty-hint {
  text-align: center;
  padding: 32px;
  color: var(--color-text-tertiary);
  font-size: 14px;
}
</style>

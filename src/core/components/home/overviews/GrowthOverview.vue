<template>
  <div class="growth-overview">
    <!-- 统计数据 -->
    <div class="stats-grid">
      <div class="stat-item">
        <div class="stat-value">{{ stats.todayFlash }}</div>
        <div class="stat-label">今日闪念</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">{{ stats.weekFlash }}</div>
        <div class="stat-label">本周闪念</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">{{ stats.totalBooks }}</div>
        <div class="stat-label">知识库</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">{{ stats.totalDocs }}</div>
        <div class="stat-label">文档数</div>
      </div>
    </div>

    <!-- 成长提示 -->
    <div class="growth-hint">
      <span class="hint-icon">📈</span>
      <span class="hint-text">持续记录，见证成长</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { getFlashDailyFocusStatsAPI } from '@/api/trajectory/flash/flashApi.ts';
import { getKnowledgeBaseListAPI } from '@/api/trajectory/knowledge-base/knowledgeBaseApi.ts';

const stats = ref({
  todayFlash: 0,
  weekFlash: 0,
  totalBooks: 0,
  totalDocs: 0,
});

const loadStats = async () => {
  try {
    // 加载今日专注统计
    const res = await getFlashDailyFocusStatsAPI();
    if (res.code === 200 && res.data) {
      stats.value.todayFlash = res.data.todayDone || 0;
      stats.value.weekFlash = res.data.todoTotal || 0;
    }

    // 加载知识库列表
    const knowledgeBaseRes = await getKnowledgeBaseListAPI({});
    if (knowledgeBaseRes.code === 200 && knowledgeBaseRes.data) {
      stats.value.totalBooks = knowledgeBaseRes.data.length || 0;
    }
  } catch (error) {
    console.error('加载成长统计失败:', error);
  }
};

onMounted(() => {
  loadStats();
});
</script>

<style scoped>
.growth-overview {
  width: 100%;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 16px;
}

.stat-item {
  text-align: center;
  padding: 16px 12px;
  background: var(--color-bg-secondary);
  border-radius: 10px;
  border: 1px solid var(--color-border);
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: var(--color-primary);
  margin-bottom: 4px;
}

.stat-label {
  font-size: 13px;
  color: var(--color-text-tertiary);
}

.growth-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: var(--color-bg-secondary);
  border-radius: 8px;
}

.hint-icon {
  font-size: 18px;
}

.hint-text {
  font-size: 14px;
  color: var(--color-text-secondary);
}
</style>

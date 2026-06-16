<template>
  <div class="knowledge-base-overview">
    <div class="stats-grid">
      <div class="stat-item">
        <div class="stat-value">{{ knowledgeBaseCount || '-' }}</div>
        <div class="stat-label">本知识库</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">{{ noteCount || '-' }}</div>
        <div class="stat-label">条笔记</div>
      </div>
    </div>

    <div class="recent-activity" v-if="loading">
      <div class="loading-state">加载中...</div>
    </div>
    <div class="recent-activity" v-else-if="recentKnowledgeBases.length > 0">
      <div class="activity-label">最近编辑</div>
      <div class="book-list">
        <div
          v-for="book in recentKnowledgeBases.slice(0, 3)"
          :key="book.id"
          class="mini-book-item"
        >
          <div class="book-icon">
            <BookOpen :size="14" />
          </div>
          <span class="book-name">{{ book.name }}</span>
        </div>
      </div>
    </div>
    <div class="empty-activity" v-else>
      <span>暂无知识库，开始创作吧</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { BookOpen } from 'lucide-vue-next';
import { getKnowledgeBaseListAPI } from '@/api/trajectory/knowledge-base/knowledgeBaseApi.ts';

const knowledgeBaseCount = ref(0);
const noteCount = ref(0);
const recentKnowledgeBases = ref<any[]>([]);
const loading = ref(true);

const loadData = async () => {
  try {
    loading.value = true;
    const knowledgeBaseRes = await getKnowledgeBaseListAPI({});
    if (knowledgeBaseRes.code === 200 && knowledgeBaseRes.data) {
      knowledgeBaseCount.value = knowledgeBaseRes.data.length;
      recentKnowledgeBases.value = knowledgeBaseRes.data;
      // 简单模拟笔记数量，实际应从API获取
      noteCount.value = knowledgeBaseRes.data.reduce((acc: number, curr: any) => acc + (curr.noteCount || 0), 0);
    }
  } catch (error) {
    console.error('加载知识库概览数据失败:', error);
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  loadData();
});
</script>

<style scoped>
.knowledge-base-overview {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.stat-item {
  background: var(--color-bg-secondary);
  padding: 12px;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.stat-value {
  font-size: 20px;
  font-weight: 600;
  color: var(--color-text-primary);
  line-height: 1.2;
}

.stat-label {
  font-size: 12px;
  color: var(--color-text-tertiary);
  margin-top: 4px;
}

.recent-activity {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.activity-label {
  font-size: 12px;
  color: var(--color-text-tertiary);
  margin-bottom: 8px;
}

.book-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.mini-book-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--color-text-secondary);
  padding: 6px 8px;
  background: var(--color-bg-secondary);
  border-radius: 6px;
}

.book-icon {
  color: var(--color-primary);
  display: flex;
  align-items: center;
}

.book-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.loading-state, .empty-activity {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  color: var(--color-text-tertiary);
  background: var(--color-bg-secondary);
  border-radius: 8px;
  min-height: 60px;
}
</style>

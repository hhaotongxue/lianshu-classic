<template>
  <div class="document-overview">
    <div class="stats-grid">
      <div class="stat-item">
        <div class="stat-value">{{ totalCount || '-' }}</div>
        <div class="stat-label">篇文档</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">{{ totalWords }}</div>
        <div class="stat-label">总字数</div>
      </div>
    </div>

    <div v-if="loading" class="loading-state">加载中...</div>
    <div v-else-if="recentDocs.length > 0" class="recent-docs">
      <div class="section-label">最近编辑</div>
      <div class="doc-list">
        <div
          v-for="doc in recentDocs.slice(0, 4)"
          :key="doc.id"
          class="doc-item"
        >
          <FileText :size="14" class="doc-icon" />
          <span class="doc-title">{{ doc.title || '无标题' }}</span>
          <span class="doc-time">{{ formatTime(doc.updateTime) }}</span>
        </div>
      </div>
    </div>
    <div v-else class="empty-state">暂无文档，开始创作吧</div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { FileText } from 'lucide-vue-next';
import { queryDocuments } from '@/core/data/db/document-repository';

const loading = ref(true);
const recentDocs = ref<any[]>([]);

const totalCount = computed(() => recentDocs.value.length);
const totalWords = computed(() => {
  const total = recentDocs.value.reduce((acc, doc) => acc + (doc.word_count || 0), 0);
  if (total >= 10000) return (total / 10000).toFixed(1) + 'w';
  return total > 0 ? total : '-';
});

const formatTime = (timeStr: string | Date | undefined): string => {
  if (!timeStr) return '';
  const date = new Date(timeStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 7) return `${days}天前`;
  return `${date.getMonth() + 1}-${date.getDate()}`;
};

onMounted(async () => {
  try {
    const docs = await queryDocuments({ deleted: false });
    // 按 update_time 降序排列
    docs.sort((a, b) => new Date(b.update_time).getTime() - new Date(a.update_time).getTime());
    recentDocs.value = docs;
  } catch (e) {
    console.error('加载文档概览失败:', e);
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.document-overview {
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

.section-label {
  font-size: 12px;
  color: var(--color-text-tertiary);
  margin-bottom: 8px;
}

.doc-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.doc-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  background: var(--color-bg-secondary);
  border-radius: 6px;
  font-size: 13px;
}

.doc-icon {
  color: var(--color-primary);
  flex-shrink: 0;
}

.doc-title {
  flex: 1;
  color: var(--color-text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.doc-time {
  font-size: 11px;
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}

.loading-state,
.empty-state {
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

<template>
  <div class="flash-overview">
    <div class="overview-stats">
      <div class="stat-item">
        <div class="stat-value">{{ todayCount }}</div>
        <div class="stat-label">今日闪念</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">{{ weekCount }}</div>
        <div class="stat-label">本周闪念</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">{{ totalCount }}</div>
        <div class="stat-label">总计</div>
      </div>
    </div>

    <div class="recent-flashes">
      <div class="section-title">最近的闪念</div>
      <div v-if="recentFlashes.length > 0" class="flash-list">
        <div
          v-for="flash in recentFlashes.slice(0, 3)"
          :key="flash.id"
          class="flash-item"
        >
          <div class="flash-content" v-html="flash.content"></div>
          <div class="flash-time">{{ formatTime(flash.createTime) }}</div>
        </div>
      </div>
      <div v-else class="empty-hint">
        暂无闪念记录
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { getFlashListAPI } from '@/api/trajectory/flash/flashApi.ts';

const todayCount = ref(0);
const weekCount = ref(0);
const totalCount = ref(0);
const recentFlashes = ref<any[]>([]);

const loadData = async () => {
  try {
    // 加载最近的闪念
    const res = await getFlashListAPI({
      pageNum: 1,
      pageSize: 3,
      done: false,
    });

    if (res.code === 200 && res.data) {
      recentFlashes.value = res.data;
    }

    // TODO: 加载统计数据
    todayCount.value = 5;
    weekCount.value = 23;
    totalCount.value = 156;
  } catch (error) {
    console.error('加载闪念概览失败:', error);
  }
};

const formatTime = (timeStr: string | undefined): string => {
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

onMounted(() => {
  loadData();
});
</script>

<style scoped>
.flash-overview {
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

.recent-flashes {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-secondary);
}

.flash-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.flash-item {
  padding: 12px;
  background: var(--color-bg-secondary);
  border-radius: 6px;
  border-left: 3px solid var(--color-primary);
}

.flash-content {
  font-size: 14px;
  color: var(--color-text-primary);
  margin-bottom: 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.flash-time {
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.empty-hint {
  text-align: center;
  padding: 32px;
  color: var(--color-text-tertiary);
  font-size: 14px;
}
</style>

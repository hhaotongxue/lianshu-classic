<template>
  <div class="checkin-overview">
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-state">
      加载中...
    </div>

    <template v-else-if="checkInList.length > 0">
      <!-- 进度条 -->
      <div class="progress-section">
        <div class="progress-bar">
          <div class="progress-fill" :style="{ width: progressPercent + '%' }"></div>
        </div>
        <span class="progress-text">{{ doneCount }}/{{ checkInList.length }}</span>
      </div>

      <!-- 打卡列表 -->
      <div class="checkin-list">
        <div
          v-for="item in checkInList"
          :key="item.id"
          class="checkin-card"
          :class="{ done: item.done }"
          @click.stop="toggleCheckIn(item)"
        >
          <!-- 图标 -->
          <div class="card-icon" :style="{ background: getTypeConfig(item.cultivateType).color }">
            <component :is="getTypeConfig(item.cultivateType).icon" :size="24" />
          </div>
          <!-- 标题 -->
          <div class="card-title">{{ item.title }}</div>
          <!-- 状态 -->
          <div class="card-status">
            <CheckCircle2 v-if="item.done" :size="22" class="status-done" />
            <Circle v-else :size="22" class="status-pending" />
          </div>
        </div>
      </div>
    </template>

    <!-- 空状态 -->
    <div v-else class="empty-state">
      <span class="empty-text">今日暂无打卡任务</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { CheckCircle2, Circle, Dumbbell, Hammer, Brain } from 'lucide-vue-next';
import { getCheckInDailyListAPI, changeCheckedAPI } from '@/api/trajectory/check-in/checkInApi.ts';
import { initTodayCheckInList } from '@/core/data/db/check-in-daily-repository';
import { getCurrentDate } from '@/core/utils/dateUtils';
import type { CheckInDaily } from '@/api/trajectory/check-in/checkInData.ts';

// 类型配置（与 CheckInPage 保持一致）
const typeOptions = [
  { label: '炼体', value: 1, key: 'PHYSICAL', icon: Dumbbell, color: '#4CAF50' },
  { label: '炼技', value: 2, key: 'SKILL', icon: Hammer, color: '#2196F3' },
  { label: '炼神', value: 3, key: 'SPIRITUAL', icon: Brain, color: '#9C27B0' }
];

const getTypeConfig = (type: number | string | null | undefined) => {
  return typeOptions.find(t => t.value === type || t.key === type) || typeOptions[0];
};

// 数据
const checkInList = ref<CheckInDaily[]>([]);
const loading = ref(false);

// 已完成数量
const doneCount = computed(() => checkInList.value.filter(item => item.done).length);

// 进度百分比
const progressPercent = computed(() => {
  if (checkInList.value.length === 0) return 0;
  return Math.round((doneCount.value / checkInList.value.length) * 100);
});

// 加载今日打卡（与 CheckInPage 逻辑一致）
const loadCheckInList = async () => {
  try {
    loading.value = true;
    const today = getCurrentDate();

    // 先初始化今日打卡列表（根据打卡设置生成今日数据）
    await initTodayCheckInList(today);

    const response = await getCheckInDailyListAPI({
      beginTime: today,
      endTime: today
    });
    if (response.code === 200 && response.data) {
      // 只显示 enabled=true 的记录
      checkInList.value = response.data.filter(item => item.enabled);
    }
  } catch (error) {
    console.error('加载打卡列表失败:', error);
  } finally {
    loading.value = false;
  }
};

// 切换打卡状态
const toggleCheckIn = async (item: CheckInDaily) => {
  if (!item.id) return;
  
  const originalDone = item.done;
  item.done = !item.done;
  
  try {
    await changeCheckedAPI({
      id: item.id,
      done: item.done
    });
  } catch (error) {
    item.done = originalDone;
    console.error('切换打卡状态失败:', error);
  }
};

onMounted(() => {
  loadCheckInList();
});
</script>

<style scoped>
.checkin-overview {
  width: 100%;
  overflow: hidden;
}

/* 进度条区域 */
.progress-section {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.progress-bar {
  flex: 1;
  height: 8px;
  background: var(--color-bg-secondary);
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #4CAF50, #81C784);
  border-radius: 4px;
  transition: width 0.3s ease;
}

.progress-text {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.checkin-list {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  padding-bottom: 8px;
  scroll-behavior: smooth;
  -webkit-overflow-scrolling: touch;
}

/* 隐藏滚动条但保持滚动功能 */
.checkin-list::-webkit-scrollbar {
  height: 4px;
}

.checkin-list::-webkit-scrollbar-track {
  background: transparent;
}

.checkin-list::-webkit-scrollbar-thumb {
  background: var(--color-border);
  border-radius: 2px;
}

.checkin-list::-webkit-scrollbar-thumb:hover {
  background: var(--color-text-tertiary);
}

/* 竖向卡片 */
.checkin-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 16px 14px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
  width: 90px;
  min-height: 120px;
}

.checkin-card:hover {
  border-color: var(--color-primary);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  transform: translateY(-2px);
}

.checkin-card.done {
  opacity: 0.6;
}

.checkin-card.done .card-title {
  text-decoration: line-through;
  color: var(--color-text-tertiary);
}

.card-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}

.card-title {
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-primary);
  text-align: center;
  line-height: 1.3;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-all;
  flex: 1;
}

.card-status {
  flex-shrink: 0;
}

.status-done {
  color: #4CAF50;
}

.status-pending {
  color: var(--color-text-tertiary);
}

.loading-state,
.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 120px;
  color: var(--color-text-tertiary);
  font-size: 14px;
}
</style>


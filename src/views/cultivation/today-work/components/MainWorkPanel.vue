<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { Settings, CheckCircle2, Dumbbell, Hammer, Brain } from 'lucide-vue-next';
import { getCheckInDailyListAPI, changeCheckedAPI } from '@/api/trajectory/check-in/checkInApi';
import type { CheckInDaily } from '@/api/trajectory/check-in/checkInData';
import { successMessage, errorMessage } from '@/core/utils/messageUtils';
import { effectService } from '@/core/services/effectService';
import { initTodayCheckInList } from '@/core/data/db/check-in-daily-repository';

const router = useRouter();

// 数据状态
const checkInList = ref<CheckInDaily[]>([]);
const isLoading = ref(false);

// 类型配置
const typeOptions = [
  { label: '炼体', value: 1, key: 'PHYSICAL', icon: Dumbbell, color: '#4CAF50', lightColor: '#E8F5E9' },
  { label: '炼技', value: 2, key: 'SKILL', icon: Hammer, color: '#2196F3', lightColor: '#E3F2FD' },
  { label: '炼神', value: 3, key: 'SPIRITUAL', icon: Brain, color: '#9C27B0', lightColor: '#F3E5F5' }
];

const getTypeConfig = (type: number | string | null | undefined) => {
  return typeOptions.find(t => t.value === type || t.key === type) || typeOptions[0];
};

const getCardBackStyle = (type: number | null | undefined) => {
  const config = getTypeConfig(type);
  return {
    background: `linear-gradient(135deg, ${config.color} 0%, ${config.color}cc 100%)`
  };
};

// 统计
const doneCount = computed(() => checkInList.value.filter(item => item.done).length);
const totalCount = computed(() => checkInList.value.length);
const progressPercent = computed(() => totalCount.value > 0 ? Math.round(doneCount.value / totalCount.value * 100) : 0);

// 加载今日打卡列表
const loadCheckInList = async () => {
  try {
    isLoading.value = true;
    const today = new Date().toISOString().split('T')[0];

    // 先初始化今日打卡列表
    await initTodayCheckInList(today);

    // 加载今日打卡列表
    const response = await getCheckInDailyListAPI({
      beginTime: today,
      endTime: today
    });
    // 只显示 enabled=true 的记录
    checkInList.value = response.data.filter(item => item.enabled);
  } catch (error) {
    console.error('加载打卡列表失败:', error);
  } finally {
    isLoading.value = false;
  }
};

// 切换打卡状态
const toggleCheckIn = async (item: CheckInDaily) => {
  if (!item.id) return;
  
  const originalDone = item.done;
  
  // 乐观更新
  item.done = !item.done;

  // 检查是否全部完成
  if (item.done && doneCount.value === totalCount.value) {
    effectService.megaCelebrate();
  }
  
  try {
    const response = await changeCheckedAPI({
      id: item.id,
      done: item.done
    });
    
    if (response.code === 200) {
      successMessage(item.done ? '打卡成功' : '已取消打卡');
    } else {
      item.done = originalDone;
      errorMessage('操作失败');
    }
  } catch (error) {
    item.done = originalDone;
    console.error('切换打卡状态失败:', error);
    errorMessage('操作失败');
  }
};

// 跳转到设置页面
const goToSettings = () => {
  router.push('/cultivation/check-in-settings');
};

onMounted(() => {
  loadCheckInList();
});
</script>

<template>
  <div class="main-work-panel">
    <!-- 区域标题 -->
    <div class="section-header">
      <div class="section-title-row">
        <h2 class="section-title">主线</h2>
      </div>
      <button class="settings-btn" @click="goToSettings" title="打卡设置">
        <Settings :size="16" />
      </button>
    </div>

    <!-- 能量进度条 -->
    <div class="energy-card">
      <div class="energy-info">
        <span class="energy-label">⚡ 今日能量</span>
        <span class="energy-value">{{ progressPercent }}%</span>
      </div>
      <div class="progress-track">
        <div 
          class="progress-fill" 
          :style="{ width: `${progressPercent}%` }"
        >
          <div class="progress-glare"></div>
        </div>
      </div>
      <div class="energy-stats">
        <span>{{ doneCount }} / {{ totalCount }} 已完成</span>
      </div>
    </div>

    <!-- 打卡列表 -->
    <div class="checkin-section">
      <div v-if="isLoading" class="loading-state">
        加载中...
      </div>

      <div v-else-if="checkInList.length === 0" class="empty-state">
        <p>今日暂无打卡任务</p>
        <button class="add-btn" @click="goToSettings">去添加打卡项目</button>
      </div>

      <div v-else class="checkin-grid">
        <div
          v-for="item in checkInList"
          :key="item.id"
          class="card-container"
          @dblclick="toggleCheckIn(item)"
          :title="item.done ? '双击取消打卡' : '双击打卡'"
        >
          <div class="card-flipper" :class="{ flipped: item.done }">
            <!-- 正面 (未打卡) -->
            <div 
              class="card-face card-front"
              :style="{ 
                background: getTypeConfig(item.cultivateType).lightColor,
                color: getTypeConfig(item.cultivateType).color 
              }"
            >
              <h3 
                class="card-title"
                :style="{ color: getTypeConfig(item.cultivateType).color }"
              >{{ item.title }}</h3>
            </div>

            <!-- 背面 (已打卡) -->
            <div 
              class="card-face card-back"
              :style="getCardBackStyle(item.cultivateType)"
            >
              <div class="success-icon-wrapper">
                <CheckCircle2 :size="32" color="white" />
              </div>
              <h3 class="card-title text-white">{{ item.title }}</h3>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.main-work-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 区域标题 */
.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 56px;
}

.section-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-icon {
  font-size: 18px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.settings-btn {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid var(--color-border);
  background: var(--color-bg-secondary);
  color: var(--color-text-tertiary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.settings-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

/* 能量进度条 */
.energy-card {
  background: var(--color-bg-secondary);
  border-radius: 14px;
  padding: 18px 20px;
  border: 1px solid var(--color-border);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.energy-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.energy-label {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.energy-value {
  font-size: 20px;
  font-weight: 800;
  color: #4CAF50;
  font-variant-numeric: tabular-nums;
}

.progress-track {
  width: 100%;
  height: 20px;
  background: rgba(0, 0, 0, 0.06);
  border-radius: 10px;
  overflow: hidden;
  position: relative;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #4CAF50, #8BC34A, #4CAF50);
  background-size: 200% 100%;
  border-radius: 10px;
  position: relative;
  transition: width 0.5s cubic-bezier(0.4, 0.0, 0.2, 1);
  animation: energyFlow 2s linear infinite;
  box-shadow: 0 0 8px rgba(76, 175, 80, 0.4);
}

@keyframes energyFlow {
  0% { background-position: 100% 0; }
  100% { background-position: -100% 0; }
}

.progress-glare {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(255, 255, 255, 0.3) 50%,
    transparent 100%
  );
  transform: skewX(-20deg) translateX(-150%);
  animation: glareMove 3s ease-in-out infinite;
}

@keyframes glareMove {
  0% { transform: skewX(-20deg) translateX(-150%); }
  20% { transform: skewX(-20deg) translateX(150%); }
  100% { transform: skewX(-20deg) translateX(150%); }
}

.energy-stats {
  margin-top: 8px;
  font-size: 12px;
  color: var(--color-text-tertiary);
  text-align: right;
}

/* ========== 卡片网格布局 ========== */
.checkin-section {
  flex: 1;
}

.checkin-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
  gap: 16px;
  padding-bottom: 24px;
}

/* 3D 翻转容器 */
.card-container {
  aspect-ratio: 3/4; /* 竖向矩形比例 */
  perspective: 1000px; /* 3D 透视 */
  cursor: pointer;
}

.card-flipper {
  position: relative;
  width: 100%;
  height: 100%;
  transition: transform 0.6s cubic-bezier(0.4, 0.0, 0.2, 1);
  transform-style: preserve-3d;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05); /* 默认阴影 */
}

.card-container:hover .card-flipper {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12); /* 悬停阴影加深 */
}

/* 翻转状态 */
.card-flipper.flipped {
  transform: rotateY(180deg);
}

/* 卡片正反面公共样式 */
.card-face {
  position: absolute;
  width: 100%;
  height: 100%;
  backface-visibility: hidden; /* 隐藏背面 */
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 16px;
  text-align: center;
  border: 1px solid transparent; 
}

/* ========== 正面 (未打卡) ========== */
.card-front {
  background: var(--color-bg-secondary);
  color: white; 
}

.card-title {
  font-size: 14px; 
  font-weight: 600;
  margin: 0;
  color: white; 
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.4;
}

/* ========== 背面 (已打卡) ========== */
.card-back {
  transform: rotateY(180deg); 
  color: white;
  border: none; 
}

.success-icon-wrapper {
  background: rgba(255, 255, 255, 0.2);
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
  backdrop-filter: blur(4px);
}

.text-white {
  color: white !important;
}

/* 状态 */
.loading-state,
.empty-state {
  text-align: center;
  padding: 40px 20px;
  color: var(--color-text-tertiary);
  font-size: 14px;
}

.empty-state p {
  margin: 0 0 12px 0;
}

.add-btn {
  padding: 8px 16px;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  transition: background 0.2s;
}

.add-btn:hover {
  background: var(--color-primary-hover);
}
</style>

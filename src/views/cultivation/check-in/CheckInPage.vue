<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { Settings, CheckCircle2, Circle, Dumbbell, Hammer, Brain } from 'lucide-vue-next';
import { getCheckInDailyListAPI, changeCheckedAPI } from '@/api/trajectory/check-in/checkInApi';
import type { CheckInDaily } from '@/api/trajectory/check-in/checkInData';
import { successMessage, errorMessage } from '@/core/utils/messageUtils';
import { effectService } from '@/core/services/effectService';
import { initTodayCheckInList } from '@/core/data/db/check-in-daily-repository';
import { getCurrentDate } from '@/core/utils/dateUtils';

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

// 今日日期
const todayStr = computed(() => {
  const today = new Date();
  return `${today.getFullYear()}年${today.getMonth() + 1}月${today.getDate()}日`;
});

// 统计
const doneCount = computed(() => checkInList.value.filter(item => item.done).length);
const totalCount = computed(() => checkInList.value.length);

// 加载今日打卡列表
const loadCheckInList = async () => {
  try {
    isLoading.value = true;
    const today = getCurrentDate();

    // 先初始化今日打卡列表（根据打卡设置生成今日数据）
    await initTodayCheckInList(today);

    // 然后加载今日打卡列表（使用 beginTime 和 endTime 来指定今天）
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

  // 检查是否全部完成（触发庆祝特效）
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
      // 回滚
      item.done = originalDone;
      errorMessage('操作失败');
    }
  } catch (error) {
    // 回滚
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
  <div class="check-in-page">
    <!-- 头部 -->
    <div class="page-header">
      <div class="header-left">
        <h1 class="page-title">今日打卡</h1>
        <span class="date-text">{{ todayStr }}</span>
      </div>
      <button class="settings-btn" @click="goToSettings" title="打卡设置">
        <Settings :size="20" />
      </button>
    </div>

    <!-- 能量充能条 -->
    <div class="energy-bar-container">
      <div class="energy-info">
        <span class="energy-label">今日能量</span>
        <span class="energy-value">{{ totalCount > 0 ? Math.round(doneCount / totalCount * 100) : 0 }}%</span>
      </div>
      <div class="progress-track">
        <div 
          class="progress-fill" 
          :style="{ width: `${totalCount > 0 ? (doneCount / totalCount * 100) : 0}%` }"
        >
          <div class="progress-glare"></div>
        </div>
      </div>
    </div>

    <!-- 打卡列表 (卡片网格) -->
    <div class="check-in-grid">
      <div v-if="isLoading" class="loading-state">
        加载中...
      </div>

      <div v-else-if="checkInList.length === 0" class="empty-state">
        <p>今日暂无打卡任务</p>
        <button class="add-btn" @click="goToSettings">
          去添加打卡项目
        </button>
      </div>

      <!-- 卡片列表 -->
      <div
        v-for="item in checkInList"
        :key="item.id"
        class="card-container"
        @dblclick="toggleCheckIn(item)"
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
            <!-- 图标组件已移除 -->
            <h3 
              class="card-title"
              :style="{ color: getTypeConfig(item.cultivateType).color }"
            >{{ item.title }}</h3>
            <!-- 内容描述已移除 -->
          </div>

          <!-- 背面 (已打卡) -->
          <div 
            class="card-face card-back"
            :style="getCardBackStyle(item.cultivateType)"
          >
            <div class="success-icon-wrapper">
              <CheckCircle2 :size="48" color="white" />
            </div>
            <h3 class="card-title text-white">{{ item.title }}</h3>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.check-in-page {
  height: 100%;
  padding: 24px;
  background: var(--color-bg-primary);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  align-items: center; /* 居中内容 */
}

.page-header, .energy-bar-container, .check-in-grid {
  width: 100%;
  max-width: 1200px; /* 限制最大宽度 */
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.header-left {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.date-text {
  font-size: 14px;
  color: var(--color-text-tertiary);
}

.settings-btn {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  border: 1px solid var(--color-border);
  background: var(--color-bg-secondary);
  color: var(--color-text-secondary);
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

/* 能量充能条 */
.energy-bar-container {
  background: var(--color-bg-secondary);
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 32px;
  border: 1px solid var(--color-border);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
}

.energy-info {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 12px;
}

.energy-label {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
  display: flex;
  align-items: center;
  gap: 8px;
}

.energy-label::before {
  content: '⚡'; /* 闪电图标 */
  color: #FFC107;
}

.energy-value {
  font-size: 24px;
  font-weight: 800;
  color: #4CAF50;
  font-family: monospace; /* 科技感字体 */
}

.progress-track {
  width: 100%;
  height: 24px;
  background: rgba(0, 0, 0, 0.1);
  border-radius: 12px;
  overflow: hidden;
  position: relative;
  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.1);
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #4CAF50, #8BC34A, #4CAF50);
  background-size: 200% 100%;
  border-radius: 12px;
  position: relative;
  width: 0%; /* 动态控制 */
  transition: width 0.5s cubic-bezier(0.4, 0.0, 0.2, 1);
  animation: energyFlow 2s linear infinite;
  box-shadow: 0 0 10px rgba(76, 175, 80, 0.5); /* 发光效果 */
}

/* 能量流动动画 */
@keyframes energyFlow {
  0% { background-position: 100% 0; }
  100% { background-position: -100% 0; }
}

/* 扫过的高光 */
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
  20% { transform: skewX(-20deg) translateX(150%); } /* 快速扫过 */
  100% { transform: skewX(-20deg) translateX(150%); } /* 停顿 */
}

/* ========== 卡片网格布局 ========== */
.check-in-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 20px;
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
  border-radius: 16px;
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
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  text-align: center;
  border: 1px solid transparent; /* 边框设置为透明，因为有背景色 */
}

/* ========== 正面 (未打卡) ========== */
.card-front {
  background: var(--color-bg-secondary);
  color: white; /* 默认白色文字 */
}

/* 移除 .card-icon 相关样式 */

.card-title {
  font-size: 16px; /* 稍微缩小 */
  font-weight: 600;
  margin: 0 0 8px 0;
  color: white; /* 强制白色 */
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-desc {
  font-size: 12px; /* 稍微缩小 */
  color: rgba(255, 255, 255, 0.8); /* 半透明白色 */
  margin: 0 0 16px 0;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.5;
}

.card-hint {
  margin-top: auto;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  opacity: 0.6;
}

/* ========== 背面 (已打卡) ========== */
.card-back {
  transform: rotateY(180deg); /* 初始旋转180度，使其在背面 */
  color: white;
  border: none; /* 背面无边框，全彩 */
}

.success-icon-wrapper {
  background: rgba(255, 255, 255, 0.2);
  width: 80px;
  height: 80px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
  backdrop-filter: blur(4px);
}

.text-white {
  color: white !important;
}

.text-white-80 {
  color: rgba(255, 255, 255, 0.8) !important;
}

.text-white-50 {
  color: rgba(255, 255, 255, 0.6) !important;
}


.success-tag {
  background: rgba(255, 255, 255, 0.2);
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 500;
  margin-bottom: 8px;
}

/* 状态 */
.loading-state,
.empty-state {
  grid-column: 1 / -1;
  text-align: center;
  padding: 60px 20px;
  color: var(--color-text-tertiary);
}

.empty-state p {
  margin: 0 0 16px 0;
}

.add-btn {
  padding: 10px 20px;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  transition: background 0.2s;
}

.add-btn:hover {
  background: var(--color-primary-hover);
}
</style>

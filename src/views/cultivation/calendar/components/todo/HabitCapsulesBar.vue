<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { Dumbbell, Hammer, Brain, Check } from 'lucide-vue-next';
import type { CheckInDaily } from '@/api/trajectory/check-in/checkInData';

const router = useRouter();

const props = defineProps<{
  habits: CheckInDaily[];
}>();

const emit = defineEmits<{
  toggle: [id: string];
}>();

// 图标映射（根据打卡类型）
const getHabitIcon = (type?: number) => {
  const iconMap: Record<number, string> = {
    1: 'lian-ti',   // 炼体
    2: 'lian-shu',  // 炼书
    3: 'lian-shen', // 炼神
  };
  return iconMap[type || 1] || 'lian-ti';
};

// 切换打卡状态
const handleToggle = (habit: CheckInDaily) => {
  if (!habit.id) return;
  emit('toggle', habit.id);
};

// 计算完成数量
const completedCount = computed(() => props.habits.filter(h => h.done).length);

// 导航到设置页面
const goToSettings = () => {
  router.push('/cultivation/check-in-settings');
};
</script>

<template>
  <div class="checkin-section styled-wrapper">
    <!-- 标题区域 -->
    <div class="checkin-header">
      <div class="header-left">
        <h3>今日打卡</h3>
        <span v-if="habits.length > 0" class="progress-text">{{ completedCount }}/{{ habits.length }}</span>
        <span v-else class="empty-text">暂无打卡</span>
      </div>
      <a class="settings-link" @click="goToSettings">设置</a>
    </div>

    <!-- 卡片列表 -->
    <div class="checkin-list-wrapper" v-if="habits.length > 0">
      <div class="checkin-list">
        <div
          v-for="habit in habits"
          :key="habit.id"
          class="checkin-card"
          :class="{ 'completed': habit.done }"
          @click="handleToggle(habit)"
        >
          <!-- 图标 -->
          <div class="card-icon" :class="getHabitIcon(habit.checkInType)">
            <Dumbbell v-if="getHabitIcon(habit.checkInType) === 'lian-ti'" :size="14" />
            <Hammer v-if="getHabitIcon(habit.checkInType) === 'lian-shu'" :size="14" />
            <Brain v-if="getHabitIcon(habit.checkInType) === 'lian-shen'" :size="14" />
          </div>

          <!-- 文本内容 -->
          <div class="card-content">
            <span class="card-title">{{ habit.title }}</span>
          </div>

          <!-- 完成标记 -->
          <div class="check-mark" v-if="habit.done">
            <Check :size="12" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 与输入框一致的样式包装器 */
.styled-wrapper {
  background: white;
  border: 1px solid #E5E7EB;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.02);
  transition: all 0.2s;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 185px; /* 固定最小高度，与输入框保持一致 */
  max-height: 185px; /* 固定最大高度 */
}

/* 打卡区域容器 */
.checkin-section {
  width: 100%;
  box-sizing: border-box;
  height: 100%;
  display: flex;
  flex-direction: column;
}

/* 标题区域 - 类似输入框的底部工具栏 */
.checkin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  border-bottom: 1px solid #F3F4F6;
  height: 40px; /* 固定高度 */
  flex-shrink: 0;
  box-sizing: border-box;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.checkin-header h3 {
  font-size: 13px;
  font-weight: 600;
  margin: 0;
  color: #374151;
}

.progress-text {
  font-size: 12px;
  color: #6B7280;
  font-weight: 500;
}

.empty-text {
  font-size: 12px;
  color: #9CA3AF;
}

/* 设置链接 */
.settings-link {
  font-size: 12px;
  color: #9CA3AF;
  cursor: pointer;
  text-decoration: none;
  transition: color 0.2s ease;
}

.settings-link:hover {
  color: #6B7280;
}

/* 卡片滚动区域 */
.checkin-list-wrapper {
  flex: 1; /* 占据剩余空间 */
  padding: 8px 16px;
  overflow-x: auto;
  overflow-y: hidden; /* 垂直方向不滚动 */
  scrollbar-width: none;
  -ms-overflow-style: none;
  display: flex;
  align-items: center; /* 垂直居中 */
}

.checkin-list-wrapper::-webkit-scrollbar {
  display: none;
}

/* 卡片列表 */
.checkin-list {
  display: flex;
  gap: 8px;
}

/* 打卡卡片 - 小巧紧凑的设计 */
.checkin-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  background: #F9FAFB;
  border: 1px solid #E5E7EB;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;
  flex-shrink: 0;
  height: 32px;
  box-sizing: border-box;
}

.checkin-card:hover {
  background: #F3F4F6;
  border-color: #D1D5DB;
}

.checkin-card.completed {
  background: #ECFDF5;
  border-color: #10B981;
}

.checkin-card.completed:hover {
  background: #D1FAE5;
}

/* 图标 */
.card-icon {
  width: 20px;
  height: 20px;
  border-radius: 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
  transition: all 0.2s ease;
}

.card-icon.lian-ti { background: #10B981; }
.card-icon.lian-shu { background: #3B82F6; }
.card-icon.lian-shen { background: #8B5CF6; }

.checkin-card.completed .card-icon {
  background: white;
}

.checkin-card.completed .card-icon.lian-ti { color: #10B981; }
.checkin-card.completed .card-icon.lian-shu { color: #3B82F6; }
.checkin-card.completed .card-icon.lian-shen { color: #8B5CF6; }

/* 卡片内容 */
.card-content {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
}

.card-title {
  font-size: 13px;
  font-weight: 500;
  color: #374151;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.checkin-card.completed .card-title {
  color: #059669;
}

/* 完成标记 */
.check-mark {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #10B981;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

/* 响应式 */
@media (max-width: 768px) {
  .checkin-header {
    padding: 8px 12px;
  }

  .checkin-list-wrapper {
    padding: 8px 12px;
  }
}
</style>

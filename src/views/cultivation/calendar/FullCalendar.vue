<template>
  <div class="full-calendar">
    <!-- 1200px 居中容器 -->
    <div class="container">
      <!-- 右上角闪念按钮（在内容区外部） -->
      <div class="top-bar">
        <router-link to="/cultivation/flash" class="nav-tab">
          <Zap :size="16" />
          闪念
        </router-link>
      </div>

      <!-- 大日历 -->
      <div class="calendar-wrapper">
        <header class="calendar-header">
          <div class="month-nav">
            <button class="nav-arrow" @click="changeMonth(-1)">
              <ChevronLeft :size="20" />
            </button>
            <h2 class="month-title">{{ currentYear }}年{{ currentMonth }}月</h2>
            <button class="nav-arrow" @click="changeMonth(1)">
              <ChevronRight :size="20" />
            </button>
          </div>
          <button class="today-btn" @click="goToToday">今天</button>
        </header>

        <MonthCalendar
          :year="currentYear"
          :month="currentMonth"
          :tasks="calendarTasks"
          @dayClick="handleDayClick"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { Zap, ChevronLeft, ChevronRight } from 'lucide-vue-next';
import MonthCalendar from './components/MonthCalendar.vue';
import { getFlashListAPI } from '@/api/trajectory/flash/flashApi';
import type { Flash } from '@/api/trajectory/flash/flashData';

const router = useRouter();

// 当前日期
const today = new Date();
const currentYear = ref(today.getFullYear());
const currentMonth = ref(today.getMonth() + 1);

// 数据
const allFlashes = ref<Flash[]>([]);

// 转换为日历任务格式
const calendarTasks = computed(() => {
  return allFlashes.value.map(flash => {
    let taskDate: Date;
    if (flash.flashType === 2 && flash.todoDate) {
      const parts = flash.todoDate.split('-');
      taskDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    } else {
      taskDate = flash.createTime ? new Date(flash.createTime) : new Date();
    }

    return {
      id: flash.id || '',
      title: flash.content || '',
      description: flash.content || '',
      type: flash.flashType === 2 ? ('todo' as const) : ('flash' as const),
      date: taskDate,
      completed: flash.done || false,
      importance: flash.todoImportance || 3,
      createdAt: flash.createTime ? new Date(flash.createTime) : new Date(),
      flashType: flash.flashType,
    };
  });
});

// 加载数据
const loadFlashes = async () => {
  try {
    const res = await getFlashListAPI({});
    if (res.code === 200) {
      allFlashes.value = res.data || [];
    }
  } catch (error) {
    console.error('加载失败:', error);
  }
};

// 切换月份
const changeMonth = (delta: number) => {
  let newMonth = currentMonth.value + delta;
  let newYear = currentYear.value;

  if (newMonth > 12) {
    newMonth = 1;
    newYear++;
  } else if (newMonth < 1) {
    newMonth = 12;
    newYear--;
  }

  currentMonth.value = newMonth;
  currentYear.value = newYear;
};

// 返回今天
const goToToday = () => {
  const today = new Date();
  currentYear.value = today.getFullYear();
  currentMonth.value = today.getMonth() + 1;
};

// 点击日期
const handleDayClick = (date: Date) => {
  const dateStr = date.toISOString().split('T')[0];
  router.push(`/cultivation/flash/day/${dateStr}`);
};

onMounted(() => {
  loadFlashes();
});
</script>

<style scoped>
.full-calendar {
  min-height: 100vh;
  background: #f8f9fa;
  padding: 24px 0;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
}

/* 顶部栏 */
.top-bar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 16px;
}

/* 右上角按钮 */
.nav-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 13px;
  color: #666;
  text-decoration: none;
  transition: all 0.2s;
}

.nav-tab:hover {
  background: #f5f5f5;
  border-color: #ccc;
  color: #333;
}

/* 日历容器 */
.calendar-wrapper {
  background: white;
  border-radius: 12px;
  padding: 32px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

/* 顶部导航 */
.calendar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
}

.month-nav {
  display: flex;
  align-items: center;
  gap: 16px;
  flex: 1;
  justify-content: center;
}

.month-title {
  font-size: 24px;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0;
  min-width: 200px;
  text-align: center;
}

.nav-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: none;
  background: white;
  border-radius: 8px;
  color: #666;
  cursor: pointer;
  transition: all 0.2s;
}

.nav-arrow:hover {
  background: #f5f5f5;
  color: #333;
}

.today-btn {
  padding: 8px 16px;
  background: #FF9800;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.today-btn:hover {
  background: #F57C00;
}



/* 响应式 */
@media (max-width: 1200px) {
  .container {
    max-width: 100%;
  }
}

@media (max-width: 768px) {
  .calendar-header {
    flex-direction: column;
    gap: 16px;
    align-items: flex-start;
  }

  .month-nav {
    width: 100%;
    justify-content: center;
  }

  .calendar-wrapper {
    padding: 20px;
  }
}
</style>

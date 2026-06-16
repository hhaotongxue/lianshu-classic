<template>
  <div class="month-calendar">
    <!-- 星期标题行 -->
    <div class="weekday-header">
      <div class="weekday" v-for="day in weekDays" :key="day">{{ day }}</div>
    </div>
    
    <!-- 日历网格 -->
    <div class="calendar-grid">
      <CalendarDayCell
        v-for="day in calendarDays"
        :key="day.date.toISOString()"
        :date="day.date"
        :dayNum="day.dayNum"
        :isToday="day.isToday"
        :isCurrentMonth="day.isCurrentMonth"
        :tasks="getTasksForDate(day.date)"
        :maxVisible="3"
        @click="handleDayClick"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import CalendarDayCell from './CalendarDayCell.vue';

interface CalendarTask {
  id: number | string;
  title: string;
  description: string;
  type: 'lian-ti' | 'lian-shu' | 'lian-shen' | 'todo' | 'flash';
  date: Date;
  completed: boolean;
  importance: number;
  flashType?: number; // 1=闪念, 2=待办
}

interface DayData {
  date: Date;
  dayNum: number;
  isToday: boolean;
  isCurrentMonth: boolean;
}

const props = defineProps<{
  year: number;
  month: number; // 1-12
  tasks: CalendarTask[];
}>();

const emit = defineEmits<{
  dayClick: [date: Date];
}>();

const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

// 生成日历网格数据（包含上月末尾和下月开头的日期）
const calendarDays = computed<DayData[]>(() => {
  const year = props.year;
  const month = props.month - 1; // JavaScript月份从0开始
  
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
  
  // 当月第一天和最后一天
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  
  // 第一天是星期几（0-6）
  const startDayOfWeek = firstDayOfMonth.getDay();
  
  // 当月天数
  const daysInMonth = lastDayOfMonth.getDate();
  
  // 上月最后几天
  const prevMonthLastDay = new Date(year, month, 0).getDate();
  
  const days: DayData[] = [];
  
  // 添加上月的日期（填充到周日开始）
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const dayNum = prevMonthLastDay - i;
    const date = new Date(year, month - 1, dayNum);
    days.push({
      date,
      dayNum,
      isToday: false,
      isCurrentMonth: false
    });
  }
  
  // 添加当月的日期
  for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
    const date = new Date(year, month, dayNum);
    const dateStr = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    days.push({
      date,
      dayNum,
      isToday: dateStr === todayStr,
      isCurrentMonth: true
    });
  }
  
  // 添加下月的日期（填充到42个格子，即6行）
  const remaining = 42 - days.length;
  for (let dayNum = 1; dayNum <= remaining; dayNum++) {
    const date = new Date(year, month + 1, dayNum);
    days.push({
      date,
      dayNum,
      isToday: false,
      isCurrentMonth: false
    });
  }
  
  return days;
});

// 根据日期获取任务
const getTasksForDate = (date: Date): CalendarTask[] => {
  const dateStr = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  return props.tasks.filter(task => {
    const taskDate = new Date(task.date);
    const taskDateStr = `${taskDate.getFullYear()}-${taskDate.getMonth()}-${taskDate.getDate()}`;
    return taskDateStr === dateStr;
  });
};

const handleDayClick = (date: Date) => {
  emit('dayClick', date);
};
</script>

<style scoped>
.month-calendar {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.weekday-header {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 8px;
}

.weekday {
  text-align: center;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-tertiary);
  padding: 8px 0;
}

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 8px;
}
</style>

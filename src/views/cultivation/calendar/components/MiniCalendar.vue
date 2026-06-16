<template>
  <div class="mini-calendar">
    <!-- Header -->
    <div class="calendar-header">
      <button class="nav-btn" @click="changeMonth(-1)">
        <component :is="ChevronLeft" :size="16" />
      </button>
      <span class="current-date">{{ year }}年{{ month }}月</span>
      <button class="nav-btn" @click="changeMonth(1)">
        <component :is="ChevronRight" :size="16" />
      </button>
    </div>

    <!-- Weekdays -->
    <div class="weekdays">
      <span v-for="day in weekDays" :key="day" class="weekday">{{ day }}</span>
    </div>

    <!-- Days -->
    <div class="days-grid">
      <!-- Empty cells for start of month -->
      <div 
        v-for="n in startDayOfWeek" 
        :key="`empty-${n}`" 
        class="day-cell empty"
      ></div>
      
      <!-- Days -->
      <div 
        v-for="day in daysInMonth" 
        :key="day" 
        class="day-cell"
        :class="{
          'today': isToday(day),
          'selected': isSelected(day)
        }"
        @click="selectDay(day)"
      >
        {{ day }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';

const props = defineProps<{
  modelValue?: Date;
}>();

const emit = defineEmits(['update:modelValue']);

const now = new Date();
const year = ref(now.getFullYear());
const month = ref(now.getMonth() + 1);

const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

const daysInMonth = computed(() => {
  return new Date(year.value, month.value, 0).getDate();
});

const startDayOfWeek = computed(() => {
  return new Date(year.value, month.value - 1, 1).getDay();
});

const changeMonth = (delta: number) => {
  let newMonth = month.value + delta;
  let newYear = year.value;
  
  if (newMonth > 12) {
    newMonth = 1;
    newYear++;
  } else if (newMonth < 1) {
    newMonth = 12;
    newYear--;
  }
  
  month.value = newMonth;
  year.value = newYear;
};

const isToday = (day: number) => {
  const d = new Date();
  return d.getFullYear() === year.value && 
         d.getMonth() + 1 === month.value && 
         d.getDate() === day;
};

const isSelected = (day: number) => {
  if (!props.modelValue) return false;
  return props.modelValue.getFullYear() === year.value && 
         props.modelValue.getMonth() + 1 === month.value && 
         props.modelValue.getDate() === day;
};

const selectDay = (day: number) => {
  const date = new Date(year.value, month.value - 1, day);
  emit('update:modelValue', date);
};
</script>

<style scoped>
.mini-calendar {
  width: 100%;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  user-select: none;
}

.calendar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding: 0 4px;
}

.current-date {
  font-size: 14px;
  font-weight: 600;
  color: #333;
}

.nav-btn {
  border: none;
  background: transparent;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  color: #999;
  display: flex;
  align-items: center;
}

.nav-btn:hover {
  background: #f5f5f5;
  color: #333;
}

.weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  margin-bottom: 8px;
}

.weekday {
  text-align: center;
  font-size: 12px;
  color: #999;
}

.days-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  row-gap: 8px;
}

.day-cell {
  aspect-ratio: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  color: #333;
  cursor: pointer;
  border-radius: 50%;
  position: relative;
}

.day-cell:hover {
  background: #f5f5f5;
}

.day-cell.today {
  color: #3B82F6;
  font-weight: 600;
}

.day-cell.selected {
  background: #3B82F6;
  color: white;
}

.day-cell.today.selected {
  background: #3B82F6;
  color: white;
}
</style>

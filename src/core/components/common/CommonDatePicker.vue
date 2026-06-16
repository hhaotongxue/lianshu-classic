<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Calendar, X } from 'lucide-vue-next';

const props = defineProps<{
  modelValue: string | null; // Format: YYYY-MM-DD
  placeholder?: string;
  minDate?: string;
  maxDate?: string;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: string | null): void;
}>();

// State
const isOpen = ref(false);
const currentDate = ref(new Date()); // The date currently being viewed in the calendar
const containerRef = ref<HTMLElement | null>(null);

// Constants
const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

// Computed
const formattedDate = computed(() => {
  if (!props.modelValue) return '';
  const [year, month, day] = props.modelValue.split('-');
  return `${year}/${month}/${day}`;
});

const currentYear = computed(() => currentDate.value.getFullYear());
const currentMonth = computed(() => currentDate.value.getMonth());

const monthTitle = computed(() => {
  return `${currentYear.value}年${(currentMonth.value + 1).toString().padStart(2, '0')}月`;
});

// Calendar Logic
const daysInMonth = computed(() => {
  const year = currentYear.value;
  const month = currentMonth.value;
  const date = new Date(year, month, 1);
  const days = [];

  // Previous month padding
  const firstDayOfWeek = date.getDay(); // 0-6 (Sun-Sat)
  const prevMonthDate = new Date(year, month, 0);
  const prevMonthDays = prevMonthDate.getDate();

  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    days.push({
      date: new Date(year, month - 1, prevMonthDays - i),
      isCurrentMonth: false
    });
  }

  // Current month days
  const lastDate = new Date(year, month + 1, 0);
  for (let i = 1; i <= lastDate.getDate(); i++) {
    days.push({
      date: new Date(year, month, i),
      isCurrentMonth: true
    });
  }

  // Next month padding
  const remainingCells = 42 - days.length; // 6 rows * 7 cols
  for (let i = 1; i <= remainingCells; i++) {
    days.push({
      date: new Date(year, month + 1, i),
      isCurrentMonth: false
    });
  }

  return days;
  return days;
});

// Popup Positioning
const popupStyle = ref<{ top: string; left: string }>({ top: '0', left: '0' });

const updatePosition = () => {
  if (containerRef.value) {
    const rect = containerRef.value.getBoundingClientRect();
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    
    // Check if bottom overflow
    const viewportHeight = window.innerHeight;
    const popupHeight = 350; // Approximated max height
    const viewportWidth = window.innerWidth;
    const popupWidth = 280; // Approximated max width based on CSS
    
    let top = rect.bottom + 8;
    if (rect.bottom + popupHeight > viewportHeight) {
      // Show above inputs if not enough space below
      top = rect.top - popupHeight - 8;
    }

    let left = rect.left;
    if (left + popupWidth > viewportWidth) {
      // Align to the right edge of the container if it overflows the screen
      left = Math.max(8, rect.right - popupWidth);
    }

    popupStyle.value = {
      top: `${top}px`,
      left: `${left}px`
    };
  }
};

// Methods
const togglePicker = async () => {
  if (!isOpen.value) {
    // Reset view to selected date or today
    const selected = props.modelValue ? new Date(props.modelValue) : new Date();
    currentDate.value = new Date(selected.getFullYear(), selected.getMonth(), 1);
    
    updatePosition();
  }
  isOpen.value = !isOpen.value;
  
  if (isOpen.value) {
    await nextTick();
    updatePosition();
  }
};

const closePicker = () => {
  isOpen.value = false;
};

const prevMonth = () => {
  currentDate.value = new Date(currentYear.value, currentMonth.value - 1, 1);
};

const nextMonth = () => {
  currentDate.value = new Date(currentYear.value, currentMonth.value + 1, 1);
};

const prevYear = () => {
  currentDate.value = new Date(currentYear.value - 1, currentMonth.value, 1);
};

const nextYear = () => {
  currentDate.value = new Date(currentYear.value + 1, currentMonth.value, 1);
};

const selectDate = (date: Date) => {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const dateString = `${year}-${month}-${day}`;
  
  emit('update:modelValue', dateString);
  closePicker();
};

const isSelected = (date: Date) => {
  if (!props.modelValue) return false;
  const target = new Date(props.modelValue);
  return date.getFullYear() === target.getFullYear() &&
         date.getMonth() === target.getMonth() &&
         date.getDate() === target.getDate();
};

const isToday = (date: Date) => {
  const today = new Date();
  return date.getFullYear() === today.getFullYear() &&
         date.getMonth() === today.getMonth() &&
         date.getDate() === today.getDate();
};

const selectToday = () => {
  selectDate(new Date());
};

const clearDate = () => {
  emit('update:modelValue', null);
  closePicker();
};

// Click outside handler
const handleClickOutside = (event: MouseEvent) => {
  if (containerRef.value && !containerRef.value.contains(event.target as Node)) {
     // Check if click is inside the fixed popup (which is now in body)
     const popup = document.querySelector('.calendar-popup-fixed');
     if (popup && popup.contains(event.target as Node)) {
       return;
     }
    closePicker();
  }
};

const handleScroll = () => {
  if (isOpen.value) {
    updatePosition();
  }
};

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
  window.addEventListener('resize', handleScroll);
  window.addEventListener('scroll', handleScroll, true);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
  window.removeEventListener('resize', handleScroll);
  window.removeEventListener('scroll', handleScroll, true);
});
</script>

<template>
  <div class="date-picker-container" ref="containerRef">
    <!-- Input Trigger -->
    <slot name="trigger" :toggle="togglePicker" :isOpen="isOpen" :clear="clearDate">
      <div class="date-input-wrapper" @click="togglePicker" :class="{ active: isOpen }">
        <div v-if="modelValue" class="date-value">{{ formattedDate }}</div>
        <div v-else class="placeholder">{{ placeholder || '选择日期' }}</div>
        <Calendar v-if="!modelValue" class="icon-calendar" :size="16" />
        <button v-else class="btn-clear" @click.stop="clearDate">
          <X :size="14" />
        </button>
      </div>
    </slot>

    <!-- Calendar Popup -->
    <Teleport to="body">
      <transition name="fade-slide">
        <div 
          v-if="isOpen" 
          class="calendar-popup calendar-popup-fixed"
          :style="popupStyle"
        >
        <!-- Header -->
        <div class="calendar-header">
          <span class="month-title">{{ monthTitle }}</span>
          <div class="header-controls">
            <button class="nav-btn" @click="prevYear" title="上一年">
              <ChevronsLeft :size="18" />
            </button>
            <button class="nav-btn" @click="prevMonth" title="上一月">
              <ChevronLeft :size="18" />
            </button>
            <button class="nav-btn" @click="nextMonth" title="下一月">
              <ChevronRight :size="18" />
            </button>
            <button class="nav-btn" @click="nextYear" title="下一年">
              <ChevronsRight :size="18" />
            </button>
          </div>
        </div>

        <!-- Weekdays -->
        <div class="weekdays-grid">
          <div v-for="day in weekDays" :key="day" class="weekday-cell">{{ day }}</div>
        </div>

        <!-- Days -->
        <div class="days-grid">
          <button
            v-for="(dayObj, index) in daysInMonth"
            :key="index"
            class="day-cell"
            :class="{
              'current-month': dayObj.isCurrentMonth,
              'other-month': !dayObj.isCurrentMonth,
              'selected': isSelected(dayObj.date),
              'today': isToday(dayObj.date)
            }"
            @click="selectDate(dayObj.date)"
          >
            {{ dayObj.date.getDate() }}
          </button>
        </div>

        <!-- Footer -->
        <div class="calendar-footer">
          <button class="footer-btn" @click="clearDate">清除</button>
          <button class="footer-btn primary" @click="selectToday">今天</button>
        </div>
      </div>

      </transition>
    </Teleport>
  </div>
</template>

<style scoped>
.date-picker-container {
  position: relative;
  width: 100%;
}

.date-input-wrapper {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 8px 12px; /* Reduced from 0.75rem to match other inputs */
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-bg-card);
  cursor: pointer;
  transition: all 0.2s ease;
  min-height: 38px; /* Reduced from 42px to be closer to 36px inputs but slightly larger foricon */
}

.date-input-wrapper:hover {
  background: var(--color-bg-hover);
}

.date-input-wrapper.active {
  border-color: #4CAF50;
  box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.1);
}

.date-value {
  font-size: 0.95rem;
  color: var(--color-text-primary);
  font-family: inherit;
}

.placeholder {
  font-size: 0.95rem;
  color: var(--color-text-tertiary);
}

.icon-calendar {
  color: var(--color-text-tertiary);
}

.btn-clear {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--color-bg-secondary);
  color: var(--color-text-secondary);
  border: none;
  cursor: pointer;
  padding: 0;
  transition: all 0.2s ease;
}

.btn-clear:hover {
  background: var(--color-text-tertiary);
  color: white;
}

/* Calendar Popup */
.calendar-popup {
  position: fixed; /* Changed from absolute to fixed */
  /* top and left are set via style binding */
  width: 280px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  z-index: 9999; /* High z-index to stay on top */
  padding: 16px;
  user-select: none;
}

.calendar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.month-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.header-controls {
  display: flex;
  gap: 4px;
}

.nav-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s ease;
}

.nav-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

/* Grids */
.weekdays-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  margin-bottom: 8px;
}

.weekday-cell {
  text-align: center;
  font-size: 12px;
  color: var(--color-text-tertiary);
  font-weight: 500;
}

.days-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  row-gap: 4px; /* Reduced vertical gap */
  column-gap: 0;
}

.day-cell {
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  font-size: 13px;
  color: var(--color-text-primary);
  background: transparent;
  border: none;
  cursor: pointer;
  transition: all 0.2s ease;
}

.day-cell.other-month {
  color: var(--color-text-tertiary);
  opacity: 0.5;
}

.day-cell:hover:not(.selected) {
  background: var(--color-bg-hover);
}

.day-cell.today {
  color: #4CAF50;
  font-weight: 600;
}

.day-cell.selected {
  background: #007AFF; /* Bright blue for selection as per design */
  color: white;
  font-weight: 600;
}

/* Footer */
.calendar-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--color-border);
}

.footer-btn {
  font-size: 13px;
  padding: 4px 8px;
  border-radius: 4px;
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s ease;
}

.footer-btn:hover {
  color: var(--color-text-primary);
  background: var(--color-bg-hover);
}

.footer-btn.primary {
  color: #007AFF;
}

.footer-btn.primary:hover {
  background: rgba(0, 122, 255, 0.1);
}

/* Animation */
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.2s ease;
}

.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>

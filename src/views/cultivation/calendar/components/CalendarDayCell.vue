<template>
  <div
    class="calendar-day-cell"
    :class="{
      'is-today': isToday,
      'is-other-month': !isCurrentMonth,
      'has-tasks': tasks.length > 0
    }"
    @click="$emit('click', date)"
  >
    <div class="day-header">
      <span class="day-number">{{ dayNum }}</span>
      <span v-if="tasks.length > maxVisible" class="more-badge">
        +{{ tasks.length - maxVisible }}
      </span>
    </div>
    
    <div class="tasks-preview" v-if="tasks.length > 0 && isCurrentMonth">
      <TaskBadge
        v-for="task in visibleTasks"
        :key="task.id"
        :type="task.type"
        :title="task.title"
        :completed="task.completed"
        :showTitle="true"
        class="task-item"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import TaskBadge from './TaskBadge.vue';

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

const props = withDefaults(defineProps<{
  date: Date;
  dayNum: number;
  isToday: boolean;
  isCurrentMonth: boolean;
  tasks: CalendarTask[];
  maxVisible?: number;
}>(), {
  maxVisible: 3
});

defineEmits<{
  click: [date: Date];
}>();

const visibleTasks = computed(() => props.tasks.slice(0, props.maxVisible));
</script>

<style scoped>
.calendar-day-cell {
  min-height: 100px;
  padding: 8px;
  background-color: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.calendar-day-cell:hover {
  background-color: var(--color-bg-hover);
  border-color: var(--color-primary);
}

.calendar-day-cell.is-today {
  border-color: var(--color-primary);
  border-width: 2px;
}

.calendar-day-cell.is-today .day-number {
  background-color: var(--color-primary);
  color: white;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.calendar-day-cell.is-other-month {
  opacity: 0.4;
  background-color: var(--color-bg-tertiary);
}

.day-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.day-number {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.more-badge {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  background-color: var(--color-bg-tertiary);
  padding: 1px 6px;
  border-radius: var(--radius-full);
}

.tasks-preview {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  overflow: hidden;
}

.task-item {
  width: 100%;
}

/* Dark theme */
:global(.dark-theme) .calendar-day-cell {
  background-color: var(--color-bg-secondary);
  border-color: var(--color-border);
}

:global(.dark-theme) .calendar-day-cell:hover {
  background-color: var(--color-bg-tertiary);
}

:global(.dark-theme) .calendar-day-cell.is-other-month {
  background-color: var(--color-bg-primary);
}
</style>

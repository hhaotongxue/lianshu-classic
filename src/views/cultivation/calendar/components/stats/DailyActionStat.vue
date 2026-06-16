<template>
  <div class="daily-action-stat">
    <!-- Left: Text Info -->
    <div class="info-col">
      <div class="big-number">
        <span class="done">{{ todoDone }}</span>
        <span class="divider">/</span>
        <span class="total">{{ todoTotal }}</span>
      </div>
      <div class="label">今日完成</div>
    </div>

    <!-- Right: Progress Ring -->
    <div class="chart-col">
      <svg class="progress-ring" :width="radius * 2" :height="radius * 2">
        <circle
          class="progress-ring__circle bg"
          :stroke="'#E5E7EB'"
          :stroke-width="stroke"
          :fill="'transparent'"
          :r="normalizedRadius"
          :cx="radius"
          :cy="radius"
        />
        <circle
          class="progress-ring__circle progress"
          :stroke="progressColor"
          :stroke-width="stroke"
          :fill="'transparent'"
          :r="normalizedRadius"
          :cx="radius"
          :cy="radius"
          :style="{ strokeDasharray: circumference + ' ' + circumference, strokeDashoffset: strokeDashoffset }"
        />
      </svg>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  todoTotal: number;
  todoDone: number;
}>();

const radius = 28;
const stroke = 6;
const normalizedRadius = radius - stroke * 0.5;
const circumference = normalizedRadius * 2 * Math.PI;

const strokeDashoffset = computed(() => {
  if (props.todoTotal === 0) return 0;
  if (props.todoTotal === 0) return circumference;
  const percentage = props.todoDone / props.todoTotal;
  return circumference - percentage * circumference;
});

const progressColor = computed(() => {
  if (props.todoTotal > 0 && props.todoDone === props.todoTotal) return '#10B981'; // Green if done
  return '#3B82F6'; // Blue otherwise
});
</script>

<style scoped>
.daily-action-stat {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 100%;
}

.info-col {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
}

.big-number {
  font-size: 24px;
  font-weight: 600;
  color: #9CA3AF;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  display: flex;
  align-items: baseline;
}

.big-number .done {
  color: #4B5563; /* Darker for done part */
}

.big-number .divider {
  margin: 0 2px;
  font-size: 18px;
  opacity: 0.6;
}

.big-number .total {
  font-size: 18px;
  opacity: 0.8;
}

.label {
  font-size: 13px;
  color: #D1D5DB;
  font-weight: 500;
  margin-top: 4px;
}

.sub-info {
  font-size: 11px;
  color: #9CA3AF;
  margin-top: 4px;
  opacity: 0.8;
}

.chart-col {
  display: flex;
  align-items: center;
  justify-content: center;
}

.progress-ring {
  overflow: visible;
}

.progress-ring__circle {
  transition: stroke-dashoffset 0.35s;
  transform: rotate(-90deg);
  transform-origin: 50% 50%;
  stroke-linecap: round;
}
</style>

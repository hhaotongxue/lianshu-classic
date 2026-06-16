<template>
  <div class="heatmap-calendar">
    <!-- 热力图容器 -->
    <div class="heatmap-grid">
      <!-- 月份标签行 -->


      <!-- 热力图网格 -->
      <div class="weeks-container">
        <!-- 第一列：左上角是收起按钮 -->
        <div class="week-column">
          <div
            class="heatmap-toggle-btn"
            title="收起热力图"
            @click="$emit('toggle-collapse')"
          >
            <ChevronUp class="collapse-icon" />
          </div>
          <!-- 第一列剩余的格子 (索引从1开始，因为0是按钮占位?) 
               Wait, weeks[0] is data. If I slice(1), I lose one day's data visualization?
               Yes, but that's the tradeoff for the button in the grid.
               Actually usually week columns are 7 days.
               If consistent with pervious, yes slice(1).
          -->
          <div
            v-for="(day, dayIndex) in weeks[0]?.slice(1) || []"
            :key="dayIndex"
            class="day-cell"
            :class="getHeatLevel(day.count)"
            :title="getDayTooltip(day)"
            @mouseenter="showTooltip(day, $event)"
            @mouseleave="hideTooltip"
          >
          </div>
        </div>
        <!-- 其他列 -->
        <div
          v-for="(week, weekIndex) in weeks.slice(1)"
          :key="weekIndex + 1"
          class="week-column"
        >
          <div
            v-for="(day, dayIndex) in week"
            :key="dayIndex"
            class="day-cell"
            :class="getHeatLevel(day.count)"
            :title="getDayTooltip(day)"
            @mouseenter="showTooltip(day, $event)"
            @mouseleave="hideTooltip"
          >
          </div>
        </div>
      </div>

      <!-- Tooltip -->
      <div
        v-if="tooltip.visible"
        class="tooltip"
        :class="{ 'tooltip-bottom': tooltip.placement === 'bottom' }"
        :style="{ left: tooltip.x + 'px', top: tooltip.y + 'px' }"
      >
        <div class="tooltip-date">{{ tooltip.date }}</div>
        <div class="tooltip-count">{{ tooltip.count }} 条闪念</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">

import { ref, computed } from 'vue';
import { ChevronUp } from 'lucide-vue-next';

// 定义事件
defineEmits<{
  (e: 'toggle-collapse'): void;
}>();

interface DayData {
  date: Date;
  count: number;
  dateStr: string;
}

interface TooltipData {
  visible: boolean;
  date: string;
  count: number;
  x: number;
  y: number;
  placement: 'top' | 'bottom';
}

const props = defineProps<{
  dailyStats: Record<string, number>; // { '2024-01-01': 5, '2024-01-02': 3, ... }
}>();

const tooltip = ref<TooltipData>({
  visible: false,
  date: '',
  count: 0,
  x: 0,
  y: 0,
  placement: 'top'
});

// 生成最近77天的数据，形成完整矩形（11列×7行）
const weeks = computed(() => {
  const result: DayData[][] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // 计算77天前的日期（统计起点）
  const statsStartDate = new Date(today);
  statsStartDate.setHours(0, 0, 0, 0);
  statsStartDate.setDate(statsStartDate.getDate() - 76);

  // 如果77天前不是周日，就向后移动到下一个周日，确保第一周是完整的
  const displayStartDate = new Date(statsStartDate);
  const startDayOfWeek = statsStartDate.getDay();
  if (startDayOfWeek !== 0) {
    // 移动到下一个周日
    displayStartDate.setDate(displayStartDate.getDate() + (7 - startDayOfWeek));
  }

  // 计算结束日期：从今天开始，填充到周六，形成完整的矩形
  const endDate = new Date(today);
  const todayDayOfWeek = today.getDay();
  if (todayDayOfWeek !== 6) { // 如果今天不是周六
    endDate.setDate(endDate.getDate() + (6 - todayDayOfWeek)); // 补齐到周六
  }

  let currentWeek: DayData[] = [];
  let currentDate = new Date(displayStartDate);

  // 生成从displayStartDate到endDate的所有日期
  while (currentDate <= endDate) {
    const dateStr = formatDate(currentDate);
    const count = props.dailyStats[dateStr] || 0;

    // 判断日期类型
    const isFuture = currentDate > today; // 未来日期

    let displayCount: number;
    if (isFuture) {
      displayCount = 0; // 未来日期，显示为0（浅灰色）
    } else {
      displayCount = count; // 在统计范围内，显示实际数据
    }

    currentWeek.push({
      date: new Date(currentDate),
      count: displayCount,
      dateStr
    });

    if (currentWeek.length === 7) {
      result.push(currentWeek);
      currentWeek = [];
    }

    currentDate.setDate(currentDate.getDate() + 1);
  }

  // 补齐最后一周（如果不足7天）
  if (currentWeek.length > 0) {
    while (currentWeek.length < 7) {
      const dateStr = formatDate(currentDate);
      currentWeek.push({
        date: new Date(currentDate),
        count: 0, // 未来日期
        dateStr
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }
    result.push(currentWeek);
  }

  return result;
});



// 格式化日期为 YYYY-MM-DD
const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// 格式化日期为显示格式
const formatDisplayDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const weekDay = weekDays[date.getDay()];
  return `${year}年${month}月${day}日 ${weekDay}`;
};

// 获取热力等级
const getHeatLevel = (count: number): string => {
  if (count === 0) return 'level-0';
  if (count <= 2) return 'level-1';
  if (count <= 4) return 'level-2';
  if (count <= 6) return 'level-3';
  return 'level-4';
};

// 获取tooltip文本
const getDayTooltip = (day: DayData): string => {
  return `${formatDisplayDate(day.date)}\n${day.count} 条闪念`;
};

// 显示tooltip
const showTooltip = (day: DayData, event: MouseEvent) => {
  const target = event.currentTarget as HTMLElement;
  const rect = target.getBoundingClientRect();
  const containerRect = target.closest('.heatmap-calendar')?.getBoundingClientRect();

  if (containerRect) {
    // 计算tooltip的基本位置
    let x = rect.left - containerRect.left + rect.width / 2;
    let y = rect.top - containerRect.top - 10;
    let placement: 'top' | 'bottom' = 'top';

    // 如果距离顶部太近，则显示在下方
    if (rect.top - containerRect.top < 60) {
      placement = 'bottom';
      y = rect.bottom - containerRect.top + 10;
    }

    // 估算tooltip宽度（根据内容长度）
    const dateText = formatDisplayDate(day.date);
    const countText = `${day.count} 条闪念`;
    const estimatedWidth = Math.max(dateText.length * 7, countText.length * 7) + 24; // 粗略估算宽度

    // 检测左边界
    if (x - estimatedWidth / 2 < 0) {
      x = estimatedWidth / 2 + 5; // 留5px边距
    }

    // 检测右边界
    if (x + estimatedWidth / 2 > containerRect.width) {
      x = containerRect.width - estimatedWidth / 2 - 5; // 留5px边距
    }

    tooltip.value = {
      visible: true,
      date: dateText,
      count: day.count,
      x: x,
      y: y,
      placement: placement
    };
  }
};

// 隐藏tooltip
const hideTooltip = () => {
  tooltip.value.visible = false;
};
</script>

<style scoped>
.heatmap-calendar {
  width: 100%;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  user-select: none;
  position: relative;
}

/* 独立的收起按钮样式 */
.heatmap-toggle-btn {
  width: 100%;
  aspect-ratio: 1;
  background: #EBEDF0;
  border-radius: 3px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  outline: none;
  transition: transform 0.2s ease, background-color 0.2s ease;
}

.heatmap-toggle-btn:hover {
  background: #d1d5db;
  transform: scale(1.1);
  outline: 2px solid rgba(0, 0, 0, 0.3);
  outline-offset: 0;
  z-index: 10;
}

.heatmap-toggle-btn:active {
  transform: scale(0.95);
  outline: none;
}

.collapse-icon {
  width: 10px;
  height: 10px;
  color: #9ca3af;
}

.heatmap-toggle-btn:hover .collapse-icon {
  color: #374151;
}

.heatmap-grid {
  position: relative;
  width: 100%;
}



/* 周列容器 */
.weeks-container {
  display: flex;
  gap: 6px;
  width: 100%;
}

.week-column {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1; /* 自动伸缩 */
  min-width: 0;
}

/* 日期单元格 */
.day-cell {
  width: 100%; /*跟随父容器 */
  aspect-ratio: 1; /* 保持正方形 */
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.2s ease;
  height: auto; /* 移除固定高度 */
}

/* 热力等级 */
.day-cell.level-0 {
  background: #EBEDF0;
}

.day-cell.level-1 {
  background: #9BE9A8;
}

.day-cell.level-2 {
  background: #40C463;
}

.day-cell.level-3 {
  background: #30A14E;
}

.day-cell.level-4 {
  background: #216E39;
}

/* Hover效果 */
.day-cell:hover {
  outline: 2px solid rgba(0, 0, 0, 0.3);
  outline-offset: 0;
  transform: scale(1.1);
  z-index: 10;
}

/* Tooltip */
.tooltip {
  position: absolute;
  background: rgba(0, 0, 0, 0.9);
  color: white;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  pointer-events: none;
  z-index: 1000;
  transform: translate(-50%, -100%);
  white-space: nowrap;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.tooltip.tooltip-bottom {
  transform: translate(-50%, 0);
}

.tooltip-date {
  font-weight: 500;
  margin-bottom: 2px;
}

.tooltip-count {
  color: #CCC;
  font-size: 11px;
}
</style>

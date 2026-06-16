<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import {
  Target,
  ListTodo,
  Flame,
  CalendarCheck,
  FileText,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Lightbulb,
  Trophy,
  BookOpen,
  Code,
  Footprints,
  AlertCircle,
  Clock
} from 'lucide-vue-next';
import { getActivityByRangeAPI } from '@/api/cultivation/activity-review/activityReviewApi.ts';
import type { DailySummary } from '@/api/cultivation/activity-review/activityReviewData.ts';

const props = defineProps<{
  startDate: Date;
  endDate: Date;
}>();

// 计算天数
const dayCount = computed(() => {
  const diffTime = Math.abs(props.endDate.getTime() - props.startDate.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
});

// 加载状态
const loading = ref(false);

// 实际数据 - 从API获取
const rangeSummaryData = ref<DailySummary[]>([]);

// 格式化日期为 yyyy-MM-dd 格式
const formatDateToYYYYMMDD = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// 加载时间段汇总数据
const loadRangeSummary = async () => {
  loading.value = true;
  try {
    const startDateStr = formatDateToYYYYMMDD(props.startDate);
    const endDateStr = formatDateToYYYYMMDD(props.endDate);
    const response = await getActivityByRangeAPI(startDateStr, endDateStr);

    if (response.code === 200 && response.data) {
      rangeSummaryData.value = response.data;
    }
  } catch (error) {
    console.error('加载时间段汇总数据失败:', error);
    // 失败时使用空数据
    rangeSummaryData.value = [];
  } finally {
    loading.value = false;
  }
};

// 监听日期范围变化，重新加载数据
watch([() => props.startDate, () => props.endDate], () => {
  loadRangeSummary();
}, { immediate: true });

// 生成每日数据（用于图表）
const dailyData = computed(() => {
  // 如果有API数据，使用API数据
  if (rangeSummaryData.value.length > 0) {
    return rangeSummaryData.value.map(summary => {
      const date = new Date(summary.date || '');
      const dateStr = `${date.getMonth() + 1}/${date.getDate()}`;
      return {
        date: dateStr,
        checkIns: summary.checkInCount || 0,
        todos: summary.todoCount || 0,
        docs: summary.documentCount || 0
      };
    });
  }

  // 降级：生成模拟数据
  const data: Array<{
    date: string;
    checkIns: number;
    todos: number;
    docs: number;
  }> = [];

  const start = new Date(props.startDate);
  const end = new Date(props.endDate);

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateStr = `${d.getMonth() + 1}/${d.getDate()}`;
    data.push({
      date: dateStr,
      checkIns: Math.floor(Math.random() * 5) + 1,
      todos: Math.floor(Math.random() * 4) + 1,
      docs: Math.floor(Math.random() * 3)
    });
  }

  return data;
});

// 核心指标
const metrics = computed(() => {
  // 如果有API数据，从API数据计算
  if (rangeSummaryData.value.length > 0) {
    const totalCheckIns = rangeSummaryData.value.reduce((sum, day) => sum + (day.checkInCount || 0), 0);
    const totalTodos = rangeSummaryData.value.reduce((sum, day) => sum + (day.todoCount || 0), 0);
    const totalDocs = rangeSummaryData.value.reduce((sum, day) => sum + (day.documentCount || 0), 0);
    const activeDays = rangeSummaryData.value.filter(day => (day.totalCount || 0) > 0).length;
    const totalDays = rangeSummaryData.value.length;

    // 简单的模拟计算（实际应该从后端获取更准确的数据）
    const checkInRate = totalCheckIns > 0 ? Math.min(Math.round((totalCheckIns / (totalDays * 3)) * 100), 100) : 0;
    const todoRate = totalTodos > 0 ? Math.min(Math.round((totalTodos / (totalDays * 2)) * 100), 100) : 0;

    return {
      checkInRate: { value: checkInRate, change: 5, up: true },
      todoRate: { value: todoRate, change: 12, up: true },
      maxStreak: { value: 15, change: 0, up: true },
      activeDays: { value: activeDays, total: totalDays, change: 8, up: true },
      docCount: { value: totalDocs, change: 8, up: true },
      goalRate: { value: 92, change: 3, up: true }
    };
  }

  // 降级：返回模拟数据
  return {
    checkInRate: { value: 85, change: 5, up: true },
    todoRate: { value: 78, change: 12, up: true },
    maxStreak: { value: 15, change: 0, up: true },
    activeDays: { value: 24, total: 26, change: 8, up: true },
    docCount: { value: 47, change: 8, up: true },
    goalRate: { value: 92, change: 3, up: true }
  };
});

// 分类占比
const categoryData = computed(() => [
  { name: '工作', value: 45, color: '#8b5cf6' },
  { name: '学习', value: 30, color: '#10b981' },
  { name: '生活', value: 15, color: '#f59e0b' },
  { name: '健康', value: 10, color: '#3b82f6' }
]);

// 热力图数据 (7行 x N列)
const heatmapData = computed(() => {
  const weeks: number[][] = [];
  const totalDays = dayCount.value;
  const weeksCount = Math.ceil(totalDays / 7);

  // 如果有API数据，使用API数据来计算热力图
  if (rangeSummaryData.value.length > 0) {
    for (let w = 0; w < weeksCount; w++) {
      const week: number[] = [];
      for (let d = 0; d < 7; d++) {
        const dayIndex = w * 7 + d;
        if (dayIndex < rangeSummaryData.value.length) {
          const daySummary = rangeSummaryData.value[dayIndex];
          const totalCount = daySummary.totalCount || 0;
          // 将活动数量映射到0-4的活跃度等级
          const level = Math.min(Math.floor(totalCount / 3), 4);
          week.push(level);
        }
      }
      weeks.push(week);
    }
  } else {
    // 降级：生成模拟数据
    for (let w = 0; w < weeksCount; w++) {
      const week: number[] = [];
      for (let d = 0; d < 7; d++) {
        const dayIndex = w * 7 + d;
        if (dayIndex < totalDays) {
          week.push(Math.floor(Math.random() * 5)); // 0-4 活跃度
        }
      }
      weeks.push(week);
    }
  }

  return weeks;
});

// 周期对比
const comparison = computed(() => ({
  checkIns: { current: 18, prev: 15, change: 20, up: true },
  todos: { current: 32, prev: 35, change: 9, up: false },
  docs: { current: 12, prev: 10, change: 20, up: true },
  activeDays: { current: 6, prev: 5, change: 20, up: true }
}));

// AI洞察
const insights = computed(() => [
  { type: 'up', text: '本周工作效率提升 15%，待办完成率创新高' },
  { type: 'down', text: '阅读时间较上周减少，建议调整作息安排' },
  { type: 'milestone', text: '连续打卡即将达成 20 天里程碑' }
]);

// 本周期亮点
const highlights = computed(() => [
  { icon: 'flame', title: '连续打卡 15 天', subtitle: '晨跑习惯养成中', color: '#f59e0b' },
  { icon: 'book', title: '读完《深度工作》', subtitle: '阅读目标达成', color: '#8b5cf6' },
  { icon: 'code', title: '完成 Vue 3 学习', subtitle: '技术栈升级', color: '#3b82f6' },
  { icon: 'run', title: '本月跑量 100km', subtitle: '健康目标达成', color: '#10b981' }
]);

// 高频标签
const tags = computed(() => [
  { name: '工作', count: 45 },
  { name: '阅读', count: 28 },
  { name: '锻炼', count: 22 },
  { name: '学习', count: 18 },
  { name: '会议', count: 15 },
  { name: '写作', count: 12 },
  { name: '沟通', count: 10 },
  { name: '生活', count: 8 },
  { name: '复盘', count: 6 },
  { name: '思考', count: 5 }
]);

// 未完成事项
const unfinishedTodos = computed(() => [
  { title: '完成 Q4 总结报告', tags: ['工作'], priority: 'high', dueDate: '12/28' },
  { title: '整理年度照片', tags: ['生活'], priority: 'medium', dueDate: '12/31' },
  { title: '学习 TypeScript 高级特性', tags: ['学习'], priority: 'low', dueDate: '01/05' }
]);

// 获取热力图颜色
const getHeatColor = (level: number) => {
  const colors = ['#ebedf0', '#c6e48b', '#7bc96f', '#239a3b', '#196127'];
  return colors[level] || colors[0];
};

// 图表最大值
const chartMax = computed(() => {
  let max = 0;
  dailyData.value.forEach(d => {
    max = Math.max(max, d.checkIns, d.todos, d.docs);
  });
  return max || 1;
});
</script>

<template>
  <div class="range-dashboard">
    <!-- 核心指标卡片 -->
    <div class="metrics-row">
      <div class="metric-card">
        <div class="metric-icon purple">
          <Target :size="20" />
        </div>
        <div class="metric-body">
          <div class="metric-value">{{ metrics.checkInRate.value }}%</div>
          <div class="metric-label">打卡完成率</div>
        </div>
        <div class="metric-change up">+{{ metrics.checkInRate.change }}%</div>
      </div>

      <div class="metric-card">
        <div class="metric-icon blue">
          <ListTodo :size="20" />
        </div>
        <div class="metric-body">
          <div class="metric-value">{{ metrics.todoRate.value }}%</div>
          <div class="metric-label">待办完成率</div>
        </div>
        <div class="metric-change up">+{{ metrics.todoRate.change }}%</div>
      </div>

      <div class="metric-card">
        <div class="metric-icon orange">
          <Flame :size="20" />
        </div>
        <div class="metric-body">
          <div class="metric-value">{{ metrics.maxStreak.value }}</div>
          <div class="metric-label">最长连续天数</div>
        </div>
      </div>

      <div class="metric-card">
        <div class="metric-icon yellow">
          <CalendarCheck :size="20" />
        </div>
        <div class="metric-body">
          <div class="metric-value">{{ metrics.activeDays.value }}/{{ metrics.activeDays.total }}</div>
          <div class="metric-label">活跃天数</div>
        </div>
        <div class="metric-change up">+{{ metrics.activeDays.change }}</div>
      </div>

      <div class="metric-card">
        <div class="metric-icon green">
          <FileText :size="20" />
        </div>
        <div class="metric-body">
          <div class="metric-value">{{ metrics.docCount.value }}</div>
          <div class="metric-label">文档总数</div>
        </div>
        <div class="metric-change up">+{{ metrics.docCount.change }}</div>
      </div>

      <div class="metric-card">
        <div class="metric-icon teal">
          <TrendingUp :size="20" />
        </div>
        <div class="metric-body">
          <div class="metric-value">{{ metrics.goalRate.value }}%</div>
          <div class="metric-label">目标达成率</div>
        </div>
        <div class="metric-change up">+{{ metrics.goalRate.change }}%</div>
      </div>
    </div>

    <!-- 趋势图和分类占比 -->
    <div class="chart-row">
      <div class="chart-card trend-chart">
        <h3>每日完成趋势</h3>
        <div class="line-chart">
          <div class="chart-area">
            <!-- Y轴刻度 -->
            <div class="y-axis">
              <span>{{ chartMax }}</span>
              <span>{{ Math.floor(chartMax / 2) }}</span>
              <span>0</span>
            </div>
            <!-- 图表主体 -->
            <div class="chart-body">
              <svg :viewBox="`0 0 ${dailyData.length * 50} 120`" preserveAspectRatio="none">
                <!-- 网格线 -->
                <line x1="0" y1="40" :x2="dailyData.length * 50" y2="40" stroke="#f0f0f0" />
                <line x1="0" y1="80" :x2="dailyData.length * 50" y2="80" stroke="#f0f0f0" />

                <!-- 打卡折线 -->
                <polyline
                  :points="dailyData.map((d, i) => `${i * 50 + 25},${120 - (d.checkIns / chartMax) * 100}`).join(' ')"
                  fill="none"
                  stroke="#8b5cf6"
                  stroke-width="2"
                />
                <!-- 打卡圆点 -->
                <circle
                  v-for="(d, i) in dailyData"
                  :key="'c-' + i"
                  :cx="i * 50 + 25"
                  :cy="120 - (d.checkIns / chartMax) * 100"
                  r="4"
                  fill="#8b5cf6"
                />

                <!-- 待办折线 -->
                <polyline
                  :points="dailyData.map((d, i) => `${i * 50 + 25},${120 - (d.todos / chartMax) * 100}`).join(' ')"
                  fill="none"
                  stroke="#10b981"
                  stroke-width="2"
                />
                <circle
                  v-for="(d, i) in dailyData"
                  :key="'t-' + i"
                  :cx="i * 50 + 25"
                  :cy="120 - (d.todos / chartMax) * 100"
                  r="4"
                  fill="#10b981"
                />

                <!-- 文档折线 -->
                <polyline
                  :points="dailyData.map((d, i) => `${i * 50 + 25},${120 - (d.docs / chartMax) * 100}`).join(' ')"
                  fill="none"
                  stroke="#f59e0b"
                  stroke-width="2"
                  stroke-dasharray="4,4"
                />
                <circle
                  v-for="(d, i) in dailyData"
                  :key="'d-' + i"
                  :cx="i * 50 + 25"
                  :cy="120 - (d.docs / chartMax) * 100"
                  r="3"
                  fill="#f59e0b"
                />
              </svg>
              <!-- X轴标签 -->
              <div class="x-axis">
                <span v-for="(d, i) in dailyData" :key="i">{{ d.date }}</span>
              </div>
            </div>
          </div>
        </div>
        <div class="chart-legend">
          <span class="legend-item"><span class="dot purple"></span>打卡</span>
          <span class="legend-item"><span class="dot green"></span>待办</span>
          <span class="legend-item"><span class="dot orange dashed"></span>文档</span>
        </div>
      </div>

      <div class="chart-card category-chart">
        <h3>分类占比</h3>
        <div class="donut-chart">
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="35" fill="none" stroke="#8b5cf6" stroke-width="12"
              :stroke-dasharray="`${categoryData[0].value * 2.2} 220`"
              stroke-dashoffset="0" transform="rotate(-90 50 50)" />
            <circle cx="50" cy="50" r="35" fill="none" stroke="#10b981" stroke-width="12"
              :stroke-dasharray="`${categoryData[1].value * 2.2} 220`"
              :stroke-dashoffset="`${-categoryData[0].value * 2.2}`"
              transform="rotate(-90 50 50)" />
            <circle cx="50" cy="50" r="35" fill="none" stroke="#f59e0b" stroke-width="12"
              :stroke-dasharray="`${categoryData[2].value * 2.2} 220`"
              :stroke-dashoffset="`${-(categoryData[0].value + categoryData[1].value) * 2.2}`"
              transform="rotate(-90 50 50)" />
            <circle cx="50" cy="50" r="35" fill="none" stroke="#3b82f6" stroke-width="12"
              :stroke-dasharray="`${categoryData[3].value * 2.2} 220`"
              :stroke-dashoffset="`${-(categoryData[0].value + categoryData[1].value + categoryData[2].value) * 2.2}`"
              transform="rotate(-90 50 50)" />
          </svg>
        </div>
        <div class="category-legend">
          <div v-for="cat in categoryData" :key="cat.name" class="legend-row">
            <span class="color-dot" :style="{ background: cat.color }"></span>
            <span class="name">{{ cat.name }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 活跃度热力图 -->
    <div class="heatmap-card">
      <div class="card-header">
        <h3>活跃度热力图</h3>
        <div class="heatmap-legend">
          <span>少</span>
          <span v-for="i in 5" :key="i" class="heat-box" :style="{ background: getHeatColor(i - 1) }"></span>
          <span>多</span>
        </div>
      </div>
      <div class="heatmap-grid">
        <div class="weekday-labels">
          <span>日</span>
          <span>一</span>
          <span>二</span>
          <span>三</span>
          <span>四</span>
          <span>五</span>
          <span>六</span>
        </div>
        <div class="heatmap-cells">
          <div v-for="(week, wi) in heatmapData" :key="wi" class="heatmap-column">
            <div
              v-for="(level, di) in week"
              :key="di"
              class="heat-cell"
              :style="{ background: getHeatColor(level) }"
              :title="`活跃度: ${level}`"
            ></div>
          </div>
        </div>
      </div>
    </div>

    <!-- 周期对比和AI洞察 -->
    <div class="insight-row">
      <div class="comparison-card">
        <h3>周期对比</h3>
        <div class="comparison-list">
          <div class="comparison-item">
            <div class="comp-label">打卡完成</div>
            <div class="comp-value">
              <strong>{{ comparison.checkIns.current }}</strong> 次
              <span class="comp-prev">vs {{ comparison.checkIns.prev }}</span>
            </div>
            <div :class="['comp-change', comparison.checkIns.up ? 'up' : 'down']">
              <component :is="comparison.checkIns.up ? ArrowUpRight : ArrowDownRight" :size="14" />
              {{ comparison.checkIns.change }}%
            </div>
          </div>
          <div class="comparison-item">
            <div class="comp-label">待办完成</div>
            <div class="comp-value">
              <strong>{{ comparison.todos.current }}</strong> 项
              <span class="comp-prev">vs {{ comparison.todos.prev }}</span>
            </div>
            <div :class="['comp-change', comparison.todos.up ? 'up' : 'down']">
              <component :is="comparison.todos.up ? ArrowUpRight : ArrowDownRight" :size="14" />
              {{ comparison.todos.change }}%
            </div>
          </div>
          <div class="comparison-item">
            <div class="comp-label">文档创建</div>
            <div class="comp-value">
              <strong>{{ comparison.docs.current }}</strong> 篇
              <span class="comp-prev">vs {{ comparison.docs.prev }}</span>
            </div>
            <div :class="['comp-change', comparison.docs.up ? 'up' : 'down']">
              <component :is="comparison.docs.up ? ArrowUpRight : ArrowDownRight" :size="14" />
              {{ comparison.docs.change }}%
            </div>
          </div>
          <div class="comparison-item">
            <div class="comp-label">活跃天数</div>
            <div class="comp-value">
              <strong>{{ comparison.activeDays.current }}</strong> 天
              <span class="comp-prev">vs {{ comparison.activeDays.prev }}</span>
            </div>
            <div :class="['comp-change', comparison.activeDays.up ? 'up' : 'down']">
              <component :is="comparison.activeDays.up ? ArrowUpRight : ArrowDownRight" :size="14" />
              {{ comparison.activeDays.change }}%
            </div>
          </div>
        </div>
      </div>

      <div class="ai-card">
        <h3><Lightbulb :size="18" class="title-icon" /> AI 洞察</h3>
        <div class="insight-list">
          <div v-for="(insight, i) in insights" :key="i" class="insight-item">
            <TrendingUp v-if="insight.type === 'up'" :size="16" class="insight-icon up" />
            <ArrowDownRight v-else-if="insight.type === 'down'" :size="16" class="insight-icon down" />
            <Trophy v-else :size="16" class="insight-icon milestone" />
            <span>{{ insight.text }}</span>
          </div>
        </div>
        <div class="ai-input">
          <input type="text" placeholder="添加本周期的复盘笔记..." />
        </div>
      </div>
    </div>

    <!-- 本周期亮点 -->
    <div class="highlights-card">
      <h3><Trophy :size="18" class="title-icon gold" /> 本周期亮点</h3>
      <div class="highlights-grid">
        <div v-for="(h, i) in highlights" :key="i" class="highlight-item">
          <div class="highlight-icon" :style="{ color: h.color }">
            <Flame v-if="h.icon === 'flame'" :size="20" />
            <BookOpen v-else-if="h.icon === 'book'" :size="20" />
            <Code v-else-if="h.icon === 'code'" :size="20" />
            <Footprints v-else :size="20" />
          </div>
          <div class="highlight-text">
            <div class="highlight-title">{{ h.title }}</div>
            <div class="highlight-subtitle">{{ h.subtitle }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 高频标签 -->
    <div class="tags-card">
      <h3>高频标签</h3>
      <div class="tags-cloud">
        <span
          v-for="tag in tags"
          :key="tag.name"
          class="tag-item"
          :class="{ large: tag.count > 30, medium: tag.count > 15 && tag.count <= 30 }"
        >
          {{ tag.name }} <em>({{ tag.count }})</em>
        </span>
      </div>
    </div>

    <!-- 未完成事项汇总 -->
    <div class="unfinished-card">
      <h3>
        <AlertCircle :size="18" class="title-icon warning" />
        未完成事项汇总
        <span class="count-badge">{{ unfinishedTodos.length }}</span>
      </h3>
      <div class="todo-list">
        <div v-for="(todo, i) in unfinishedTodos" :key="i" class="todo-item">
          <div class="todo-checkbox"></div>
          <div class="todo-content">
            <div class="todo-title">{{ todo.title }}</div>
            <div class="todo-meta">
              <span v-for="tag in todo.tags" :key="tag" class="todo-tag">{{ tag }}</span>
              <span :class="['priority-badge', todo.priority]">
                {{ todo.priority === 'high' ? '高' : todo.priority === 'medium' ? '中' : '低' }}
              </span>
            </div>
          </div>
          <div class="todo-due">
            <Clock :size="14" />
            {{ todo.dueDate }}
          </div>
        </div>
      </div>
    </div>

    <!-- 底部装饰 -->
    <div class="dashboard-footer">
      记录每一天的成长
    </div>
  </div>
</template>

<style scoped lang="less">
.range-dashboard {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  min-width: 0;
  overflow: hidden;
}

// 核心指标行
.metrics-row {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 16px;
  min-width: 0;
}

.metric-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  position: relative;
  min-width: 0;
  overflow: hidden;
}

.metric-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;

  &.purple { background: #f3e8ff; color: #8b5cf6; }
  &.blue { background: #e0e7ff; color: #6366f1; }
  &.orange { background: #ffedd5; color: #f97316; }
  &.yellow { background: #fef3c7; color: #eab308; }
  &.green { background: #dcfce7; color: #22c55e; }
  &.teal { background: #ccfbf1; color: #14b8a6; }
}

.metric-body {
  flex: 1;
}

.metric-value {
  font-size: 24px;
  font-weight: 700;
  color: #1a1a1a;
  line-height: 1.2;
}

.metric-label {
  font-size: 12px;
  color: #6b7280;
  margin-top: 4px;
}

.metric-change {
  position: absolute;
  top: 12px;
  right: 12px;
  font-size: 12px;
  font-weight: 600;

  &.up { color: #22c55e; }
  &.down { color: #ef4444; }
}

// 图表行
.chart-row {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 20px;
  min-width: 0; // Allow grid to shrink
}

.chart-card {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  min-width: 0; // Allow card to shrink below content size
  overflow: hidden; // Clip overflow content

  h3 {
    font-size: 16px;
    font-weight: 600;
    color: #1a1a1a;
    margin: 0 0 20px 0;
  }
}

// 折线图
.line-chart {
  min-width: 0; // Allow line chart to shrink
  overflow: hidden;

  .chart-area {
    display: flex;
    gap: 12px;
    min-width: 0;
  }

  .y-axis {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    font-size: 11px;
    color: #9ca3af;
    padding: 0 0 24px 0;
    flex-shrink: 0;
  }

  .chart-body {
    flex: 1;
    min-width: 0; // Critical: allow shrinking
    overflow-x: auto;
    overflow-y: hidden;

    svg {
      width: 100%;
      height: 120px;
      min-width: 200px; // Reduced min-width for better responsiveness
    }
  }

  .x-axis {
    display: flex;
    justify-content: space-between;
    margin-top: 8px;
    font-size: 11px;
    color: #9ca3af;
    padding: 0 10px;
    min-width: 0; // Remove fixed min-width
    overflow: hidden;

    span {
      flex-shrink: 1;
      min-width: 0;
      text-overflow: ellipsis;
      overflow: hidden;
      white-space: nowrap;
    }
  }
}

.chart-legend {
  display: flex;
  justify-content: center;
  gap: 24px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #f3f4f6;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #6b7280;

  .dot {
    width: 12px;
    height: 3px;
    border-radius: 2px;

    &.purple { background: #8b5cf6; }
    &.green { background: #10b981; }
    &.orange { background: #f59e0b; }
    &.dashed {
      background: repeating-linear-gradient(90deg, #f59e0b 0, #f59e0b 4px, transparent 4px, transparent 8px);
    }
  }
}

// 环形图
.category-chart {
  min-width: 0;
  overflow: hidden;

  .donut-chart {
    width: 140px;
    max-width: 100%;
    height: 140px;
    margin: 0 auto 20px;

    svg {
      width: 100%;
      height: 100%;
    }
  }
}

.category-legend {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.legend-row {
  display: flex;
  align-items: center;
  gap: 10px;

  .color-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
  }

  .name {
    font-size: 13px;
    color: #374151;
  }
}

// 热力图
.heatmap-card {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;

  h3 {
    font-size: 16px;
    font-weight: 600;
    color: #1a1a1a;
    margin: 0;
  }
}

.heatmap-legend {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #9ca3af;
}

.heat-box {
  width: 12px;
  height: 12px;
  border-radius: 2px;
}

.heatmap-grid {
  display: flex;
  gap: 8px;
}

.weekday-labels {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 11px;
  color: #9ca3af;

  span {
    height: 14px;
    line-height: 14px;
  }
}

.heatmap-cells {
  display: flex;
  gap: 4px;
  flex: 1;
  overflow-x: auto;
}

.heatmap-column {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.heat-cell {
  width: 14px;
  height: 14px;
  border-radius: 3px;
}

// 洞察行
.insight-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.comparison-card, .ai-card {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);

  h3 {
    font-size: 16px;
    font-weight: 600;
    color: #1a1a1a;
    margin: 0 0 20px 0;
    display: flex;
    align-items: center;
    gap: 8px;

    .title-icon {
      color: #f59e0b;
    }
  }
}

.comparison-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.comparison-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.comp-label {
  width: 70px;
  font-size: 13px;
  color: #6b7280;
}

.comp-value {
  flex: 1;
  font-size: 14px;
  color: #1a1a1a;

  strong {
    font-size: 20px;
    font-weight: 700;
  }

  .comp-prev {
    font-size: 12px;
    color: #9ca3af;
    margin-left: 8px;
  }
}

.comp-change {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  font-weight: 600;

  &.up { color: #22c55e; }
  &.down { color: #ef4444; }
}

// AI洞察
.insight-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.insight-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 14px;
  color: #374151;
  line-height: 1.5;

  .insight-icon {
    flex-shrink: 0;
    margin-top: 2px;

    &.up { color: #22c55e; }
    &.down { color: #f59e0b; }
    &.milestone { color: #8b5cf6; }
  }
}

.ai-input {
  margin-top: 16px;

  input {
    width: 100%;
    padding: 12px 16px;
    border: 1px solid #e5e7eb;
    border-radius: 10px;
    font-size: 14px;
    color: #374151;
    background: #f9fafb;

    &::placeholder {
      color: #9ca3af;
    }

    &:focus {
      outline: none;
      border-color: #8b5cf6;
      background: white;
    }
  }
}

// 亮点
.highlights-card {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);

  h3 {
    font-size: 16px;
    font-weight: 600;
    color: #1a1a1a;
    margin: 0 0 20px 0;
    display: flex;
    align-items: center;
    gap: 8px;

    .title-icon.gold {
      color: #f59e0b;
    }
  }
}

.highlights-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.highlight-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: #f9fafb;
  border-radius: 12px;
  transition: all 0.2s;

  &:hover {
    background: #f3f4f6;
  }
}

.highlight-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: white;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.highlight-text {
  flex: 1;
  min-width: 0;
}

.highlight-title {
  font-size: 14px;
  font-weight: 600;
  color: #1a1a1a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.highlight-subtitle {
  font-size: 12px;
  color: #9ca3af;
  margin-top: 2px;
}

// 标签云
.tags-card {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);

  h3 {
    font-size: 16px;
    font-weight: 600;
    color: #1a1a1a;
    margin: 0 0 16px 0;
  }
}

.tags-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.tag-item {
  font-size: 13px;
  color: #6b7280;

  em {
    font-style: normal;
    color: #9ca3af;
  }

  &.large {
    font-size: 18px;
    font-weight: 600;
    color: #8b5cf6;

    em { color: #a78bfa; }
  }

  &.medium {
    font-size: 15px;
    font-weight: 500;
    color: #374151;
  }
}

// 未完成事项
.unfinished-card {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);

  h3 {
    font-size: 16px;
    font-weight: 600;
    color: #1a1a1a;
    margin: 0 0 20px 0;
    display: flex;
    align-items: center;
    gap: 8px;

    .title-icon.warning {
      color: #f59e0b;
    }

    .count-badge {
      background: #fef3c7;
      color: #d97706;
      font-size: 12px;
      padding: 2px 8px;
      border-radius: 10px;
    }
  }
}

.todo-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.todo-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  border: 1px solid #f3f4f6;
  border-radius: 12px;
}

.todo-checkbox {
  width: 20px;
  height: 20px;
  border: 2px solid #d1d5db;
  border-radius: 50%;
  flex-shrink: 0;
}

.todo-content {
  flex: 1;
  min-width: 0;
}

.todo-title {
  font-size: 14px;
  font-weight: 500;
  color: #1a1a1a;
}

.todo-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
}

.todo-tag {
  font-size: 12px;
  color: #6b7280;
  background: #f3f4f6;
  padding: 2px 8px;
  border-radius: 4px;
}

.priority-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 4px;

  &.high { background: #fee2e2; color: #dc2626; }
  &.medium { background: #fef3c7; color: #d97706; }
  &.low { background: #e0e7ff; color: #6366f1; }
}

.todo-due {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #9ca3af;
}

// 底部
.dashboard-footer {
  text-align: center;
  font-size: 13px;
  color: #9ca3af;
  padding: 20px 0;
}

// 响应式
@media (max-width: 1200px) {
  .metrics-row {
    grid-template-columns: repeat(3, 1fr);
  }

  .highlights-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 900px) {
  .chart-row {
    grid-template-columns: 1fr;
  }

  .category-chart {
    .donut-chart {
      width: 120px;
      height: 120px;
    }

    .category-legend {
      flex-direction: row;
      flex-wrap: wrap;
      gap: 16px;
    }
  }
}

@media (max-width: 768px) {
  .metrics-row {
    grid-template-columns: repeat(2, 1fr);
  }

  .insight-row {
    grid-template-columns: 1fr;
  }

  .highlights-grid {
    grid-template-columns: 1fr;
  }

  .chart-card {
    padding: 16px;
  }

  .line-chart {
    .x-axis {
      font-size: 10px;
    }
  }
}

@media (max-width: 480px) {
  .metrics-row {
    grid-template-columns: 1fr;
  }

  .metric-card {
    padding: 12px;
  }

  .metric-value {
    font-size: 20px;
  }
}
</style>

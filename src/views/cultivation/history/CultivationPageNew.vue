<template>
  <div class="dashboard-wrapper">
    <!-- 顶部状态栏 -->
    <header class="header">
      <h1>习惯跟踪仪表盘</h1>
      <div class="header-actions">
        <div class="date-display">{{ currentDate }}</div>
      </div>
    </header>

    <!-- 主仪表盘内容 -->
    <main class="dashboard-content">
      <!-- 状态概览区域 -->
      <section class="status-overview">
        <div class="section-header">
          <h2>状态概览</h2>
          <div class="trend-indicator" :class="userStatus.trend">
            <TrendingUp v-if="userStatus.trend === 'rising'" class="trend-icon" />
            <TrendingDown v-else-if="userStatus.trend === 'falling'" class="trend-icon" />
            <MinusCircle v-else class="trend-icon" />
            <span>{{ getTrendText }}</span>
          </div>
        </div>

        <div class="overview-content">
          <div class="overview-card daily-progress">
            <div class="card-header">
              <h3>
                <Flame class="card-icon" />
                今日完成度
              </h3>
              <div class="progress-percentage">{{ userStatus.dailyCompletion }}%</div>
            </div>
            <div class="progress-container">
              <div class="progress-bar">
                <div class="progress-fill" :style="{ width: `${userStatus.dailyCompletion}%` }"></div>
              </div>
              <div class="progress-stats">
                <div class="stat-item">
                  <span class="stat-label">已完成任务</span>
                  <span class="stat-value">{{ userStatus.completedTasks }}</span>
                </div>
                <div class="stat-item">
                  <span class="stat-label">总任务数</span>
                  <span class="stat-value">{{ userStatus.totalTasks }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="ranking-badges">
            <div class="badge community">
              <div class="badge-icon-container">
                <Users class="badge-icon" />
              </div>
              <div class="badge-content">
                <span class="badge-label">社区排名</span>
                <span class="badge-value">#{{ userStatus.rankings.community }}</span>
              </div>
            </div>

            <div class="badge city">
              <div class="badge-icon-container">
                <Building class="badge-icon" />
              </div>
              <div class="badge-content">
                <span class="badge-label">城市排名</span>
                <span class="badge-value">#{{ userStatus.rankings.city }}</span>
              </div>
            </div>

            <div class="badge national">
              <div class="badge-icon-container">
                <Flag class="badge-icon" />
              </div>
              <div class="badge-content">
                <span class="badge-label">全国排名</span>
                <span class="badge-value">#{{ userStatus.rankings.national }}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 数据分析区域 -->
      <section class="analytics">
        <div class="section-header">
          <h2>数据分析</h2>
          <div class="time-selector">
            <button class="time-btn active">周</button>
            <button class="time-btn">月</button>
            <button class="time-btn">年</button>
          </div>
        </div>

        <div class="charts-container">
          <div class="chart trend-chart">
            <div class="chart-header">
              <h3>
                <LineChart class="chart-icon" />
                7天趋势
              </h3>
              <div class="chart-legend">
              <span class="legend-item">
                <span class="legend-color completion"></span>
                完成率
              </span>
                <span class="legend-item">
                <span class="legend-color target"></span>
                目标
              </span>
              </div>
            </div>
            <canvas ref="trendChartRef" width="300" height="180"></canvas>
          </div>

          <div class="chart-row">
            <div class="chart completion-chart">
              <div class="chart-header">
                <h3>
                  <BarChart class="chart-icon" />
                  完成率
                </h3>
              </div>
              <div class="bar-chart">
                <div
                    v-for="(item, index) in analyticsData.completionRate"
                    :key="index"
                    class="bar-container"
                >
                  <div class="bar">
                    <div class="bar-fill" :style="{ height: `${item.value}%` }"></div>
                  </div>
                  <div class="bar-label">{{ item.day }}</div>
                  <div class="bar-value">{{ item.value }}%</div>
                </div>
              </div>
            </div>

            <div class="chart habit-chart">
              <div class="chart-header">
                <h3>
                  <PieChart class="chart-icon" />
                  习惯分布
                </h3>
              </div>
              <div class="pie-chart-container">
                <div class="pie-chart" ref="pieChartRef"></div>
                <div class="pie-legend">
                  <div
                      class="legend-item"
                      v-for="(item, index) in analyticsData.habitDistribution"
                      :key="index"
                  >
                    <span class="legend-color" :style="{ backgroundColor: item.color }"></span>
                    <span class="legend-label">{{ item.label }}</span>
                    <span class="legend-value">{{ item.percentage }}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 统计卡片区域 -->
      <div class="stats-cards">
        <div class="stat-card">
          <div class="stat-card-icon">
            <Award />
          </div>
          <div class="stat-card-content">
            <span class="stat-card-value">{{ userStatus.streakDays }}</span>
            <span class="stat-card-label">连续天数</span>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card-icon">
            <Target />
          </div>
          <div class="stat-card-content">
            <span class="stat-card-value">{{ userStatus.goalsCompleted }}</span>
            <span class="stat-card-label">目标完成</span>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card-icon">
            <Clock />
          </div>
          <div class="stat-card-content">
            <span class="stat-card-value">{{ userStatus.totalHours }}h</span>
            <span class="stat-card-label">总学习时长</span>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card-icon">
            <Zap />
          </div>
          <div class="stat-card-content">
            <span class="stat-card-value">{{ userStatus.points }}</span>
            <span class="stat-card-label">积分</span>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, inject } from 'vue';
import {
  TrendingUp, TrendingDown, MinusCircle, Flame, Users,
  Building, Flag, Book, Graduation, Activity, Lightbulb,
  LineChart, BarChart, PieChart, Award, Target, Clock, Zap
} from 'lucide-vue-next';
import { updatePageContext } from './services/contextService';

// 类型定义
interface UserStatus {
  trend: 'rising' | 'falling' | 'stable';
  rankings: {
    community: number;
    city: number;
    national: number;
  };
  dailyCompletion: number;
  completedTasks: number;
  totalTasks: number;
  streakDays: number;
  goalsCompleted: number;
  totalHours: number;
  points: number;
}

interface CompletionRateItem {
  day: string;
  value: number;
}

interface HabitDistributionItem {
  label: string;
  value: number;
  percentage: number;
  color: string;
}

interface AnalyticsData {
  trendData: {
    completion: number[];
    target: number[];
  };
  trendLabels: string[];
  completionRate: CompletionRateItem[];
  habitDistribution: HabitDistributionItem[];
}

// 状态
const trendChartRef = ref<HTMLCanvasElement | null>(null);
const pieChartRef = ref<HTMLDivElement | null>(null);
const isDarkTheme = inject('isDarkTheme', ref(false));

// 当前日期
const currentDate = computed(() => {
  const now = new Date();
  return now.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  });
});

// 模拟数据
const userStatus = ref<UserStatus>({
  trend: 'rising',
  rankings: {
    community: 3,
    city: 42,
    national: 1024
  },
  dailyCompletion: 75,
  completedTasks: 15,
  totalTasks: 20,
  streakDays: 12,
  goalsCompleted: 8,
  totalHours: 64,
  points: 1250
});

const analyticsData = ref<AnalyticsData>({
  trendData: {
    completion: [65, 59, 80, 81, 56, 72, 90],
    target: [70, 70, 75, 75, 80, 80, 85]
  },
  trendLabels: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
  completionRate: [
    { day: '周一', value: 65 },
    { day: '周二', value: 59 },
    { day: '周三', value: 80 },
    { day: '周四', value: 81 },
    { day: '周五', value: 56 },
    { day: '周六', value: 72 },
    { day: '周日', value: 90 }
  ],
  habitDistribution: [
    { label: '🔥炼技', value: 45, percentage: 45, color: 'var(--color-skill)' },
    { label: '🏋️炼体', value: 30, percentage: 30, color: 'var(--color-body)' },
    { label: '🧘炼神', value: 25, percentage: 25, color: 'var(--color-mind)' }
  ]
});

// 计算属性
const getTrendText = computed(() => {
  switch (userStatus.value.trend) {
    case 'rising': return '上升中';
    case 'falling': return '下降中';
    case 'stable': return '稳定中';
    default: return '稳定中';
  }
});

// 绘制趋势图
const drawTrendChart = () => {
  const canvas = trendChartRef.value;
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const completionData = analyticsData.value.trendData.completion;
  const targetData = analyticsData.value.trendData.target;
  const labels = analyticsData.value.trendLabels;
  const width = canvas.width;
  const height = canvas.height;
  const padding = 30;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  // 清除画布
  ctx.clearRect(0, 0, width, height);

  // 绘制背景网格
  ctx.strokeStyle = isDarkTheme.value ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)';
  ctx.lineWidth = 1;

  // 水平网格线
  for (let i = 0; i <= 5; i++) {
    const y = padding + (chartHeight / 5) * i;
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(width - padding, y);
    ctx.stroke();
  }

  // 垂直网格线
  for (let i = 0; i < labels.length; i++) {
    const x = padding + (chartWidth / (labels.length - 1)) * i;
    ctx.beginPath();
    ctx.moveTo(x, padding);
    ctx.lineTo(x, height - padding);
    ctx.stroke();
  }

  // 绘制标签
  ctx.fillStyle = isDarkTheme.value ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';

  // X轴标签
  for (let i = 0; i < labels.length; i++) {
    const x = padding + (chartWidth / (labels.length - 1)) * i;
    ctx.fillText(labels[i], x, height - padding / 2);
  }

  // Y轴标签
  ctx.textAlign = 'right';
  for (let i = 0; i <= 5; i++) {
    const y = height - padding - (chartHeight / 5) * i;
    ctx.fillText((i * 20).toString(), padding - 5, y + 3);
  }

  // 绘制目标线
  ctx.strokeStyle = isDarkTheme.value ? 'rgba(255, 214, 102, 0.5)' : 'rgba(255, 159, 67, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();

  for (let i = 0; i < targetData.length; i++) {
    const x = padding + (chartWidth / (targetData.length - 1)) * i;
    const y = height - padding - (targetData[i] / 100) * chartHeight;

    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // 绘制完成率折线
  const gradient = ctx.createLinearGradient(0, padding, 0, height - padding);
  gradient.addColorStop(0, isDarkTheme.value ? 'var(--color-primary-dark)' : 'var(--color-primary)');
  gradient.addColorStop(1, isDarkTheme.value ? 'var(--color-secondary-dark)' : 'var(--color-secondary)');

  ctx.strokeStyle = gradient;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();

  for (let i = 0; i < completionData.length; i++) {
    const x = padding + (chartWidth / (completionData.length - 1)) * i;
    const y = height - padding - (completionData[i] / 100) * chartHeight;

    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.stroke();

  // 绘制阴影区域
  ctx.beginPath();
  ctx.moveTo(padding, height - padding);

  for (let i = 0; i < completionData.length; i++) {
    const x = padding + (chartWidth / (completionData.length - 1)) * i;
    const y = height - padding - (completionData[i] / 100) * chartHeight;
    ctx.lineTo(x, y);
  }

  ctx.lineTo(padding + chartWidth, height - padding);
  ctx.closePath();

  const areaGradient = ctx.createLinearGradient(0, padding, 0, height - padding);
  areaGradient.addColorStop(0, isDarkTheme.value ? 'rgba(var(--primary-rgb-dark), 0.1)' : 'rgba(var(--primary-rgb), 0.1)');
  areaGradient.addColorStop(1, isDarkTheme.value ? 'rgba(var(--secondary-rgb-dark), 0)' : 'rgba(var(--secondary-rgb), 0)');

  ctx.fillStyle = areaGradient;
  ctx.fill();

  // 绘制点
  for (let i = 0; i < completionData.length; i++) {
    const x = padding + (chartWidth / (completionData.length - 1)) * i;
    const y = height - padding - (completionData[i] / 100) * chartHeight;

    // 外圆
    ctx.fillStyle = isDarkTheme.value ? 'var(--bg-secondary-dark)' : 'var(--bg-secondary)';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();

    // 内圆
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
};

// 绘制饼图
const drawPieChart = () => {
  const container = pieChartRef.value;
  if (!container) return;

  const data = analyticsData.value.habitDistribution;
  const total = data.reduce((sum, item) => sum + item.value, 0);
  let startAngle = 0;

  // 清除容器
  container.innerHTML = '';

  // 创建SVG元素
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', '100%');
  svg.setAttribute('viewBox', '0 0 100 100');

  // 绘制饼图
  data.forEach(item => {
    const percentage = item.value / total;
    const endAngle = startAngle + percentage * 2 * Math.PI;

    // 计算路径
    const x1 = 50 + 40 * Math.cos(startAngle);
    const y1 = 50 + 40 * Math.sin(startAngle);
    const x2 = 50 + 40 * Math.cos(endAngle);
    const y2 = 50 + 40 * Math.sin(endAngle);

    // 创建路径
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const largeArcFlag = percentage > 0.5 ? 1 : 0;

    path.setAttribute('d', `M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArcFlag} 1 ${x2} ${y2} Z`);
    path.setAttribute('fill', item.color);
    path.setAttribute('stroke', isDarkTheme.value ? 'var(--bg-secondary-dark)' : 'var(--bg-secondary)');
    path.setAttribute('stroke-width', '1');

    // 添加悬停效果
    path.setAttribute('class', 'pie-slice');

    svg.appendChild(path);

    startAngle = endAngle;
  });

  // 添加中心圆
  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  circle.setAttribute('cx', '50');
  circle.setAttribute('cy', '50');
  circle.setAttribute('r', '20');
  circle.setAttribute('fill', isDarkTheme.value ? 'var(--bg-secondary-dark)' : 'var(--bg-secondary)');
  circle.setAttribute('stroke', isDarkTheme.value ? 'var(--border-color-dark)' : 'var(--border-color)');
  circle.setAttribute('stroke-width', '1');

  svg.appendChild(circle);

  container.appendChild(svg);
};

// 生命周期钩子
onMounted(() => {
  drawTrendChart();
  drawPieChart();

  // 监听窗口大小变化，重新绘制图表
  window.addEventListener('resize', () => {
    drawTrendChart();
    drawPieChart();
  });

  // 更新页面上下文
  updatePageContext({
    pageType: 'dashboard',
    pageData: {
      dashboardStats: {
        completionRate: userStatus.value.dailyCompletion,
        streakDays: userStatus.value.streakDays,
        totalTasks: userStatus.value.totalTasks
      }
    }
  });
});

// 监听暗黑模式变化，重新绘制图表
watch(isDarkTheme, () => {
  drawTrendChart();
  drawPieChart();
});
</script>

<style scoped>
.dashboard-wrapper {
  padding: var(--spacing-md);
  max-width: 1440px;
  margin: 0 auto;
}

/* 顶部状态栏 */
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--spacing-md) 0;
  margin-bottom: var(--spacing-lg);
}

.header h1 {
  font-size: 1.5rem;
  font-weight: 600;
  margin: 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
}

.date-display {
  font-size: 0.875rem;
  color: var(--text-secondary);
}

/* 主仪表盘内容 */
.dashboard-content {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
  transition: all 0.3s ease;
}

/* 通用卡片样式 */
section {
  background-color: var(--bg-secondary);
  border-radius: var(--radius-lg);
  padding: var(--spacing-lg);
  box-shadow: var(--shadow-sm);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

section:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-md);
}

.section-header h2 {
  font-size: 1.125rem;
  font-weight: 600;
  margin: 0;
}

/* 状态概览区域 */
.status-overview {
  background-color: var(--bg-tertiary);
}

.overview-content {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.overview-card {
  background-color: var(--bg-secondary);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
  box-shadow: var(--shadow-sm);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-sm);
}

.card-header h3 {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-size: 0.875rem;
  font-weight: 500;
  margin: 0;
}

.card-icon {
  width: 16px;
  height: 16px;
  color: var(--color-primary);
}

/* 趋势指示器 */
.trend-indicator {
  font-size: 0.75rem;
  font-weight: 500;
  padding: 0.25rem 0.5rem;
  border-radius: 20px;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.trend-icon {
  width: 14px;
  height: 14px;
}

.trend-indicator.rising {
  background-color: rgba(6, 214, 160, 0.1);
  color: var(--color-success);
}

.trend-indicator.falling {
  background-color: rgba(239, 71, 111, 0.1);
  color: var(--color-danger);
}

.trend-indicator.stable {
  background-color: rgba(255, 209, 102, 0.1);
  color: var(--color-warning);
}

/* 进度条 */
.progress-container {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.progress-bar {
  height: 8px;
  background-color: rgba(var(--primary-rgb), 0.1);
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(to right, var(--color-primary), var(--color-secondary));
  border-radius: 4px;
  transition: width 0.5s ease;
}

.progress-stats {
  display: flex;
  justify-content: space-between;
  margin-top: var(--spacing-xs);
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.stat-label {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.stat-value {
  font-weight: 600;
  color: var(--text-primary);
}

.progress-percentage {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--color-primary);
}

/* 排名徽章 */
.ranking-badges {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--spacing-md);
}

.badge {
  display: flex;
  align-items: center;
  padding: var(--spacing-md);
  background-color: var(--bg-secondary);
  border-radius: var(--radius-md);
  transition: transform 0.3s ease;
}

.badge:hover {
  transform: translateY(-2px);
}

.badge.community {
  background-color: rgba(58, 134, 255, 0.1);
}

.badge.city {
  background-color: rgba(6, 214, 160, 0.1);
}

.badge.national {
  background-color: rgba(239, 71, 111, 0.1);
}

.badge-icon-container {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  margin-right: var(--spacing-sm);
}

.badge-icon {
  width: 16px;
  height: 16px;
}

.badge.community .badge-icon {
  color: var(--color-primary);
}

.badge.city .badge-icon {
  color: var(--color-success);
}

.badge.national .badge-icon {
  color: var(--color-danger);
}

.badge-content {
  display: flex;
  flex-direction: column;
}

.badge-label {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.badge-value {
  font-size: 1.125rem;
  font-weight: 700;
}

.badge.community .badge-value {
  color: var(--color-primary);
}

.badge.city .badge-value {
  color: var(--color-success);
}

.badge.national .badge-value {
  color: var(--color-danger);
}

/* 数据分析区域 */
.analytics {
  background-color: var(--bg-secondary);
  border-radius: var(--radius-lg);
  padding: var(--spacing-lg);
  box-shadow: var(--shadow-sm);
}

.time-selector {
  display: flex;
  gap: var(--spacing-xs);
}

.time-btn {
  background: none;
  border: 1px solid var(--border-color);
  border-radius: 20px;
  padding: 0.25rem 0.75rem;
  font-size: 0.75rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.time-btn:hover, .time-btn.active {
  background-color: var(--color-primary);
  color: white;
  border-color: var(--color-primary);
}

.charts-container {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.chart-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--spacing-md);
}

.chart {
  background-color: var(--bg-tertiary);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-md);
}

.chart-header h3 {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  margin: 0;
  font-size: 0.875rem;
  font-weight: 500;
}

.chart-icon {
  width: 14px;
  height: 14px;
  color: var(--color-primary);
}

.chart-legend {
  display: flex;
  gap: var(--spacing-sm);
}

.legend-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.legend-color {
  width: 10px;
  height: 10px;
  border-radius: 2px;
}

.legend-color.completion {
  background: linear-gradient(to right, var(--color-primary), var(--color-secondary));
}

.legend-color.target {
  background-color: var(--color-warning);
}

/* 趋势图 */
.trend-chart canvas {
  width: 100%;
  height: auto;
}

/* 完成率柱状图 */
.bar-chart {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  height: 180px;
}

.bar-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
}

.bar {
  width: 16px;
  height: 140px;
  background-color: rgba(var(--primary-rgb), 0.1);
  border-radius: 4px;
  overflow: hidden;
  position: relative;
}

.bar-fill {
  position: absolute;
  bottom: 0;
  width: 100%;
  background: linear-gradient(to top, var(--color-primary), var(--color-secondary));
  border-radius: 4px 4px 0 0;
  transition: height 0.5s ease;
}

.bar-label {
  font-size: 0.75rem;
  margin-top: var(--spacing-xs);
  color: var(--text-secondary);
}

.bar-value {
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--text-primary);
}

/* 习惯分布饼图 */
.pie-chart-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-md);
}

.pie-chart {
  width: 120px;
  height: 120px;
}

.pie-legend {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  width: 100%;
}

.pie-legend .legend-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-xs);
  font-size: 0.75rem;
}

.pie-legend .legend-color {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-right: var(--spacing-xs);
}

.pie-legend .legend-label {
  flex: 1;
  color: var(--text-primary);
}

.pie-legend .legend-value {
  font-weight: 600;
  color: var(--text-primary);
}

.pie-slice {
  transition: transform 0.3s ease;
  cursor: pointer;
}

.pie-slice:hover {
  transform: translateX(1px) translateY(-1px);
}

/* 统计卡片区域 */
.stats-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--spacing-md);
}

.stat-card {
  display: flex;
  align-items: center;
  padding: var(--spacing-md);
  background-color: var(--bg-secondary);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  transition: transform 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
}

.stat-card-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background-color: var(--bg-tertiary);
  color: var(--color-primary);
  margin-right: var(--spacing-md);
}

.stat-card-content {
  display: flex;
  flex-direction: column;
}

.stat-card-value {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-primary);
}

.stat-card-label {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .stats-cards {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 992px) {
  .chart-row {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .ranking-badges {
    grid-template-columns: 1fr;
  }

  .stats-cards {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .header {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--spacing-sm);
  }

  .header-actions {
    width: 100%;
    justify-content: space-between;
  }
}

/* 动画 */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

section {
  animation: fadeIn 0.5s ease forwards;
}

.status-overview { animation-delay: 0.1s; }
.analytics { animation-delay: 0.2s; }
.stats-cards { animation-delay: 0.3s; }
</style>
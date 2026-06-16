<template>
  <div class="app" :class="{ 'dark-mode': isDarkMode }">
    <header class="header">
      <h1>自我提升仪表板</h1>
      <button class="theme-toggle" @click="toggleTheme">
        {{ isDarkMode ? '☀️' : '🌙' }}
      </button>
    </header>

    <main class="dashboard">
      <!-- 顶部区域：用户状态概览 -->
      <section class="status-overview">
        <div class="section-header">
          <h2>状态概览</h2>
          <div class="trend-indicator" :class="userStatus.trend">
            <span v-if="userStatus.trend === 'rising'">
              <TrendingUp class="trend-icon" />
              上升中
            </span>
            <span v-else-if="userStatus.trend === 'falling'">
              <TrendingDown class="trend-icon" />
              下降中
            </span>
            <span v-else>
              <MinusCircle class="trend-icon" />
              稳定中
            </span>
          </div>
        </div>

        <div class="status-content">
          <div class="daily-progress-container">
            <div class="progress-label">
              <span class="progress-title">
                <Flame class="progress-icon" />
                今日完成度
              </span>
              <span class="progress-percentage">{{ userStatus.dailyCompletion }}%</span>
            </div>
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

          <div class="ranking-badges">
            <div class="badge community">
              <Users class="badge-icon" />
              <div class="badge-content">
                <span class="badge-label">社区排名</span>
                <span class="badge-value">#{{ userStatus.rankings.community }}</span>
              </div>
            </div>
            <div class="badge city">
              <Building class="badge-icon" />
              <div class="badge-content">
                <span class="badge-label">城市排名</span>
                <span class="badge-value">#{{ userStatus.rankings.city }}</span>
              </div>
            </div>
            <div class="badge national">
              <Flag class="badge-icon" />
              <div class="badge-content">
                <span class="badge-label">全国排名</span>
                <span class="badge-value">#{{ userStatus.rankings.national }}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 中间区域：AI反馈 -->
      <section class="ai-feedback" :class="aiFeedback.type">
        <div class="section-header">
          <h2>AI反馈</h2>
          <div class="feedback-badge" :class="aiFeedback.type">
            {{ getFeedbackStatus }}
          </div>
        </div>

        <div class="feedback-card">
          <div class="feedback-header">
            <span class="feedback-icon">{{ getFeedbackIcon }}</span>
            <h3>{{ aiFeedback.title }}</h3>
          </div>
          <p class="feedback-message">{{ aiFeedback.message }}</p>

          <div class="recommendations">
            <h4>
              <Lightbulb class="recommendation-header-icon" />
              个性化推荐
            </h4>
            <div class="recommendation-cards">
              <div
                  v-for="(item, index) in aiFeedback.recommendations"
                  :key="index"
                  class="recommendation-card"
                  :class="`type-${item.type}`"
              >
                <div class="recommendation-icon">
                  <component :is="getRecommendationComponent(item.type)" />
                </div>
                <div class="recommendation-content">
                  <span class="recommendation-type">{{ getRecommendationType(item.type) }}</span>
                  <span class="recommendation-title">{{ item.title }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 底部区域：分析 -->
      <section class="analytics">
        <div class="section-header">
          <h2>数据分析</h2>
          <div class="time-selector">
            <button class="time-btn active">周</button>
            <button class="time-btn">月</button>
            <button class="time-btn">年</button>
          </div>
        </div>

        <div class="chart-container">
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
            <canvas ref="trendChartRef" width="300" height="200"></canvas>
          </div>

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
                <div class="bar-label">{{ item.day }}</div>
                <div class="bar">
                  <div class="bar-fill" :style="{ height: `${item.value}%` }"></div>
                </div>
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
      </section>

      <!-- 底部卡片区域 -->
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
import { ref, computed, onMounted, watch } from 'vue';
import {
  TrendingUp, TrendingDown, MinusCircle, Flame, Users,
  Building, Flag, Lightbulb, Book, Activity,
  LineChart, BarChart, PieChart, Award, Target, Clock, Zap
} from 'lucide-vue-next';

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

interface Recommendation {
  type: 'book' | 'course' | 'exercise';
  title: string;
}

interface AIFeedback {
  type: 'good' | 'warning' | 'danger';
  title: string;
  message: string;
  recommendations: Recommendation[];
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
const isDarkMode = ref(false);
const trendChartRef = ref<HTMLCanvasElement | null>(null);
const pieChartRef = ref<HTMLDivElement | null>(null);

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

const aiFeedback = ref<AIFeedback>({
  type: 'good',
  title: '继续保持！',
  message: '你的进步非常显著。过去一周，你的完成率提高了15%，这表明你正在建立良好的习惯。特别是在"炼技"方面的投入，已经开始显现成效。',
  recommendations: [
    { type: 'book', title: '《原子习惯》- 詹姆斯·克利尔' },
    { type: 'course', title: '高效学习方法论' },
    { type: 'exercise', title: '每日冥想练习 (10分钟)' }
  ]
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
    { label: '🔥炼技', value: 45, percentage: 45, color: '#FF6B6B' },
    { label: '🏋️炼体', value: 30, percentage: 30, color: '#4ECDC4' },
    { label: '🧘炼神', value: 25, percentage: 25, color: '#FFD166' }
  ]
});

// 计算属性
const getFeedbackIcon = computed(() => {
  switch (aiFeedback.value.type) {
    case 'good': return '🎉';
    case 'warning': return '⚠️';
    case 'danger': return '❌';
    default: return '📝';
  }
});

const getFeedbackStatus = computed(() => {
  switch (aiFeedback.value.type) {
    case 'good': return '表现优秀';
    case 'warning': return '需要注意';
    case 'danger': return '需要改进';
    default: return '一般';
  }
});

// 方法
const toggleTheme = () => {
  isDarkMode.value = !isDarkMode.value;
};

const getRecommendationComponent = (type: string) => {
  switch (type) {
    case 'book': return Book;
    case 'course': return Book;
    case 'exercise': return Activity;
    default: return Lightbulb;
  }
};

const getRecommendationType = (type: string): string => {
  switch (type) {
    case 'book': return '推荐知识库';
    case 'course': return '推荐课程';
    case 'exercise': return '推荐练习';
    default: return '推荐';
  }
};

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
  const padding = 40;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  // 清除画布
  ctx.clearRect(0, 0, width, height);

  // 绘制背景网格
  ctx.strokeStyle = isDarkMode.value ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)';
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
  ctx.fillStyle = isDarkMode.value ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)';
  ctx.font = '12px Arial';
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
    ctx.fillText((i * 20).toString(), padding - 10, y + 5);
  }

  // 绘制目标线
  ctx.strokeStyle = isDarkMode.value ? 'rgba(255, 214, 102, 0.7)' : 'rgba(255, 159, 67, 0.7)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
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
  gradient.addColorStop(0, isDarkMode.value ? '#4ECDC4' : '#2A9D8F');
  gradient.addColorStop(1, isDarkMode.value ? '#6A64F1' : '#3B82F6');

  ctx.strokeStyle = gradient;
  ctx.lineWidth = 3;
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

  // 绘制点和阴影
  ctx.fillStyle = isDarkMode.value ? '#121212' : '#ffffff';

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
  areaGradient.addColorStop(0, isDarkMode.value ? 'rgba(78, 205, 196, 0.2)' : 'rgba(42, 157, 143, 0.1)');
  areaGradient.addColorStop(1, isDarkMode.value ? 'rgba(106, 100, 241, 0)' : 'rgba(59, 130, 246, 0)');

  ctx.fillStyle = areaGradient;
  ctx.fill();

  // 绘制点
  for (let i = 0; i < completionData.length; i++) {
    const x = padding + (chartWidth / (completionData.length - 1)) * i;
    const y = height - padding - (completionData[i] / 100) * chartHeight;

    // 外圆
    ctx.fillStyle = isDarkMode.value ? '#121212' : '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();

    // 内圆
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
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
    path.setAttribute('stroke', isDarkMode.value ? '#222' : '#fff');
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
  circle.setAttribute('fill', isDarkMode.value ? '#1e1e1e' : '#ffffff');
  circle.setAttribute('stroke', isDarkMode.value ? '#333' : '#f0f0f0');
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
});

// 监听暗黑模式变化，重新绘制图表
watch(isDarkMode, () => {
  drawTrendChart();
  drawPieChart();
});
</script>

<style>
:root {
  /* 亮色主题 */
  --bg-primary: #f8f9fa;
  --bg-secondary: #ffffff;
  --bg-tertiary: #f0f4f8;
  --text-primary: #212529;
  --text-secondary: #6c757d;
  --border-color: #e9ecef;
  --shadow-sm: 0 2px 4px rgba(0, 0, 0, 0.05);
  --shadow-md: 0 4px 6px rgba(0, 0, 0, 0.07);
  --shadow-lg: 0 10px 15px rgba(0, 0, 0, 0.1);

  /* 主题色 */
  --accent-blue: #3B82F6;
  --accent-blue-light: #93C5FD;
  --accent-green: #2A9D8F;
  --accent-green-light: #4ECDC4;
  --accent-orange: #FF9F43;
  --accent-orange-light: #FFD166;
  --accent-purple: #6A64F1;
  --accent-purple-light: #A5B4FC;
  --accent-red: #FF6B6B;
  --accent-red-light: #FFA8A8;

  /* 状态色 */
  --good-color: #2A9D8F;
  --good-bg: rgba(42, 157, 143, 0.1);
  --warning-color: #FF9F43;
  --warning-bg: rgba(255, 159, 67, 0.1);
  --danger-color: #FF6B6B;
  --danger-bg: rgba(255, 107, 107, 0.1);

  /* 图表颜色 */
  --chart-bg: #ffffff;
  --chart-grid: #f0f0f0;
  --chart-text: #212529;

  /* 徽章颜色 */
  --badge-community-bg: rgba(59, 130, 246, 0.1);
  --badge-community-color: #3B82F6;
  --badge-city-bg: rgba(255, 159, 67, 0.1);
  --badge-city-color: #FF9F43;
  --badge-national-bg: rgba(106, 100, 241, 0.1);
  --badge-national-color: #6A64F1;

  /* 推荐卡片颜色 */
  --rec-book-bg: rgba(59, 130, 246, 0.1);
  --rec-book-color: #3B82F6;
  --rec-course-bg: rgba(255, 159, 67, 0.1);
  --rec-course-color: #FF9F43;
  --rec-exercise-bg: rgba(42, 157, 143, 0.1);
  --rec-exercise-color: #2A9D8F;
}

.dark-mode {
  /* 暗色主题 */
  --bg-primary: #121212;
  --bg-secondary: #1e1e1e;
  --bg-tertiary: #252525;
  --text-primary: #f8f9fa;
  --text-secondary: #adb5bd;
  --border-color: #343a40;
  --shadow-sm: 0 2px 4px rgba(0, 0, 0, 0.2);
  --shadow-md: 0 4px 6px rgba(0, 0, 0, 0.25);
  --shadow-lg: 0 10px 15px rgba(0, 0, 0, 0.3);

  /* 主题色 */
  --accent-blue: #60A5FA;
  --accent-blue-light: #93C5FD;
  --accent-green: #4ECDC4;
  --accent-green-light: #6FE7DF;
  --accent-orange: #FFD166;
  --accent-orange-light: #FFE29D;
  --accent-purple: #A5B4FC;
  --accent-purple-light: #C7D2FE;
  --accent-red: #FFA8A8;
  --accent-red-light: #FFC9C9;

  /* 状态色 */
  --good-color: #4ECDC4;
  --good-bg: rgba(78, 205, 196, 0.15);
  --warning-color: #FFD166;
  --warning-bg: rgba(255, 209, 102, 0.15);
  --danger-color: #FFA8A8;
  --danger-bg: rgba(255, 168, 168, 0.15);

  /* 图表颜色 */
  --chart-bg: #1e1e1e;
  --chart-grid: #333;
  --chart-text: #f8f9fa;

  /* 徽章颜色 */
  --badge-community-bg: rgba(96, 165, 250, 0.15);
  --badge-community-color: #60A5FA;
  --badge-city-bg: rgba(255, 209, 102, 0.15);
  --badge-city-color: #FFD166;
  --badge-national-bg: rgba(165, 180, 252, 0.15);
  --badge-national-color: #A5B4FC;

  /* 推荐卡片颜色 */
  --rec-book-bg: rgba(96, 165, 250, 0.15);
  --rec-book-color: #60A5FA;
  --rec-course-bg: rgba(255, 209, 102, 0.15);
  --rec-course-color: #FFD166;
  --rec-exercise-bg: rgba(78, 205, 196, 0.15);
  --rec-exercise-color: #4ECDC4;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'PingFang SC', 'Helvetica Neue', Arial, sans-serif;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.app {
  background-color: var(--bg-primary);
  color: var(--text-primary);
  min-height: 100vh;
  transition: all 0.3s ease;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background-color: var(--bg-secondary);
  box-shadow: var(--shadow-sm);
  position: sticky;
  top: 0;
  z-index: 10;
}

h1, h2, h3, h4 {
  color: var(--text-primary);
  margin-bottom: 0.5rem;
  font-weight: 600;
}

h1 {
  font-size: 1.5rem;
}

h2 {
  font-size: 1.25rem;
}

h3 {
  font-size: 1rem;
}

.theme-toggle {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  transition: transform 0.3s ease;
}

.theme-toggle:hover {
  transform: scale(1.1);
}

.dashboard {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1.5rem;
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.5rem;
}

section {
  background-color: var(--bg-secondary);
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: var(--shadow-md);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

section:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.25rem;
}

/* 顶部区域：用户状态概览 */
.status-overview {
  background-color: var(--bg-tertiary);
}

.status-content {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.5rem;
}

.trend-indicator {
  font-size: 0.875rem;
  font-weight: 500;
  padding: 0.35rem 0.75rem;
  border-radius: 20px;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.trend-icon {
  width: 16px;
  height: 16px;
}

.trend-indicator.rising {
  background-color: var(--good-bg);
  color: var(--good-color);
}

.trend-indicator.falling {
  background-color: var(--danger-bg);
  color: var(--danger-color);
}

.trend-indicator.stable {
  background-color: var(--warning-bg);
  color: var(--warning-color);
}

.daily-progress-container {
  background-color: var(--bg-secondary);
  padding: 1.25rem;
  border-radius: 10px;
  box-shadow: var(--shadow-sm);
}

.progress-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}

.progress-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 500;
}

.progress-icon {
  width: 18px;
  height: 18px;
  color: var(--accent-orange);
}

.progress-percentage {
  font-weight: 600;
  color: var(--accent-green);
}

.progress-bar {
  height: 10px;
  background-color: var(--bg-tertiary);
  border-radius: 5px;
  overflow: hidden;
  margin-bottom: 1rem;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(to right, var(--accent-blue), var(--accent-green));
  border-radius: 5px;
  transition: width 0.5s ease;
}

.progress-stats {
  display: flex;
  justify-content: space-between;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-label {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.stat-value {
  font-weight: 600;
  color: var(--text-primary);
}

.ranking-badges {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}

.badge {
  display: flex;
  align-items: center;
  padding: 1rem;
  background-color: var(--bg-secondary);
  border-radius: 10px;
  box-shadow: var(--shadow-sm);
  transition: transform 0.3s ease;
}

.badge:hover {
  transform: translateY(-2px);
}

.badge.community {
  background-color: var(--badge-community-bg);
}

.badge.city {
  background-color: var(--badge-city-bg);
}

.badge.national {
  background-color: var(--badge-national-bg);
}

.badge-icon {
  width: 24px;
  height: 24px;
  margin-right: 0.75rem;
}

.badge.community .badge-icon {
  color: var(--badge-community-color);
}

.badge.city .badge-icon {
  color: var(--badge-city-color);
}

.badge.national .badge-icon {
  color: var(--badge-national-color);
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
  font-size: 1.25rem;
  font-weight: 700;
}

.badge.community .badge-value {
  color: var(--badge-community-color);
}

.badge.city .badge-value {
  color: var(--badge-city-color);
}

.badge.national .badge-value {
  color: var(--badge-national-color);
}

/* 中间区域：AI反馈 */
.ai-feedback {
  border-left: 4px solid var(--accent-green);
  transition: border-color 0.3s ease;
}

.ai-feedback.good {
  border-left-color: var(--good-color);
}

.ai-feedback.warning {
  border-left-color: var(--warning-color);
}

.ai-feedback.danger {
  border-left-color: var(--danger-color);
}

.feedback-badge {
  font-size: 0.75rem;
  font-weight: 500;
  padding: 0.35rem 0.75rem;
  border-radius: 20px;
}

.feedback-badge.good {
  background-color: var(--good-bg);
  color: var(--good-color);
}

.feedback-badge.warning {
  background-color: var(--warning-bg);
  color: var(--warning-color);
}

.feedback-badge.danger {
  background-color: var(--danger-bg);
  color: var(--danger-color);
}

.feedback-card {
  background-color: var(--bg-tertiary);
  border-radius: 10px;
  padding: 1.5rem;
}

.feedback-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.feedback-icon {
  font-size: 1.5rem;
}

.feedback-header h3 {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
}

.feedback-message {
  margin-bottom: 1.5rem;
  line-height: 1.6;
  color: var(--text-primary);
}

.recommendations h4 {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
  font-size: 1rem;
  color: var(--text-secondary);
}

.recommendation-header-icon {
  width: 16px;
  height: 16px;
  color: var(--accent-orange);
}

.recommendation-cards {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.75rem;
}

.recommendation-card {
  display: flex;
  align-items: center;
  padding: 1rem;
  background-color: var(--bg-secondary);
  border-radius: 8px;
  transition: transform 0.3s ease;
}

.recommendation-card:hover {
  transform: translateY(-2px);
}

.recommendation-card.type-book {
  background-color: var(--rec-book-bg);
}

.recommendation-card.type-course {
  background-color: var(--rec-course-bg);
}

.recommendation-card.type-exercise {
  background-color: var(--rec-exercise-bg);
}

.recommendation-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-right: 1rem;
  border-radius: 8px;
}

.type-book .recommendation-icon {
  color: var(--rec-book-color);
}

.type-course .recommendation-icon {
  color: var(--rec-course-color);
}

.type-exercise .recommendation-icon {
  color: var(--rec-exercise-color);
}

.recommendation-content {
  display: flex;
  flex-direction: column;
}

.recommendation-type {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.recommendation-title {
  font-weight: 500;
  color: var(--text-primary);
}

/* 底部区域：分析 */
.analytics {
  background-color: var(--bg-tertiary);
}

.time-selector {
  display: flex;
  gap: 0.5rem;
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
  background-color: var(--accent-blue);
  color: white;
  border-color: var(--accent-blue);
}

.chart-container {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.5rem;
}

.chart {
  background-color: var(--bg-secondary);
  border-radius: 10px;
  padding: 1.25rem;
  box-shadow: var(--shadow-sm);
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.chart-header h3 {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  font-size: 1rem;
}

.chart-icon {
  width: 16px;
  height: 16px;
  color: var(--accent-blue);
}

.chart-legend {
  display: flex;
  gap: 1rem;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.legend-color {
  width: 12px;
  height: 12px;
  border-radius: 3px;
}

.legend-color.completion {
  background: linear-gradient(to right, var(--accent-blue), var(--accent-green));
}

.legend-color.target {
  background-color: var(--accent-orange);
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
  height: 200px;
}

.bar-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
}

.bar {
  width: 24px;
  height: 150px;
  background-color: var(--bg-tertiary);
  border-radius: 4px;
  overflow: hidden;
  position: relative;
}

.bar-fill {
  position: absolute;
  bottom: 0;
  width: 100%;
  background: linear-gradient(to top, var(--accent-blue), var(--accent-green));
  border-radius: 4px 4px 0 0;
  transition: height 0.5s ease;
}

.bar-label, .bar-value {
  font-size: 0.75rem;
  margin: 0.25rem 0;
  color: var(--text-secondary);
}

/* 习惯分布饼图 */
.pie-chart-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.pie-chart {
  width: 180px;
  height: 180px;
}

.pie-legend {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  width: 100%;
}

.pie-legend .legend-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem;
  background-color: var(--bg-tertiary);
  border-radius: 6px;
}

.pie-legend .legend-color {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  margin-right: 0.5rem;
}

.pie-legend .legend-label {
  flex: 1;
  font-size: 0.875rem;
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
  transform: translateX(2px) translateY(-2px);
}

/* 底部卡片区域 */
.stats-cards {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
}

.stat-card {
  background-color: var(--bg-secondary);
  border-radius: 10px;
  padding: 1.25rem;
  display: flex;
  align-items: center;
  box-shadow: var(--shadow-sm);
  transition: transform 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
}

.stat-card-icon {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 1rem;
  border-radius: 8px;
  background-color: var(--bg-tertiary);
  color: var(--accent-blue);
}

.stat-card-content {
  display: flex;
  flex-direction: column;
}

.stat-card-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text-primary);
}

.stat-card-label {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

/* 响应式设计 */
@media (min-width: 640px) {
  .recommendation-cards {
    grid-template-columns: repeat(2, 1fr);
  }

  .stats-cards {
    grid-template-columns: repeat(4, 1fr);
  }
}

@media (min-width: 768px) {
  .status-content {
    grid-template-columns: 1fr 1fr;
  }

  .chart-container {
    grid-template-columns: 1fr 1fr;
  }

  .trend-chart {
    grid-column: span 2;
  }
}

@media (min-width: 1024px) {
  .chart-container {
    grid-template-columns: 2fr 1fr 1fr;
  }

  .trend-chart {
    grid-column: span 1;
  }

  .recommendation-cards {
    grid-template-columns: repeat(3, 1fr);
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

section:nth-child(1) { animation-delay: 0.1s; }
section:nth-child(2) { animation-delay: 0.2s; }
section:nth-child(3) { animation-delay: 0.3s; }
section:nth-child(4) { animation-delay: 0.4s; }
</style>
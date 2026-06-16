<template>
  <div class="share-modal-overlay" @click.self="$emit('close')">
    <div class="share-modal-container">
      <div class="share-content-wrapper">
        <!-- 左侧：卡片预览 -->
        <div class="card-preview-section">
          <div class="share-card" ref="shareCardRef" :class="selectedTheme">
            <!-- 卡片头部 -->
            <div class="card-header">
              <div class="header-bg"></div>
              <div class="header-content">
                <div class="brand-info">
                  <div class="brand-logo">
                    <Sparkles class="logo-icon" />
                  </div>
                  <span class="brand-name">炼书</span>
                </div>
                <div class="date-badge">
                  <CalendarDays class="date-icon" />
                  <span>{{ displayDateText }}</span>
                </div>
              </div>
            </div>

            <!-- 卡片内容 -->
            <div class="card-body">
              <!-- ===== 每日视图内容 ===== -->
              <template v-if="!isRangeMode">
                <!-- 统计摘要 -->
                <div class="stats-summary">
                  <div class="stat-item">
                    <div class="stat-value">{{ stats.completedCheckIns }}/{{ stats.totalCheckIns }}</div>
                    <div class="stat-label">打卡完成</div>
                  </div>
                  <div class="stat-divider"></div>
                  <div class="stat-item">
                    <div class="stat-value">{{ stats.completedTodos }}/{{ stats.totalTodos }}</div>
                    <div class="stat-label">待办完成</div>
                  </div>
                  <div class="stat-divider"></div>
                  <div class="stat-item">
                    <div class="stat-value">{{ stats.documentUpdates }}</div>
                    <div class="stat-label">文档更新</div>
                  </div>
                </div>

                <!-- 高亮内容 -->
                <div class="highlights-section">
                  <div class="section-title">
                    <CheckCircle class="section-icon" />
                    <span>{{ highlightSectionTitle }}</span>
                  </div>
                  <div class="highlights-list">
                    <div v-for="(item, index) in highlightItems.slice(0, 4)" :key="index" class="highlight-item">
                      <div class="highlight-dot" :class="item.type"></div>
                      <span class="highlight-text">{{ item.title }}</span>
                      <span v-if="item.streak" class="highlight-streak">{{ item.streak }}天</span>
                    </div>
                    <div v-if="highlightItems.length > 4" class="more-hint">
                      还有 {{ highlightItems.length - 4 }} 项...
                    </div>
                  </div>
                </div>
              </template>

              <!-- ===== 范围视图内容（周/月/年/范围） ===== -->
              <template v-else>
                <!-- 核心指标 -->
                <div class="range-metrics">
                  <div class="metric-row">
                    <div class="metric-box">
                      <Target class="metric-icon purple" />
                      <div class="metric-info">
                        <div class="metric-value">{{ rangeStats.checkInRate }}%</div>
                        <div class="metric-label">打卡完成率</div>
                      </div>
                    </div>
                    <div class="metric-box">
                      <CheckCircle class="metric-icon blue" />
                      <div class="metric-info">
                        <div class="metric-value">{{ rangeStats.todoRate }}%</div>
                        <div class="metric-label">待办完成率</div>
                      </div>
                    </div>
                  </div>
                  <div class="metric-row">
                    <div class="metric-box">
                      <Flame class="metric-icon orange" />
                      <div class="metric-info">
                        <div class="metric-value">{{ rangeStats.maxStreak }}</div>
                        <div class="metric-label">最长连续天数</div>
                      </div>
                    </div>
                    <div class="metric-box">
                      <CalendarDays class="metric-icon green" />
                      <div class="metric-info">
                        <div class="metric-value">{{ rangeStats.activeDays }}/{{ rangeStats.totalDays }}</div>
                        <div class="metric-label">活跃天数</div>
                      </div>
                    </div>
                  </div>
                  <div class="metric-row single">
                    <div class="metric-box wide">
                      <FileText class="metric-icon teal" />
                      <div class="metric-info">
                        <div class="metric-value">{{ rangeStats.totalDocs }}</div>
                        <div class="metric-label">文档总数</div>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- 周期亮点 -->
                <div class="highlights-section" v-if="rangeHighlights.length > 0">
                  <div class="section-title">
                    <Trophy class="section-icon gold" />
                    <span>{{ highlightSectionTitle }}</span>
                  </div>
                  <div class="highlights-list">
                    <div v-for="(item, index) in rangeHighlights.slice(0, 3)" :key="index" class="highlight-item range">
                      <div class="highlight-dot" :class="item.type"></div>
                      <div class="highlight-content">
                        <span class="highlight-text">{{ item.title }}</span>
                        <span class="highlight-subtitle">{{ item.subtitle }}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </template>

              <!-- 励志语句 -->
              <div class="motivation-quote">
                <div class="quote-mark">"</div>
                <p class="quote-text">{{ motivationQuote }}</p>
              </div>
            </div>

            <!-- 卡片底部 -->
            <div class="card-footer">
              <div class="footer-left">
                <div class="user-info">
                  <div class="user-avatar">
                    <User class="avatar-icon" />
                  </div>
                  <span class="user-name">{{ userName }}</span>
                </div>
                <div class="scan-hint">扫码查看更多</div>
              </div>
              <div class="qr-section">
                <canvas ref="qrCodeRef" class="qr-canvas"></canvas>
              </div>
            </div>
          </div>
        </div>

        <!-- 右侧：控制面板 -->
        <div class="control-panel">
          <div class="panel-header">
            <h2>分享日志卡片</h2>
            <button class="close-btn" @click="$emit('close')">
              <X class="close-icon" />
            </button>
          </div>

          <!-- 主题选择 -->
          <div class="theme-selector">
            <h3>选择主题</h3>
            <div class="theme-options">
              <button
                v-for="theme in themeOptions"
                :key="theme.value"
                :class="['theme-option', theme.value, { active: selectedTheme === theme.value }]"
                @click="selectedTheme = theme.value"
              >
                <span class="theme-preview"></span>
                <span class="theme-name">{{ theme.label }}</span>
              </button>
            </div>
          </div>

          <!-- 分享方式 -->
          <div class="share-methods">
            <h3>分享方式</h3>
            <div class="method-buttons">
              <button class="method-btn" @click="downloadCard">
                <Download class="method-icon" />
                <span>保存图片</span>
              </button>
              <button class="method-btn" @click="copyCard">
                <Copy class="method-icon" />
                <span>复制图片</span>
              </button>
            </div>
          </div>

          <!-- 操作按钮 -->
          <div class="action-buttons">
            <button class="btn-cancel" @click="$emit('close')">取消</button>
            <button class="btn-download" @click="downloadCard">
              <Download class="btn-icon" />
              立即保存
            </button>
          </div>
        </div>
      </div>

      <!-- 复制成功提示 -->
      <div class="toast" :class="{ show: showToast }">
        <CheckCircle class="toast-icon" />
        {{ toastMessage }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import html2canvas from 'html2canvas';
import QRCode from 'qrcode';
import {
  X,
  Sparkles,
  CalendarDays,
  CheckCircle,
  User,
  Download,
  Copy,
  Target,
  Flame,
  FileText,
  Trophy
} from 'lucide-vue-next';

interface CheckInItem {
  id: string;
  title: string;
  type: string;
  completed: boolean;
  streak?: number;
}

interface TodoItem {
  id: string;
  title: string;
  completed: boolean;
}

interface DocumentItem {
  id: string;
  title: string;
}

// 汇总数据（用于周/月/年/范围视图）
interface SummaryData {
  totalCheckIns: number;
  completedCheckIns: number;
  totalTodos: number;
  completedTodos: number;
  totalDocs: number;
  activeDays: number;
  totalDays: number;
  maxStreak: number;
  highlights: Array<{ title: string; subtitle: string; type: string }>;
}

type DateMode = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'range';

const props = defineProps<{
  selectedDate: Date;
  dateMode: DateMode;
  startDate?: Date;
  endDate?: Date;
  checkIns: CheckInItem[];
  todos: TodoItem[];
  documents: DocumentItem[];
  summaryData?: SummaryData;
  userName?: string;
  siteUrl?: string;
}>();

const emit = defineEmits(['close']);

const shareCardRef = ref<HTMLElement | null>(null);
const qrCodeRef = ref<HTMLCanvasElement | null>(null);
const selectedTheme = ref('gradient-purple');
const showToast = ref(false);
const toastMessage = ref('');

// 主题选项
const themeOptions = [
  { label: '梦幻紫', value: 'gradient-purple' },
  { label: '活力橙', value: 'gradient-orange' },
  { label: '清新绿', value: 'gradient-green' },
  { label: '深邃蓝', value: 'gradient-blue' }
];

// 励志语句列表
const motivationQuotes = [
  '每一天的坚持，都是通往成功的一步',
  '今日的努力，是明日的底气',
  '积跬步，至千里；积小流，成江海',
  '自律给我自由，坚持铸就非凡',
  '不积跬步，无以至千里',
  '千里之行，始于足下'
];

// 随机选择励志语句
const motivationQuote = computed(() => {
  const index = props.selectedDate.getDate() % motivationQuotes.length;
  return motivationQuotes[index];
});

// 统计数据
const stats = computed(() => {
  const completedCheckIns = props.checkIns.filter(c => c.completed).length;
  const completedTodos = props.todos.filter(t => t.completed).length;
  return {
    completedCheckIns,
    totalCheckIns: props.checkIns.length,
    completedTodos,
    totalTodos: props.todos.length,
    documentUpdates: props.documents.length
  };
});

// 高亮项目
const highlightItems = computed(() => {
  const items: Array<{ title: string; type: string; streak?: number }> = [];

  // 添加已完成的打卡
  props.checkIns
    .filter(c => c.completed)
    .forEach(c => {
      items.push({
        title: c.title,
        type: c.type,
        streak: c.streak
      });
    });

  // 添加已完成的待办
  props.todos
    .filter(t => t.completed)
    .slice(0, 2)
    .forEach(t => {
      items.push({
        title: t.title,
        type: 'todo'
      });
    });

  return items;
});

// 用户名
const userName = computed(() => props.userName || '修炼者');

// 是否是范围模式（周/月/年/范围）
const isRangeMode = computed(() => props.dateMode !== 'daily');

// 范围模式的统计数据
const rangeStats = computed(() => {
  if (!props.summaryData) {
    return {
      checkInRate: 0,
      todoRate: 0,
      activeDays: 0,
      totalDays: 0,
      maxStreak: 0,
      totalDocs: 0
    };
  }
  const s = props.summaryData;
  return {
    checkInRate: s.totalCheckIns > 0 ? Math.round((s.completedCheckIns / s.totalCheckIns) * 100) : 0,
    todoRate: s.totalTodos > 0 ? Math.round((s.completedTodos / s.totalTodos) * 100) : 0,
    activeDays: s.activeDays,
    totalDays: s.totalDays,
    maxStreak: s.maxStreak,
    totalDocs: s.totalDocs
  };
});

// 范围模式的亮点
const rangeHighlights = computed(() => {
  return props.summaryData?.highlights || [];
});

// 格式化日期（单天）
const formatDateForCard = (date: Date) => {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
  return `${year}.${month}.${day} 周${weekDays[date.getDay()]}`;
};

// 根据日期模式显示不同的日期文本
const displayDateText = computed(() => {
  if (props.dateMode === 'daily') {
    return formatDateForCard(props.selectedDate);
  } else if (props.dateMode === 'weekly' && props.startDate && props.endDate) {
    const startMonth = props.startDate.getMonth() + 1;
    const startDay = props.startDate.getDate();
    const endMonth = props.endDate.getMonth() + 1;
    const endDay = props.endDate.getDate();
    return `${startMonth}.${startDay} - ${endMonth}.${endDay}`;
  } else if (props.dateMode === 'monthly' && props.startDate) {
    const year = props.startDate.getFullYear();
    const month = props.startDate.getMonth() + 1;
    return `${year}年${month}月`;
  } else if (props.dateMode === 'yearly' && props.startDate) {
    return `${props.startDate.getFullYear()}年`;
  } else if (props.dateMode === 'range' && props.startDate && props.endDate) {
    const startMonth = props.startDate.getMonth() + 1;
    const startDay = props.startDate.getDate();
    const endMonth = props.endDate.getMonth() + 1;
    const endDay = props.endDate.getDate();
    return `${startMonth}.${startDay} - ${endMonth}.${endDay}`;
  }
  return formatDateForCard(props.selectedDate);
});

// 根据日期模式显示亮点区域标题
const highlightSectionTitle = computed(() => {
  switch (props.dateMode) {
    case 'daily': return '今日亮点';
    case 'weekly': return '本周亮点';
    case 'monthly': return '本月亮点';
    case 'yearly': return '全年亮点';
    case 'range': return '期间亮点';
    default: return '今日亮点';
  }
});

// 根据日期模式生成文件名
const getFileName = () => {
  if (props.dateMode === 'daily') {
    return `日志回顾-${formatDateForCard(props.selectedDate)}`;
  } else if (props.dateMode === 'weekly' && props.startDate && props.endDate) {
    const start = `${props.startDate.getMonth() + 1}.${props.startDate.getDate()}`;
    const end = `${props.endDate.getMonth() + 1}.${props.endDate.getDate()}`;
    return `周报-${start}-${end}`;
  } else if (props.dateMode === 'monthly' && props.startDate) {
    return `月报-${props.startDate.getFullYear()}年${props.startDate.getMonth() + 1}月`;
  } else if (props.dateMode === 'yearly' && props.startDate) {
    return `年报-${props.startDate.getFullYear()}年`;
  } else if (props.dateMode === 'range' && props.startDate && props.endDate) {
    const start = `${props.startDate.getMonth() + 1}.${props.startDate.getDate()}`;
    const end = `${props.endDate.getMonth() + 1}.${props.endDate.getDate()}`;
    return `日志回顾-${start}-${end}`;
  }
  return `日志回顾-${formatDateForCard(props.selectedDate)}`;
};

// 生成二维码
const generateQRCode = async () => {
  if (!qrCodeRef.value) return;

  // 测试用：写死百度地址
  const url = 'https://www.baidu.com';

  try {
    await QRCode.toCanvas(qrCodeRef.value, url, {
      width: 80,
      margin: 1,
      color: {
        dark: '#1a1a1a',
        light: '#ffffff'
      }
    });
  } catch (error) {
    console.error('生成二维码失败:', error);
  }
};

// 生成画布
const generateCanvas = async () => {
  if (!shareCardRef.value) return null;

  try {
    return await html2canvas(shareCardRef.value, {
      scale: 2,
      backgroundColor: null,
      logging: false,
      useCORS: true
    });
  } catch (error) {
    console.error('生成图片失败:', error);
    return null;
  }
};

// 下载卡片
const downloadCard = async () => {
  const canvas = await generateCanvas();
  if (!canvas) {
    showToastMessage('生成图片失败，请重试');
    return;
  }

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `${getFileName()}.png`;
  link.href = dataUrl;
  link.click();

  showToastMessage('图片已保存');
};

// 复制卡片
const copyCard = async () => {
  const canvas = await generateCanvas();
  if (!canvas) {
    showToastMessage('生成图片失败，请重试');
    return;
  }

  try {
    canvas.toBlob(async (blob) => {
      if (!blob) {
        showToastMessage('生成图片失败');
        return;
      }

      const item = new ClipboardItem({ 'image/png': blob });
      await navigator.clipboard.write([item]);
      showToastMessage('图片已复制到剪贴板');
    });
  } catch (error) {
    console.error('复制失败:', error);
    showToastMessage('复制失败，请使用保存图片');
  }
};

// 显示提示
const showToastMessage = (message: string) => {
  toastMessage.value = message;
  showToast.value = true;
  setTimeout(() => {
    showToast.value = false;
  }, 2000);
};

// 监听主题变化重新生成二维码
watch(selectedTheme, () => {
  generateQRCode();
});

onMounted(() => {
  generateQRCode();
});
</script>

<style scoped lang="less">
.share-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  padding: 20px;
}

.share-modal-container {
  background: var(--color-bg-primary);
  border-radius: 20px;
  max-width: 900px;
  width: 100%;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  overflow: hidden;
  position: relative;
}

.share-content-wrapper {
  display: flex;
}

// 左侧卡片预览
.card-preview-section {
  flex: 1;
  padding: 32px;
  background: var(--color-bg-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
}

// 分享卡片样式
.share-card {
  width: 320px;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);

  // 主题样式
  &.gradient-purple {
    .card-header .header-bg {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }
    .highlight-dot.lianTi { background: #10b981; }
    .highlight-dot.lianJi { background: #6366f1; }
    .highlight-dot.lianShen { background: #f59e0b; }
    .highlight-dot.todo { background: #8b5cf6; }
  }

  &.gradient-orange {
    .card-header .header-bg {
      background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
    }
  }

  &.gradient-green {
    .card-header .header-bg {
      background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
    }
  }

  &.gradient-blue {
    .card-header .header-bg {
      background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
    }
  }
}

.card-header {
  position: relative;
  padding: 24px;
  color: white;

  .header-bg {
    position: absolute;
    inset: 0;
    z-index: 0;
  }

  .header-content {
    position: relative;
    z-index: 1;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
}

.brand-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-logo {
  width: 36px;
  height: 36px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;

  .logo-icon {
    width: 20px;
    height: 20px;
  }
}

.brand-name {
  font-size: 18px;
  font-weight: 700;
}

.date-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.2);
  padding: 8px 14px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 500;

  .date-icon {
    width: 14px;
    height: 14px;
  }
}

.card-body {
  background: var(--color-bg-card);
  padding: 24px;
}

.stats-summary {
  display: flex;
  justify-content: space-around;
  align-items: center;
  padding: 16px 0;
  margin-bottom: 20px;
  background: var(--color-bg-secondary);
  border-radius: 12px;
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: var(--color-text-primary);
}

.stat-label {
  font-size: 12px;
  color: var(--color-text-secondary);
  margin-top: 4px;
}

.stat-divider {
  width: 1px;
  height: 40px;
  background: var(--color-border);
}

.highlights-section {
  margin-bottom: 20px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: 12px;

  .section-icon {
    width: 16px;
    height: 16px;
    color: #10b981;
  }
}

.highlights-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.highlight-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: var(--color-bg-secondary);
  border-radius: 10px;
  font-size: 14px;
}

.highlight-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;

  &.lianTi { background: #10b981; }
  &.lianJi { background: #6366f1; }
  &.lianShen { background: #f59e0b; }
  &.todo { background: #8b5cf6; }
}

.highlight-text {
  flex: 1;
  color: var(--color-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.highlight-streak {
  font-size: 12px;
  color: #f59e0b;
  background: #fef3c7;
  padding: 2px 8px;
  border-radius: 10px;
}

.more-hint {
  text-align: center;
  font-size: 12px;
  color: var(--color-text-tertiary);
  padding: 8px;
}

// ===== 范围视图样式 =====
.range-metrics {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 20px;
}

.metric-row {
  display: flex;
  gap: 10px;

  &.single {
    justify-content: center;
  }
}

.metric-box {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  background: var(--color-bg-secondary);
  border-radius: 10px;

  &.wide {
    max-width: 160px;
  }
}

.metric-icon {
  width: 32px;
  height: 32px;
  padding: 6px;
  border-radius: 8px;

  &.purple { background: #f3e8ff; color: #8b5cf6; }
  &.blue { background: #e0e7ff; color: #6366f1; }
  &.orange { background: #ffedd5; color: #f97316; }
  &.green { background: #dcfce7; color: #22c55e; }
  &.teal { background: #ccfbf1; color: #14b8a6; }
}

.metric-info {
  flex: 1;
}

.metric-info .metric-value {
  font-size: 18px;
  font-weight: 700;
  color: var(--color-text-primary);
  line-height: 1.2;
}

.metric-info .metric-label {
  font-size: 11px;
  color: var(--color-text-secondary);
  margin-top: 2px;
}

.section-icon.gold {
  color: #f59e0b;
}

.highlight-item.range {
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;

  .highlight-content {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .highlight-subtitle {
    font-size: 12px;
    color: var(--color-text-secondary);
  }
}

.motivation-quote {
  position: relative;
  padding: 16px 20px;
  background: linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%);
  border-radius: 12px;
  margin-bottom: 8px;
}

.quote-mark {
  position: absolute;
  top: 8px;
  left: 12px;
  font-size: 32px;
  color: #d1d5db;
  font-family: Georgia, serif;
  line-height: 1;
}

.quote-text {
  margin: 0;
  padding-left: 20px;
  font-size: 13px;
  color: var(--color-text-secondary);
  line-height: 1.6;
  font-style: italic;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  background: var(--color-bg-secondary);
  border-top: 1px dashed var(--color-border);
}

.footer-left {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.user-avatar {
  width: 28px;
  height: 28px;
  background: var(--color-bg-hover);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;

  .avatar-icon {
    width: 16px;
    height: 16px;
    color: var(--color-text-secondary);
  }
}

.user-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
}

.scan-hint {
  font-size: 11px;
  color: var(--color-text-tertiary);
}

.qr-section {
  background: white;
  padding: 6px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.qr-canvas {
  display: block;
  width: 80px;
  height: 80px;
}

// 右侧控制面板
.control-panel {
  width: 320px;
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;

  h2 {
    font-size: 20px;
    font-weight: 600;
    color: var(--color-text-primary);
    margin: 0;
  }
}

.close-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: var(--color-bg-secondary);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: var(--color-bg-hover);
  }

  .close-icon {
    width: 20px;
    height: 20px;
    color: var(--color-text-secondary);
  }
}

.theme-selector, .share-methods {
  h3 {
    font-size: 14px;
    font-weight: 600;
    color: var(--color-text-secondary);
    margin: 0 0 12px 0;
  }
}

.theme-options {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.theme-option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border: 2px solid var(--color-border);
  border-radius: 12px;
  background: var(--color-bg-card);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: var(--color-text-secondary);
  }

  &.active {
    border-color: #6366f1;
    background: #f5f3ff;
  }

  .theme-preview {
    width: 24px;
    height: 24px;
    border-radius: 6px;
  }

  .theme-name {
    font-size: 13px;
    color: var(--color-text-primary);
  }

  &.gradient-purple .theme-preview {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  }

  &.gradient-orange .theme-preview {
    background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  }

  &.gradient-green .theme-preview {
    background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  }

  &.gradient-blue .theme-preview {
    background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  }
}

.method-buttons {
  display: flex;
  gap: 12px;
}

.method-btn {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 16px;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: var(--color-bg-card);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: #6366f1;
    background: var(--color-bg-hover);
  }

  .method-icon {
    width: 24px;
    height: 24px;
    color: #6366f1;
  }

  span {
    font-size: 13px;
    color: var(--color-text-primary);
  }
}

.action-buttons {
  display: flex;
  gap: 12px;
  margin-top: auto;
}

.btn-cancel {
  flex: 1;
  padding: 14px;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: var(--color-bg-card);
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: var(--color-bg-hover);
  }
}

.btn-download {
  flex: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 14px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  font-size: 14px;
  font-weight: 600;
  color: white;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
  }

  .btn-icon {
    width: 18px;
    height: 18px;
  }
}

// Toast 提示
.toast {
  position: absolute;
  bottom: -60px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  background: rgba(0, 0, 0, 0.8);
  color: white;
  border-radius: 30px;
  font-size: 14px;
  opacity: 0;
  transition: all 0.3s;
  pointer-events: none;

  &.show {
    bottom: 24px;
    opacity: 1;
  }

  .toast-icon {
    width: 18px;
    height: 18px;
    color: #10b981;
  }
}

// 响应式
@media (max-width: 768px) {
  .share-content-wrapper {
    flex-direction: column;
  }

  .card-preview-section {
    padding: 24px;
  }

  .control-panel {
    width: 100%;
  }

  .share-card {
    width: 100%;
    max-width: 320px;
  }
}
</style>

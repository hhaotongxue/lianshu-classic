<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  Circle,
  FileText,
  Clock,
  ChevronDown,
  ChevronUp,
  CalendarDays,
  ListTodo,
  BookOpen,
  Sparkles,
  Share2,
  LayoutGrid,
  List
} from 'lucide-vue-next';
import DailyLogShareModal from './DailyLogShareModal.vue';
import DailyLogRangeView from './DailyLogRangeView.vue';
import { getActivityByDayAPI } from '@/api/cultivation/activity-review/activityReviewApi.ts';
import type { ActivityLogVo, ActivityStatistics } from '@/api/cultivation/activity-review/activityReviewData.ts';
import { SourceType, CultivateType } from '@/core/enums';

// 日期选择模式
type DateMode = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'range';
const dateMode = ref<DateMode>('daily');

// 每日视图的展示模式：按分类 / 按时间
type DailyViewMode = 'category' | 'timeline';
const dailyViewMode = ref<DailyViewMode>('category');

// 当前选中的日期
const selectedDate = ref(new Date());
const rangeStart = ref<Date | null>(null);
const rangeEnd = ref<Date | null>(null);

// 周选择相关
const selectedYear = ref(new Date().getFullYear());
const selectedWeek = ref(getWeekNumber(new Date()));

// 月选择相关
const selectedMonth = ref(new Date().getMonth());
const selectedMonthYear = ref(new Date().getFullYear());

// 年选择相关
const selectedYearForYearly = ref(new Date().getFullYear());

// 获取某个日期是一年中的第几周
function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

// 根据年份和周数获取该周的起止日期
function getWeekDateRange(year: number, week: number): { start: Date; end: Date } {
  // 该年第一天
  const jan1 = new Date(year, 0, 1);
  // 该年第一周的第一天（周一）
  const dayOfWeek = jan1.getDay() || 7; // 周日为7
  const firstMonday = new Date(year, 0, 1 + (dayOfWeek <= 4 ? 1 - dayOfWeek : 8 - dayOfWeek));

  // 目标周的第一天
  const weekStart = new Date(firstMonday);
  weekStart.setDate(firstMonday.getDate() + (week - 1) * 7);

  // 目标周的最后一天
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);

  return { start: weekStart, end: weekEnd };
}

// 获取某年的总周数
function getTotalWeeksInYear(year: number): number {
  const dec31 = new Date(year, 11, 31);
  return getWeekNumber(dec31);
}

// 周选择的显示文本
const weekDisplayText = computed(() => {
  const { start, end } = getWeekDateRange(selectedYear.value, selectedWeek.value);
  const startStr = `${start.getMonth() + 1}月${start.getDate()}日`;
  const endStr = `${end.getMonth() + 1}月${end.getDate()}日`;
  return `${selectedYear.value}年 第${selectedWeek.value}周 (${startStr} - ${endStr})`;
});

// 月选择的显示文本
const monthDisplayText = computed(() => {
  return `${selectedMonthYear.value}年${selectedMonth.value + 1}月`;
});

// 年选择的显示文本
const yearDisplayText = computed(() => {
  return `${selectedYearForYearly.value}年`;
});

// 切换周
const prevWeek = () => {
  if (selectedWeek.value > 1) {
    selectedWeek.value--;
  } else {
    selectedYear.value--;
    selectedWeek.value = getTotalWeeksInYear(selectedYear.value);
  }
};

const nextWeek = () => {
  const totalWeeks = getTotalWeeksInYear(selectedYear.value);
  if (selectedWeek.value < totalWeeks) {
    selectedWeek.value++;
  } else {
    selectedYear.value++;
    selectedWeek.value = 1;
  }
};

// 切换月
const prevMonthNav = () => {
  if (selectedMonth.value > 0) {
    selectedMonth.value--;
  } else {
    selectedMonthYear.value--;
    selectedMonth.value = 11;
  }
};

const nextMonthNav = () => {
  if (selectedMonth.value < 11) {
    selectedMonth.value++;
  } else {
    selectedMonthYear.value++;
    selectedMonth.value = 0;
  }
};

// 切换年
const prevYearNav = () => {
  selectedYearForYearly.value--;
};

const nextYearNav = () => {
  selectedYearForYearly.value++;
};

// 获取年份的起止日期
const getYearDateRange = computed(() => {
  const start = new Date(selectedYearForYearly.value, 0, 1);
  const end = new Date(selectedYearForYearly.value, 11, 31);
  return { start, end };
});

// 获取月份的起止日期
const getMonthDateRange = computed(() => {
  const start = new Date(selectedMonthYear.value, selectedMonth.value, 1);
  const end = new Date(selectedMonthYear.value, selectedMonth.value + 1, 0);
  return { start, end };
});

// 日历显示控制
const showCalendar = ref(false);
const calendarMonth = ref(new Date());

// 展开/折叠状态
const expandedSections = ref<Record<string, boolean>>({
  checkIns: true,
  todos: true,
  documents: true
});

// 加载状态
const loading = ref(false);

// 实际数据 - 从API获取
const activityLogs = ref<ActivityLogVo[]>([]);
const activityStats = ref<ActivityStatistics>({});

// 模拟数据（暂时保留用于测试）
const mockCheckIns = ref([
  {
    id: '1',
    title: '晨跑 5 公里',
    type: 'lianTi',
    typeName: '炼体',
    completed: true,
    completedAt: '07:30',
    description: '今天状态不错，配速稳定在 6 分钟左右，心率控制在 140-150 之间。跑完后做了 10 分钟拉伸。',
    streak: 15
  },
  {
    id: '2',
    title: '阅读《深度工作》',
    type: 'lianShen',
    typeName: '炼神',
    completed: true,
    completedAt: '09:15',
    description: '读完了第三章，关于"深度工作是有意义的"。作者从神经科学、心理学和哲学三个角度论证了深度工作的价值。',
    streak: 7
  },
  {
    id: '3',
    title: 'LeetCode 每日一题',
    type: 'lianJi',
    typeName: '炼技',
    completed: false,
    completedAt: null,
    description: '今天的题目是动态规划，难度中等。',
    streak: 0
  }
]);

const mockTodos = ref([
  {
    id: '1',
    title: '完成项目周报',
    completed: true,
    completedAt: '14:00',
    priority: 'high',
    tags: ['工作', '周报']
  },
  {
    id: '2',
    title: '回复客户邮件',
    completed: true,
    completedAt: '15:30',
    priority: 'medium',
    tags: ['工作', '沟通']
  },
  {
    id: '3',
    title: '准备明天的会议材料',
    completed: false,
    completedAt: null,
    priority: 'high',
    tags: ['工作', '会议']
  },
  {
    id: '4',
    title: '整理书桌',
    completed: false,
    completedAt: null,
    priority: 'low',
    tags: ['生活']
  }
]);

const mockDocuments = ref([
  {
    id: '1',
    title: '项目技术方案 v2.0',
    book: '工作笔记',
    updatedAt: '10:30',
    changeType: 'update',
    summary: '更新了数据库设计部分，添加了索引优化方案...'
  },
  {
    id: '2',
    title: '读书笔记：深度工作',
    book: '读书笔记',
    updatedAt: '09:45',
    changeType: 'create',
    summary: '新建文档，记录第三章的核心观点和个人思考...'
  },
  {
    id: '3',
    title: 'Vue 3 组合式 API 学习',
    book: '技术学习',
    updatedAt: '16:20',
    changeType: 'update',
    summary: '补充了 watchEffect 和 watch 的区别，添加了实际使用案例...'
  }
]);

// 格式化日期
const formatDate = (date: Date) => {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const weekDay = weekDays[date.getDay()];
  return `${year}年${month}月${day}日 ${weekDay}`;
};

const formatShortDate = (date: Date) => {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return `${month}月${day}日`;
};

// 格式化日期为 yyyy-MM-dd 格式
const formatDateToYYYYMMDD = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// 加载每日活动数据
const loadDailyActivity = async () => {
  if (dateMode.value !== 'daily') return;

  loading.value = true;
  try {
    const dateStr = formatDateToYYYYMMDD(selectedDate.value);
    const response = await getActivityByDayAPI(dateStr);

    if (response.code === 200 && response.data) {
      activityLogs.value = response.data.logs || [];
      activityStats.value = response.data.statistics || {};
    }
  } catch (error) {
    console.error('加载每日活动数据失败:', error);
    // 失败时使用空数据
    activityLogs.value = [];
    activityStats.value = {};
  } finally {
    loading.value = false;
  }
};

// 监听日期变化，重新加载数据
watch(selectedDate, () => {
  if (dateMode.value === 'daily') {
    loadDailyActivity();
  }
}, { immediate: true });

// 监听日期模式变化
watch(dateMode, (newMode) => {
  if (newMode === 'daily') {
    loadDailyActivity();
  }
});

// 计算显示的日期文本
const displayDateText = computed(() => {
  switch (dateMode.value) {
    case 'daily':
      return formatDate(selectedDate.value);
    case 'weekly':
      return weekDisplayText.value;
    case 'monthly':
      return monthDisplayText.value;
    case 'range':
      if (rangeStart.value && rangeEnd.value) {
        return `${formatShortDate(rangeStart.value)} - ${formatShortDate(rangeEnd.value)}`;
      }
      return '选择日期范围';
    default:
      return '';
  }
});

// 判断是否是今天
const isToday = (date: Date) => {
  const today = new Date();
  return date.toDateString() === today.toDateString();
};

// 日历相关
const calendarDays = computed(() => {
  const year = calendarMonth.value.getFullYear();
  const month = calendarMonth.value.getMonth();

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  const days: Array<{ date: Date; isCurrentMonth: boolean; isSelected: boolean; isInRange: boolean; isToday: boolean }> = [];

  // 上个月的日期
  const startPadding = firstDay.getDay();
  for (let i = startPadding - 1; i >= 0; i--) {
    const date = new Date(year, month, -i);
    days.push({
      date,
      isCurrentMonth: false,
      isSelected: false,
      isInRange: false,
      isToday: false
    });
  }

  // 当月日期
  for (let i = 1; i <= lastDay.getDate(); i++) {
    const date = new Date(year, month, i);
    const isSelected = dateMode.value === 'daily'
      ? date.toDateString() === selectedDate.value.toDateString()
      : (rangeStart.value?.toDateString() === date.toDateString() || rangeEnd.value?.toDateString() === date.toDateString());

    let isInRange = false;
    if (dateMode.value === 'range' && rangeStart.value && rangeEnd.value) {
      isInRange = date >= rangeStart.value && date <= rangeEnd.value;
    }

    days.push({
      date,
      isCurrentMonth: true,
      isSelected,
      isInRange,
      isToday: isToday(date)
    });
  }

  // 下个月的日期
  const endPadding = 42 - days.length;
  for (let i = 1; i <= endPadding; i++) {
    const date = new Date(year, month + 1, i);
    days.push({
      date,
      isCurrentMonth: false,
      isSelected: false,
      isInRange: false,
      isToday: false
    });
  }

  return days;
});

// 切换月份（日历用）
const prevMonth = () => {
  calendarMonth.value = new Date(calendarMonth.value.getFullYear(), calendarMonth.value.getMonth() - 1);
};

const nextMonth = () => {
  calendarMonth.value = new Date(calendarMonth.value.getFullYear(), calendarMonth.value.getMonth() + 1);
};

// 切换日期（每天模式）
const prevDay = () => {
  const newDate = new Date(selectedDate.value);
  newDate.setDate(newDate.getDate() - 1);
  selectedDate.value = newDate;
};

const nextDay = () => {
  const newDate = new Date(selectedDate.value);
  newDate.setDate(newDate.getDate() + 1);
  selectedDate.value = newDate;
};

// 跳转到今天
const goToToday = () => {
  selectedDate.value = new Date();
};

// 选择日期
const selectDate = (date: Date) => {
  if (dateMode.value === 'daily') {
    selectedDate.value = date;
    showCalendar.value = false;
  } else {
    if (!rangeStart.value || (rangeStart.value && rangeEnd.value)) {
      rangeStart.value = date;
      rangeEnd.value = null;
    } else {
      if (date < rangeStart.value) {
        rangeEnd.value = rangeStart.value;
        rangeStart.value = date;
      } else {
        rangeEnd.value = date;
      }
      showCalendar.value = false;
    }
  }
};

// 切换日期模式
const switchDateMode = (mode: DateMode) => {
  dateMode.value = mode;
  showCalendar.value = false;
  if (mode === 'daily') {
    rangeStart.value = null;
    rangeEnd.value = null;
  } else if (mode === 'weekly') {
    // 设置为当前日期所在周
    selectedYear.value = new Date().getFullYear();
    selectedWeek.value = getWeekNumber(new Date());
  } else if (mode === 'monthly') {
    // 设置为当前月份
    selectedMonthYear.value = new Date().getFullYear();
    selectedMonth.value = new Date().getMonth();
  } else if (mode === 'yearly') {
    // 设置为当前年份
    selectedYearForYearly.value = new Date().getFullYear();
  } else if (mode === 'range') {
    // 默认选择当月1号到今天
    const today = new Date();
    rangeStart.value = new Date(today.getFullYear(), today.getMonth(), 1);
    rangeEnd.value = today;
    // 日历也显示当月
    calendarMonth.value = new Date(today.getFullYear(), today.getMonth());
  }
};

// 切换展开状态
const toggleSection = (section: string) => {
  expandedSections.value[section] = !expandedSections.value[section];
};

// 获取类型颜色
const getTypeColor = (type: string) => {
  const colors: Record<string, string> = {
    lianTi: '#10b981',
    lianJi: '#6366f1',
    lianShen: '#f59e0b'
  };
  return colors[type] || '#6b7280';
};

// 获取优先级样式
const getPriorityClass = (priority: string) => {
  return `priority-${priority}`;
};

// 获取变更类型文本
const getChangeTypeText = (type: string) => {
  const texts: Record<string, string> = {
    create: '新建',
    update: '更新',
    delete: '删除'
  };
  return texts[type] || type;
};

// 统计数据
const stats = computed(() => {
  // 优先使用API返回的统计数据
  if (activityStats.value && Object.keys(activityStats.value).length > 0) {
    return {
      checkInRate: activityStats.value.checkInTotal && activityStats.value.checkInTotal > 0
        ? Math.round((activityStats.value.checkInCount || 0) / activityStats.value.checkInTotal * 100)
        : 0,
      completedCheckIns: activityStats.value.checkInCount || 0,
      totalCheckIns: activityStats.value.checkInTotal || 0,
      todoRate: activityStats.value.todoTotal && activityStats.value.todoTotal > 0
        ? Math.round((activityStats.value.todoCount || 0) / activityStats.value.todoTotal * 100)
        : 0,
      completedTodos: activityStats.value.todoCount || 0,
      totalTodos: activityStats.value.todoTotal || 0,
      documentUpdates: activityStats.value.documentCount || 0
    };
  }

  // 降级：使用模拟数据
  const completedCheckIns = mockCheckIns.value.filter(c => c.completed).length;
  const totalCheckIns = mockCheckIns.value.length;
  const completedTodos = mockTodos.value.filter(t => t.completed).length;
  const totalTodos = mockTodos.value.length;
  const documentUpdates = mockDocuments.value.length;

  return {
    checkInRate: totalCheckIns > 0 ? Math.round((completedCheckIns / totalCheckIns) * 100) : 0,
    completedCheckIns,
    totalCheckIns,
    todoRate: totalTodos > 0 ? Math.round((completedTodos / totalTodos) * 100) : 0,
    completedTodos,
    totalTodos,
    documentUpdates
  };
});

// 按时间排序的所有活动（时间线视图用）
const timelineItems = computed(() => {
  const items: Array<{
    id: string;
    type: 'checkIn' | 'todo' | 'document';
    time: string;
    data: any;
  }> = [];

  // 优先使用API数据
  if (activityLogs.value.length > 0) {
    activityLogs.value.forEach(log => {
      let itemType: 'checkIn' | 'todo' | 'document' = 'document';

      // 根据sourceType判断类型
      if (log.sourceType === SourceType.CHECK_IN.value) {
        itemType = 'checkIn';
      } else if (log.sourceType === SourceType.PLAN.value || log.sourceType === SourceType.FLASH.value || log.actionType?.includes('todo')) {
        itemType = 'todo';
      } else if (log.sourceType === SourceType.DOCUMENT.value || log.sourceType === SourceType.BOOK.value) {
        itemType = 'document';
      }

      const time = log.completedAt || log.createTime || '23:59';
      const timeStr = time.includes(':') ? time.substring(time.indexOf(' ') + 1, time.lastIndexOf(':')) : '23:59';

      items.push({
        id: `${itemType}-${log.id}`,
        type: itemType,
        time: timeStr,
        data: {
          ...log,
          // 为兼容模板，添加一些映射字段
          title: log.title,
          completed: log.completed,
          description: log.summary,
          type: log.cultivateType === CultivateType.SKILL_CULTIVATION.value ? 'lianJi' : log.cultivateType === CultivateType.PHYSICAL_CULTIVATION.value ? 'lianTi' : 'lianShen',
          typeName: log.cultivateType === CultivateType.SKILL_CULTIVATION.value ? CultivateType.SKILL_CULTIVATION.name : log.cultivateType === CultivateType.PHYSICAL_CULTIVATION.value ? CultivateType.PHYSICAL_CULTIVATION.name : CultivateType.SPIRITUAL_CULTIVATION.name,
          streak: log.extraData?.streak || 0,
          priority: log.extraData?.priority || log.extraData?.flashType === 1 ? 'high' : 'medium',
          tags: log.tags || [],
          book: log.extraData?.bookTitle || '未分类',
          changeType: log.actionType?.includes('create') ? 'create' : 'update'
        }
      });
    });
  } else {
    // 降级：使用模拟数据
    // 添加打卡记录
    mockCheckIns.value.forEach(checkIn => {
      items.push({
        id: `checkin-${checkIn.id}`,
        type: 'checkIn',
        time: checkIn.completedAt || '23:59',
        data: checkIn
      });
    });

    // 添加待办事项
    mockTodos.value.forEach(todo => {
      items.push({
        id: `todo-${todo.id}`,
        type: 'todo',
        time: todo.completedAt || '23:59',
        data: todo
      });
    });

    // 添加文档更新
    mockDocuments.value.forEach(doc => {
      items.push({
        id: `doc-${doc.id}`,
        type: 'document',
        time: doc.updatedAt || '23:59',
        data: doc
      });
    });
  }

  // 按时间排序（早到晚）
  return items.sort((a, b) => {
    const timeA = a.time.replace(':', '');
    const timeB = b.time.replace(':', '');
    return parseInt(timeA) - parseInt(timeB);
  });
});

// 从API数据中提取打卡记录 (sourceType === check_in)
const checkInsFromAPI = computed(() => {
  return activityLogs.value.filter(log => log.sourceType === SourceType.CHECK_IN.value).map(log => ({
    id: log.id,
    title: log.title,
    type: log.cultivateType === 'SKILL' ? 'lianJi' : log.cultivateType === 'PHYSICAL' ? 'lianTi' : 'lianShen',
    typeName: log.cultivateType === 'SKILL' ? '炼技' : log.cultivateType === 'PHYSICAL' ? '炼体' : '炼神',
    completed: log.completed,
    completedAt: log.completedAt ? new Date(log.completedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : null,
    description: log.summary,
    streak: log.extraData?.streak || 0
  }));
});

// 从API数据中提取待办记录 (sourceType === plan, flash)
const todosFromAPI = computed(() => {
  return activityLogs.value.filter(log => log.sourceType === SourceType.PLAN.value || log.sourceType === SourceType.FLASH.value || log.actionType?.includes('todo')).map(log => ({
    id: log.id,
    title: log.title,
    completed: log.completed,
    completedAt: log.completedAt ? new Date(log.completedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : null,
    priority: log.extraData?.priority || log.extraData?.flashType === 1 ? 'high' : 'medium',
    tags: log.tags || []
  }));
});

// 从API数据中提取文档记录 (sourceType === document, book)
const documentsFromAPI = computed(() => {
  return activityLogs.value.filter(log => log.sourceType === SourceType.DOCUMENT.value || log.sourceType === SourceType.BOOK.value).map(log => ({
    id: log.id,
    title: log.title,
    book: log.extraData?.bookTitle || '未分类',
    updatedAt: log.createTime ? new Date(log.createTime).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '',
    changeType: log.actionType?.includes('create') ? 'create' : 'update',
    summary: log.summary
  }));
});

// 合并数据：优先使用API数据，如果API数据为空则使用模拟数据
const displayCheckIns = computed(() => {
  return activityLogs.value.length > 0 ? checkInsFromAPI.value : mockCheckIns.value;
});

const displayTodos = computed(() => {
  return activityLogs.value.length > 0 ? todosFromAPI.value : mockTodos.value;
});

const displayDocuments = computed(() => {
  return activityLogs.value.length > 0 ? documentsFromAPI.value : mockDocuments.value;
});

// 分享模态框状态
const showShareModal = ref(false);

// 获取导出时的起止日期
const shareStartDate = computed(() => {
  switch (dateMode.value) {
    case 'daily':
      return selectedDate.value;
    case 'weekly':
      return getWeekDateRange(selectedYear.value, selectedWeek.value).start;
    case 'monthly':
      return getMonthDateRange.value.start;
    case 'yearly':
      return getYearDateRange.value.start;
    case 'range':
      return rangeStart.value || selectedDate.value;
    default:
      return selectedDate.value;
  }
});

const shareEndDate = computed(() => {
  switch (dateMode.value) {
    case 'daily':
      return selectedDate.value;
    case 'weekly':
      return getWeekDateRange(selectedYear.value, selectedWeek.value).end;
    case 'monthly':
      return getMonthDateRange.value.end;
    case 'yearly':
      return getYearDateRange.value.end;
    case 'range':
      return rangeEnd.value || selectedDate.value;
    default:
      return selectedDate.value;
  }
});

// 汇总数据（用于周/月/年/范围导出）
const shareSummaryData = computed(() => {
  // 计算天数
  const start = shareStartDate.value;
  const end = shareEndDate.value;
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const totalDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

  // 如果是每日模式且有API统计数据，使用真实数据
  if (dateMode.value === 'daily' && activityStats.value && Object.keys(activityStats.value).length > 0) {
    const stats = activityStats.value;

    // 从API数据中提取亮点
    const highlights: Array<{ title: string; subtitle: string; type: string }> = [];

    // 添加完成的活动作为亮点
    const completedLogs = activityLogs.value.filter(log => log.completed);
    completedLogs.slice(0, 3).forEach(log => {
      highlights.push({
        title: log.title || '已完成活动',
        subtitle: log.summary || '',
        type: log.sourceType === SourceType.CHECK_IN.value ? 'streak' : log.sourceType === SourceType.PLAN.value ? 'todo' : 'doc'
      });
    });

    return {
      totalCheckIns: stats.checkInTotal || 0,
      completedCheckIns: stats.checkInCount || 0,
      totalTodos: stats.todoTotal || 0,
      completedTodos: stats.todoCount || 0,
      totalDocs: stats.documentCount || 0,
      activeDays: (stats.totalCount || 0) > 0 ? 1 : 0,
      totalDays: 1,
      maxStreak: 15, // 这个需要后端提供
      highlights: highlights.length > 0 ? highlights : [
        { title: `完成 ${stats.checkInCount || 0} 项打卡`, subtitle: '坚持习惯养成', type: 'streak' },
        { title: `完成 ${stats.todoCount || 0} 项待办`, subtitle: '效率提升', type: 'todo' },
        { title: `创建 ${stats.documentCount || 0} 篇文档`, subtitle: '知识积累', type: 'doc' }
      ]
    };
  }

  // 降级：使用模拟数据（用于范围视图或API数据为空时）
  const baseCheckIns = totalDays * 3;
  const baseTodos = totalDays * 2;
  const completedCheckIns = Math.floor(baseCheckIns * 0.85);
  const completedTodos = Math.floor(baseTodos * 0.78);

  return {
    totalCheckIns: baseCheckIns,
    completedCheckIns: completedCheckIns,
    totalTodos: baseTodos,
    completedTodos: completedTodos,
    totalDocs: Math.floor(totalDays * 0.5),
    activeDays: Math.floor(totalDays * 0.9),
    totalDays: totalDays,
    maxStreak: Math.min(15, totalDays),
    highlights: [
      { title: '连续打卡 15 天', subtitle: '习惯养成中', type: 'streak' },
      { title: `完成 ${completedTodos} 项待办`, subtitle: '效率提升', type: 'todo' },
      { title: `创建 ${Math.floor(totalDays * 0.5)} 篇文档`, subtitle: '知识积累', type: 'doc' }
    ]
  };
});

// 打开分享模态框
const openShareModal = () => {
  showShareModal.value = true;
};

// 关闭分享模态框
const closeShareModal = () => {
  showShareModal.value = false;
};
</script>

<template>
  <div class="daily-log-page">
    <!-- 页面头部 -->
    <div class="page-header">
      <!-- 第一行：标题 -->
      <div class="header-title-row">
        <h1 class="page-title">
          <Sparkles class="title-icon" />
          日志回顾
        </h1>
        <p class="page-subtitle">查看每日活动记录，回顾你的成长轨迹</p>
      </div>

      <!-- 第二行：操作区域 -->
      <div class="header-actions-row">
          <!-- 日期选择器 -->
          <div class="date-selector">
            <!-- 模式切换 -->
            <div class="mode-switcher">
              <button
                :class="['mode-btn', { active: dateMode === 'daily' }]"
                @click="switchDateMode('daily')"
              >
                每天
              </button>
              <button
                :class="['mode-btn', { active: dateMode === 'weekly' }]"
                @click="switchDateMode('weekly')"
              >
                每周
              </button>
              <button
                :class="['mode-btn', { active: dateMode === 'monthly' }]"
                @click="switchDateMode('monthly')"
              >
                每月
              </button>
              <button
                :class="['mode-btn', { active: dateMode === 'yearly' }]"
                @click="switchDateMode('yearly')"
              >
                每年
              </button>
              <button
                :class="['mode-btn', { active: dateMode === 'range' }]"
                @click="switchDateMode('range')"
              >
                范围
              </button>
            </div>

            <!-- 每天模式：日期选择器 + 导航按钮 -->
            <template v-if="dateMode === 'daily'">
              <div class="date-nav-group">
                <button class="prominent-nav-btn prev" @click="prevDay">
                  <ChevronLeft />
                  <span>上一天</span>
                </button>
                <div class="date-picker" @click="showCalendar = !showCalendar">
                  <Calendar class="calendar-icon" />
                  <span class="date-text">{{ displayDateText }}</span>
                  <ChevronDown :class="['dropdown-icon', { rotated: showCalendar }]" />
                </div>
                <button class="prominent-nav-btn next" @click="nextDay">
                  <span>下一天</span>
                  <ChevronRight />
                </button>
              </div>

              <!-- 日历弹窗 -->
              <div v-if="showCalendar" class="calendar-dropdown">
                <div class="calendar-header">
                  <button class="nav-btn" @click="prevMonth">
                    <ChevronLeft />
                  </button>
                  <span class="month-year">
                    {{ calendarMonth.getFullYear() }}年{{ calendarMonth.getMonth() + 1 }}月
                  </span>
                  <button class="nav-btn" @click="nextMonth">
                    <ChevronRight />
                  </button>
                </div>

                <div class="calendar-weekdays">
                  <span v-for="day in ['日', '一', '二', '三', '四', '五', '六']" :key="day">{{ day }}</span>
                </div>

                <div class="calendar-grid">
                  <button
                    v-for="(day, index) in calendarDays"
                    :key="index"
                    :class="[
                      'calendar-day',
                      {
                        'other-month': !day.isCurrentMonth,
                        'selected': day.isSelected,
                        'in-range': day.isInRange,
                        'today': day.isToday
                      }
                    ]"
                    @click="selectDate(day.date)"
                  >
                    {{ day.date.getDate() }}
                  </button>
                </div>
              </div>
            </template>

            <!-- 范围模式：日期选择器 -->
            <template v-if="dateMode === 'range'">
              <div class="date-picker" @click="showCalendar = !showCalendar">
                <Calendar class="calendar-icon" />
                <span class="date-text">{{ displayDateText }}</span>
                <ChevronDown :class="['dropdown-icon', { rotated: showCalendar }]" />
              </div>

              <!-- 日历弹窗 -->
              <div v-if="showCalendar" class="calendar-dropdown">
                <div class="calendar-header">
                  <button class="nav-btn" @click="prevMonth">
                    <ChevronLeft />
                  </button>
                  <span class="month-year">
                    {{ calendarMonth.getFullYear() }}年{{ calendarMonth.getMonth() + 1 }}月
                  </span>
                  <button class="nav-btn" @click="nextMonth">
                    <ChevronRight />
                  </button>
                </div>

                <div class="calendar-weekdays">
                  <span v-for="day in ['日', '一', '二', '三', '四', '五', '六']" :key="day">{{ day }}</span>
                </div>

                <div class="calendar-grid">
                  <button
                    v-for="(day, index) in calendarDays"
                    :key="index"
                    :class="[
                      'calendar-day',
                      {
                        'other-month': !day.isCurrentMonth,
                        'selected': day.isSelected,
                        'in-range': day.isInRange,
                        'today': day.isToday
                      }
                    ]"
                    @click="selectDate(day.date)"
                  >
                    {{ day.date.getDate() }}
                  </button>
                </div>
              </div>
            </template>

            <!-- 每周模式：周选择器 + 导航按钮 -->
            <template v-if="dateMode === 'weekly'">
              <div class="date-nav-group">
                <button class="prominent-nav-btn prev" @click="prevWeek">
                  <ChevronLeft />
                  <span>上一周</span>
                </button>
                <div class="week-display">
                  <Calendar class="calendar-icon" />
                  <span class="date-text">{{ weekDisplayText }}</span>
                </div>
                <button class="prominent-nav-btn next" @click="nextWeek">
                  <span>下一周</span>
                  <ChevronRight />
                </button>
              </div>
            </template>

            <!-- 每月模式：月选择器 + 导航按钮 -->
            <template v-if="dateMode === 'monthly'">
              <div class="date-nav-group">
                <button class="prominent-nav-btn prev" @click="prevMonthNav">
                  <ChevronLeft />
                  <span>上一月</span>
                </button>
                <div class="month-display">
                  <Calendar class="calendar-icon" />
                  <span class="date-text">{{ monthDisplayText }}</span>
                </div>
                <button class="prominent-nav-btn next" @click="nextMonthNav">
                  <span>下一月</span>
                  <ChevronRight />
                </button>
              </div>
            </template>

            <!-- 每年模式：年选择器 + 导航按钮 -->
            <template v-if="dateMode === 'yearly'">
              <div class="date-nav-group">
                <button class="prominent-nav-btn prev" @click="prevYearNav">
                  <ChevronLeft />
                  <span>上一年</span>
                </button>
                <div class="year-display">
                  <Calendar class="calendar-icon" />
                  <span class="date-text">{{ yearDisplayText }}</span>
                </div>
                <button class="prominent-nav-btn next" @click="nextYearNav">
                  <span>下一年</span>
                  <ChevronRight />
                </button>
              </div>
            </template>
          </div>

        <!-- 分享按钮 -->
        <button class="share-btn" @click="openShareModal" title="导出分享卡片">
          <Share2 class="share-icon" />
          <span>导出卡片</span>
        </button>
      </div>
    </div>

    <!-- 每天视图 -->
    <template v-if="dateMode === 'daily'">
    <!-- 统计概览 -->
    <div class="stats-overview">
      <div class="stat-card">
        <div class="stat-icon checkin-icon">
          <CheckCircle />
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.completedCheckIns }}/{{ stats.totalCheckIns }}</div>
          <div class="stat-label">打卡完成</div>
        </div>
        <div class="stat-progress">
          <div class="progress-bar" :style="{ width: stats.checkInRate + '%' }"></div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon todo-icon">
          <ListTodo />
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.completedTodos }}/{{ stats.totalTodos }}</div>
          <div class="stat-label">待办完成</div>
        </div>
        <div class="stat-progress">
          <div class="progress-bar todo-bar" :style="{ width: stats.todoRate + '%' }"></div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon doc-icon">
          <FileText />
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.documentUpdates }}</div>
          <div class="stat-label">文档更新</div>
        </div>
      </div>
    </div>

    <!-- 主内容区 - 文档风格卡片 -->
    <div class="document-card">
      <div class="document-header">
        <div class="document-title">
          <CalendarDays class="doc-icon" />
          <span>{{ formatDate(selectedDate) }} 活动记录</span>
        </div>
        <div class="header-right">
          <!-- 视图切换按钮 -->
          <div class="view-mode-switcher">
            <button
              :class="['view-mode-btn', { active: dailyViewMode === 'category' }]"
              @click="dailyViewMode = 'category'"
              title="按分类"
            >
              <LayoutGrid class="view-icon" />
              <span>分类</span>
            </button>
            <button
              :class="['view-mode-btn', { active: dailyViewMode === 'timeline' }]"
              @click="dailyViewMode = 'timeline'"
              title="按时间"
            >
              <List class="view-icon" />
              <span>时间</span>
            </button>
          </div>
        </div>
      </div>

      <div class="document-content">
        <!-- ========== 分类视图 ========== -->
        <template v-if="dailyViewMode === 'category'">
          <!-- 打卡记录部分 -->
          <section class="content-section">
            <div class="section-header" @click="toggleSection('checkIns')">
              <div class="section-title">
                <CheckCircle class="section-icon checkin" />
                <span>打卡记录</span>
                <span class="section-count">{{ displayCheckIns.length }}</span>
              </div>
              <component :is="expandedSections.checkIns ? ChevronUp : ChevronDown" class="toggle-icon" />
            </div>

            <div v-show="expandedSections.checkIns" class="section-content">
              <div v-for="checkIn in displayCheckIns" :key="checkIn.id" class="record-item checkin-item">
                <div class="item-status">
                  <component
                    :is="checkIn.completed ? CheckCircle : Circle"
                    :class="['status-icon', { completed: checkIn.completed }]"
                    :style="{ color: checkIn.completed ? getTypeColor(checkIn.type) : '#d1d5db' }"
                  />
                </div>
                <div class="item-content">
                  <div class="item-header">
                    <span class="item-title">{{ checkIn.title }}</span>
                    <span class="type-badge" :style="{ backgroundColor: getTypeColor(checkIn.type) + '20', color: getTypeColor(checkIn.type) }">
                      {{ checkIn.typeName }}
                    </span>
                    <span v-if="checkIn.streak > 0" class="streak-badge">
                      🔥 {{ checkIn.streak }}天
                    </span>
                  </div>
                  <p class="item-description">{{ checkIn.description }}</p>
                  <div class="item-meta" v-if="checkIn.completedAt">
                    <Clock class="meta-icon" />
                    <span>完成于 {{ checkIn.completedAt }}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- 分隔线 -->
          <div class="section-divider"></div>

          <!-- 待办记录部分 -->
          <section class="content-section">
            <div class="section-header" @click="toggleSection('todos')">
              <div class="section-title">
                <ListTodo class="section-icon todo" />
                <span>待办事项</span>
                <span class="section-count">{{ displayTodos.length }}</span>
              </div>
              <component :is="expandedSections.todos ? ChevronUp : ChevronDown" class="toggle-icon" />
            </div>

            <div v-show="expandedSections.todos" class="section-content">
              <div v-for="todo in displayTodos" :key="todo.id" class="record-item todo-item">
                <div class="item-status">
                  <component
                    :is="todo.completed ? CheckCircle : Circle"
                    :class="['status-icon', { completed: todo.completed }]"
                  />
                </div>
                <div class="item-content">
                  <div class="item-header">
                    <span :class="['item-title', { completed: todo.completed }]">{{ todo.title }}</span>
                    <span :class="['priority-badge', getPriorityClass(todo.priority)]">
                      {{ todo.priority === 'high' ? '高' : todo.priority === 'medium' ? '中' : '低' }}
                    </span>
                  </div>
                  <div class="item-tags">
                    <span v-for="tag in todo.tags" :key="tag" class="tag">{{ tag }}</span>
                  </div>
                  <div class="item-meta" v-if="todo.completedAt">
                    <Clock class="meta-icon" />
                    <span>完成于 {{ todo.completedAt }}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- 分隔线 -->
          <div class="section-divider"></div>

          <!-- 文档更新部分 -->
          <section class="content-section">
            <div class="section-header" @click="toggleSection('documents')">
              <div class="section-title">
                <BookOpen class="section-icon document" />
                <span>文档更新</span>
                <span class="section-count">{{ displayDocuments.length }}</span>
              </div>
              <component :is="expandedSections.documents ? ChevronUp : ChevronDown" class="toggle-icon" />
            </div>

            <div v-show="expandedSections.documents" class="section-content">
              <div v-for="doc in displayDocuments" :key="doc.id" class="record-item document-item">
                <div class="item-status">
                  <FileText class="status-icon doc" />
                </div>
                <div class="item-content">
                  <div class="item-header">
                    <span class="item-title">{{ doc.title }}</span>
                    <span :class="['change-badge', doc.changeType]">
                      {{ getChangeTypeText(doc.changeType) }}
                    </span>
                  </div>
                  <div class="doc-book">
                    <BookOpen class="book-icon" />
                    <span>{{ doc.book }}</span>
                  </div>
                  <p class="item-description doc-summary">{{ doc.summary }}</p>
                  <div class="item-meta">
                    <Clock class="meta-icon" />
                    <span>{{ doc.updatedAt }}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </template>

        <!-- ========== 时间线视图 ========== -->
        <template v-else>
          <div class="timeline-view">
            <div
              v-for="item in timelineItems"
              :key="item.id"
              class="timeline-item"
            >
              <!-- 时间标签 -->
              <div class="timeline-time">
                <Clock class="time-icon" />
                <span>{{ item.time }}</span>
              </div>

              <!-- 时间线连接线 -->
              <div class="timeline-connector">
                <div class="timeline-dot" :class="item.type"></div>
                <div class="timeline-line"></div>
              </div>

              <!-- 内容卡片 -->
              <div class="timeline-content" :class="item.type">
                <!-- 打卡记录 -->
                <template v-if="item.type === 'checkIn'">
                  <div class="timeline-header">
                    <component
                      :is="item.data.completed ? CheckCircle : Circle"
                      :class="['timeline-status-icon', { completed: item.data.completed }]"
                      :style="{ color: item.data.completed ? getTypeColor(item.data.type) : '#d1d5db' }"
                    />
                    <span class="timeline-title">{{ item.data.title }}</span>
                    <span class="type-badge" :style="{ backgroundColor: getTypeColor(item.data.type) + '20', color: getTypeColor(item.data.type) }">
                      {{ item.data.typeName }}
                    </span>
                    <span v-if="item.data.streak > 0" class="streak-badge">
                      🔥 {{ item.data.streak }}天
                    </span>
                  </div>
                  <p class="timeline-description">{{ item.data.description }}</p>
                </template>

                <!-- 待办事项 -->
                <template v-else-if="item.type === 'todo'">
                  <div class="timeline-header">
                    <component
                      :is="item.data.completed ? CheckCircle : Circle"
                      :class="['timeline-status-icon', { completed: item.data.completed }]"
                    />
                    <span :class="['timeline-title', { completed: item.data.completed }]">{{ item.data.title }}</span>
                    <span :class="['priority-badge', getPriorityClass(item.data.priority)]">
                      {{ item.data.priority === 'high' ? '高' : item.data.priority === 'medium' ? '中' : '低' }}
                    </span>
                  </div>
                  <div class="item-tags">
                    <span v-for="tag in item.data.tags" :key="tag" class="tag">{{ tag }}</span>
                  </div>
                </template>

                <!-- 文档更新 -->
                <template v-else-if="item.type === 'document'">
                  <div class="timeline-header">
                    <FileText class="timeline-status-icon doc" />
                    <span class="timeline-title">{{ item.data.title }}</span>
                    <span :class="['change-badge', item.data.changeType]">
                      {{ getChangeTypeText(item.data.changeType) }}
                    </span>
                  </div>
                  <div class="doc-book">
                    <BookOpen class="book-icon" />
                    <span>{{ item.data.book }}</span>
                  </div>
                  <p class="timeline-description doc-summary">{{ item.data.summary }}</p>
                </template>
              </div>
            </div>
          </div>
        </template>
      </div>

      <!-- 文档底部 -->
      <div class="document-footer">
        <div class="footer-decoration"></div>
        <span class="footer-text">— 记录每一天的成长 —</span>
        <div class="footer-decoration"></div>
      </div>
    </div>
    </template>

    <!-- 每周视图 -->
    <template v-else-if="dateMode === 'weekly'">
      <DailyLogRangeView
        :start-date="getWeekDateRange(selectedYear, selectedWeek).start"
        :end-date="getWeekDateRange(selectedYear, selectedWeek).end"
      />
    </template>

    <!-- 每月视图 -->
    <template v-else-if="dateMode === 'monthly'">
      <DailyLogRangeView
        :start-date="getMonthDateRange.start"
        :end-date="getMonthDateRange.end"
      />
    </template>

    <!-- 每年视图 -->
    <template v-else-if="dateMode === 'yearly'">
      <DailyLogRangeView
        :start-date="getYearDateRange.start"
        :end-date="getYearDateRange.end"
      />
    </template>

    <!-- 范围视图 -->
    <template v-else-if="dateMode === 'range'">
      <DailyLogRangeView
        v-if="rangeStart && rangeEnd"
        :start-date="rangeStart"
        :end-date="rangeEnd"
      />
      <div v-else class="range-placeholder">
        <Calendar class="placeholder-icon" />
        <p>请选择日期范围</p>
      </div>
    </template>

    <!-- 分享模态框 -->
    <DailyLogShareModal
      v-if="showShareModal"
      :selected-date="selectedDate"
      :date-mode="dateMode"
      :start-date="shareStartDate"
      :end-date="shareEndDate"
      :check-ins="displayCheckIns"
      :todos="displayTodos"
      :documents="displayDocuments"
      :summary-data="shareSummaryData"
      @close="closeShareModal"
    />
  </div>
</template>

<style scoped lang="less">
.daily-log-page {
  padding: 24px;
  max-width: 1200px;
  margin: 0 auto;
  min-height: 100vh;
  background: var(--color-bg-primary);
}

// 页面头部
.page-header {
  margin-bottom: 24px;
}

.header-title-row {
  margin-bottom: 16px;
}

.header-actions-row {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.share-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  border-radius: 12px;
  color: white;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
  }

  &:active {
    transform: translateY(0);
  }

  .share-icon {
    width: 18px;
    height: 18px;
  }
}

.page-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 28px;
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0 0 8px 0;

  .title-icon {
    width: 28px;
    height: 28px;
    color: #f59e0b;
  }
}

.page-subtitle {
  font-size: 14px;
  color: var(--color-text-secondary);
  margin: 0;
}

// 日期选择器
.date-selector {
  display: flex;
  align-items: center;
  gap: 12px;
  position: relative;
}

.mode-switcher {
  display: flex;
  background: var(--color-bg-secondary);
  border-radius: 8px;
  padding: 4px;
}

.mode-btn {
  padding: 8px 16px;
  border: none;
  background: transparent;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-secondary);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;

  &.active {
    background: var(--color-bg-card);
    color: var(--color-text-primary);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  }

  &:hover:not(.active) {
    color: var(--color-text-primary);
  }
}

.date-picker {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: var(--color-text-secondary);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  }

  .calendar-icon {
    width: 18px;
    height: 18px;
    color: var(--color-text-secondary);
  }

  .date-text {
    font-size: 14px;
    font-weight: 500;
    color: var(--color-text-primary);
  }

  .dropdown-icon {
    width: 16px;
    height: 16px;
    color: var(--color-text-tertiary);
    transition: transform 0.2s;

    &.rotated {
      transform: rotate(180deg);
    }
  }
}

// 日期导航组
.date-nav-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

// 突出的导航按钮
.prominent-nav-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  border: none;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;

  svg {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
  }

  &.prev {
    background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
    color: white;
    box-shadow: 0 2px 8px rgba(99, 102, 241, 0.3);

    &:hover {
      transform: translateX(-2px);
      box-shadow: 0 4px 12px rgba(99, 102, 241, 0.4);
    }

    &:active {
      transform: translateX(0);
    }
  }

  &.next {
    background: linear-gradient(135deg, #10b981 0%, #059669 100%);
    color: white;
    box-shadow: 0 2px 8px rgba(16, 185, 129, 0.3);

    &:hover {
      transform: translateX(2px);
      box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4);
    }

    &:active {
      transform: translateX(0);
    }
  }
}

// 周选择器和月选择器（保留兼容）
.week-selector,
.month-selector {
  display: flex;
  align-items: center;
  gap: 8px;

  .nav-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border: none;
    background: var(--color-bg-card);
    border-radius: 10px;
    cursor: pointer;
    color: var(--color-text-secondary);
    border: 1px solid var(--color-border);
    transition: all 0.2s;

    &:hover {
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
      border-color: var(--color-border);
    }

    svg {
      width: 18px;
      height: 18px;
    }
  }
}

.week-display,
.month-display,
.year-display {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  padding: 10px 16px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  min-width: 200px;

  .calendar-icon {
    width: 18px;
    height: 18px;
    color: var(--color-text-secondary);
  }

  .date-text {
    font-size: 14px;
    font-weight: 500;
    color: var(--color-text-primary);
    white-space: nowrap;
  }
}

// 日历弹窗
.calendar-dropdown {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 8px;
  background: var(--color-bg-card);
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
  padding: 16px;
  z-index: 100;
  min-width: 300px;
}

.calendar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;

  .nav-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: none;
    background: var(--color-bg-secondary);
    border-radius: 8px;
    cursor: pointer;
    color: var(--color-text-secondary);
    transition: all 0.2s;

    &:hover {
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
    }

    svg {
      width: 18px;
      height: 18px;
    }
  }

  .month-year {
    font-size: 16px;
    font-weight: 600;
    color: var(--color-text-primary);
  }
}

.calendar-weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
  margin-bottom: 8px;

  span {
    text-align: center;
    font-size: 12px;
    font-weight: 500;
    color: var(--color-text-tertiary);
    padding: 8px 0;
  }
}

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
}

.calendar-day {
  aspect-ratio: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  border: none;
  background: transparent;
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-text-primary);
  transition: all 0.2s;

  &:hover {
    background: var(--color-bg-hover);
  }

  &.other-month {
    color: var(--color-text-tertiary);
  }

  &.today {
    font-weight: 600;
    color: #6366f1;
  }

  &.selected {
    background: #6366f1;
    color: white;
    font-weight: 600;
  }

  &.in-range {
    background: #e0e7ff;
    color: #4f46e5;
  }
}

// 统计概览
.stats-overview {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.stat-card {
  background: var(--color-bg-card);
  border-radius: 16px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  position: relative;
  overflow: hidden;
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;

  svg {
    width: 24px;
    height: 24px;
  }

  &.checkin-icon {
    background: #dcfce7;
    color: #16a34a;
  }

  &.todo-icon {
    background: #e0e7ff;
    color: #4f46e5;
  }

  &.doc-icon {
    background: #fef3c7;
    color: #d97706;
  }
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: var(--color-text-primary);
}

.stat-label {
  font-size: 13px;
  color: var(--color-text-secondary);
  margin-top: 2px;
}

.stat-progress {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: var(--color-bg-secondary);
}

.progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #16a34a, #22c55e);
  border-radius: 0 2px 2px 0;
  transition: width 0.5s ease;

  &.todo-bar {
    background: linear-gradient(90deg, #4f46e5, #6366f1);
  }
}

// 文档风格卡片
.document-card {
  background: var(--color-bg-card);
  border-radius: 20px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  overflow: hidden;
}

.document-header {
  padding: 24px 32px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.document-title {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 20px;
  font-weight: 600;

  .doc-icon {
    width: 24px;
    height: 24px;
  }
}

.document-meta {
  font-size: 13px;
  opacity: 0.8;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

// 视图模式切换按钮
.view-mode-switcher {
  display: flex;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  padding: 4px;
}

.view-mode-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: none;
  background: transparent;
  color: rgba(255, 255, 255, 0.8);
  font-size: 13px;
  font-weight: 500;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;

  .view-icon {
    width: 16px;
    height: 16px;
  }

  &:hover {
    background: rgba(255, 255, 255, 0.15);
    color: white;
  }

  &.active {
    background: var(--color-bg-card);
    color: #667eea;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }
}

.document-content {
  padding: 32px;
}

// ========== 时间线视图样式 ==========
.timeline-view {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.timeline-item {
  display: flex;
  gap: 16px;
  position: relative;
  padding-bottom: 24px;

  &:last-child {
    padding-bottom: 0;

    .timeline-line {
      display: none;
    }
  }
}

.timeline-time {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 70px;
  flex-shrink: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text-secondary);
  padding-top: 14px;

  .time-icon {
    width: 14px;
    height: 14px;
  }
}

.timeline-connector {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  padding-top: 16px;
}

.timeline-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--color-border);
  border: 3px solid var(--color-bg-card);
  box-shadow: 0 0 0 2px var(--color-bg-secondary);
  z-index: 1;

  &.checkIn {
    background: #10b981;
    box-shadow: 0 0 0 2px #dcfce7;
  }

  &.todo {
    background: #6366f1;
    box-shadow: 0 0 0 2px #e0e7ff;
  }

  &.document {
    background: #f59e0b;
    box-shadow: 0 0 0 2px #fef3c7;
  }
}

.timeline-line {
  width: 2px;
  flex: 1;
  background: var(--color-border);
  margin-top: 8px;
}

.timeline-content {
  flex: 1;
  background: var(--color-bg-secondary);
  border-radius: 12px;
  padding: 16px;
  transition: all 0.2s;
  border-left: 3px solid transparent;

  &:hover {
    background: var(--color-bg-hover);
  }

  &.checkIn {
    border-left-color: #10b981;
  }

  &.todo {
    border-left-color: #6366f1;
  }

  &.document {
    border-left-color: #f59e0b;
  }
}

.timeline-header {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.timeline-status-icon {
  width: 20px;
  height: 20px;
  color: var(--color-text-tertiary);
  flex-shrink: 0;

  &.completed {
    color: #16a34a;
  }

  &.doc {
    color: #d97706;
  }
}

.timeline-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-primary);

  &.completed {
    text-decoration: line-through;
    color: var(--color-text-tertiary);
  }
}

.timeline-description {
  font-size: 14px;
  color: var(--color-text-secondary);
  line-height: 1.6;
  margin: 0;

  &.doc-summary {
    background: var(--color-bg-card);
    padding: 10px 14px;
    border-radius: 8px;
    border-left: 3px solid #d97706;
    margin-top: 8px;
  }
}

// 内容区块
.content-section {
  margin-bottom: 8px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: var(--color-bg-secondary);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: var(--color-bg-hover);
  }
}

.section-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);

  .section-icon {
    width: 20px;
    height: 20px;

    &.checkin { color: #16a34a; }
    &.todo { color: #4f46e5; }
    &.document { color: #d97706; }
  }

  .section-count {
    background: #e5e7eb;
    color: #6b7280;
    font-size: 12px;
    font-weight: 500;
    padding: 2px 8px;
    border-radius: 10px;
  }
}

.toggle-icon {
  width: 20px;
  height: 20px;
  color: var(--color-text-tertiary);
}

.section-content {
  padding: 16px 0;
}

.section-divider {
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--color-border), transparent);
  margin: 16px 0;
}

// 记录项
.record-item {
  display: flex;
  gap: 16px;
  padding: 16px;
  border-radius: 12px;
  transition: all 0.2s;
  margin-bottom: 12px;

  &:hover {
    background: var(--color-bg-hover);
  }

  &:last-child {
    margin-bottom: 0;
  }
}

.item-status {
  flex-shrink: 0;

  .status-icon {
    width: 22px;
    height: 22px;
    color: var(--color-text-tertiary);

    &.completed {
      color: #16a34a;
    }

    &.doc {
      color: #d97706;
    }
  }
}

.item-content {
  flex: 1;
  min-width: 0;
}

.item-header {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.item-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-primary);

  &.completed {
    text-decoration: line-through;
    color: var(--color-text-tertiary);
  }
}

.type-badge {
  font-size: 12px;
  font-weight: 500;
  padding: 3px 10px;
  border-radius: 6px;
}

.streak-badge {
  font-size: 12px;
  background: #fef3c7;
  color: #d97706;
  padding: 3px 10px;
  border-radius: 6px;
}

.priority-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 6px;

  &.priority-high {
    background: #fee2e2;
    color: #dc2626;
  }

  &.priority-medium {
    background: #fef3c7;
    color: #d97706;
  }

  &.priority-low {
    background: #e0e7ff;
    color: #4f46e5;
  }
}

.change-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 6px;

  &.create {
    background: #dcfce7;
    color: #16a34a;
  }

  &.update {
    background: #e0e7ff;
    color: #4f46e5;
  }

  &.delete {
    background: #fee2e2;
    color: #dc2626;
  }
}

.item-description {
  font-size: 14px;
  color: var(--color-text-secondary);
  line-height: 1.6;
  margin: 0 0 8px 0;

  &.doc-summary {
    background: var(--color-bg-secondary);
    padding: 10px 14px;
    border-radius: 8px;
    border-left: 3px solid #d97706;
  }
}

.item-tags {
  display: flex;
  gap: 6px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.tag {
  font-size: 12px;
  color: var(--color-text-secondary);
  background: var(--color-bg-secondary);
  padding: 3px 10px;
  border-radius: 6px;
}

.doc-book {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--color-text-secondary);
  margin-bottom: 8px;

  .book-icon {
    width: 14px;
    height: 14px;
  }
}

.item-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--color-text-tertiary);

  .meta-icon {
    width: 14px;
    height: 14px;
  }
}

// 文档底部
.document-footer {
  padding: 24px 32px;
  background: var(--color-bg-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
}

.footer-decoration {
  height: 1px;
  width: 60px;
  background: linear-gradient(90deg, transparent, var(--color-border), transparent);
}

.footer-text {
  font-size: 13px;
  color: var(--color-text-tertiary);
  font-style: italic;
}

// 范围占位符
.range-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 40px;
  background: var(--color-bg-card);
  border-radius: 20px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);

  .placeholder-icon {
    width: 64px;
    height: 64px;
    color: var(--color-text-tertiary);
    margin-bottom: 16px;
  }

  p {
    font-size: 16px;
    color: var(--color-text-tertiary);
    margin: 0;
  }
}

// 响应式
@media (max-width: 768px) {
  .daily-log-page {
    padding: 16px;
  }

  .header-actions-row {
    flex-direction: column;
    align-items: stretch;
  }

  .date-selector {
    width: 100%;
    flex-wrap: wrap;
  }

  .mode-switcher {
    width: 100%;
    justify-content: center;
  }

  .date-nav-group {
    width: 100%;
    justify-content: center;
    flex-wrap: wrap;
    gap: 8px;
  }

  .prominent-nav-btn {
    padding: 8px 12px;
    font-size: 13px;

    span {
      display: none;
    }

    svg {
      width: 20px;
      height: 20px;
    }
  }

  .week-selector,
  .month-selector {
    width: 100%;
    justify-content: center;
  }

  .week-display,
  .month-display,
  .year-display {
    flex: 1;
    min-width: 0;

    .date-text {
      font-size: 12px;
    }
  }

  .date-picker {
    flex: 1;
    min-width: 0;

    .date-text {
      font-size: 12px;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }

  .stats-overview {
    grid-template-columns: 1fr;
  }

  .document-content {
    padding: 20px;
  }

  .document-header {
    padding: 20px;
    flex-direction: column;
    gap: 12px;
    text-align: center;
  }

  .header-right {
    width: 100%;
    justify-content: center;
  }

  .view-mode-btn {
    padding: 6px 12px;
    font-size: 12px;

    span {
      display: none;
    }
  }

  // 时间线视图移动端适配
  .timeline-item {
    gap: 12px;
  }

  .timeline-time {
    width: 50px;
    font-size: 12px;
    padding-top: 12px;

    .time-icon {
      display: none;
    }
  }

  .timeline-content {
    padding: 12px;
  }

  .timeline-title {
    font-size: 14px;
  }

  .timeline-description {
    font-size: 13px;
  }
}


</style>

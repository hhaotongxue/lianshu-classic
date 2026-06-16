<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, inject, type Ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  ArrowLeft, Plus, Dumbbell, Hammer, Brain, Save, X, Clock,
  Zap, CalendarClock, CalendarDays, Bell, Search, Play,
  AlertCircle, Calendar as CalendarIcon, MoreVertical, Edit2, Trash2,
  CheckCircle, Circle, MinusCircle, PauseCircle, PlayCircle
} from 'lucide-vue-next';
import { VueDraggable } from 'vue-draggable-plus';
import { getCheckInListAPI, saveCheckInAPI, deleteCheckInByIdAPI, getCheckInByIdAPI, getCheckInDoneRateByIdAPI, getCheckInDailyListAPI, saveCheckInListSortAPI } from '@/api/trajectory/check-in/checkInApi';
import type { CheckIn, CheckInParam, CheckInDoneRate } from '@/api/trajectory/check-in/checkInData';
import { CultivateType, CheckInType } from '@/core/enums';
import { FlashEditor } from 'lianshu-editor';
import 'lianshu-editor/style.css';
import { uploadDocumentFile } from '@/api/admin/oss/ossAPI.ts';
import { errorMessage } from '@/core/utils/messageUtils';
import {confirmDanger} from "@/core/utils/confirmUtils";
import CommonDatePicker from '@/core/components/common/CommonDatePicker.vue';
import { isDateTask } from '@/core/utils/check-in-utils';
import { getCheckInDailyByCheckInIdAndDate, saveCheckInDaily, deleteCheckInDaily } from '@/core/data/db/check-in-daily-repository';
import { getCheckInById } from '@/core/data/db/check-in-repository';
import { getCurrentDate } from '@/core/utils/dateUtils';

const router = useRouter();

// 注入主题状态
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));

// 数据状态
const checkInItems = ref<CheckIn[]>([]);
const isLoading = ref(false);
const showEditModal = ref(false); // 编辑模态框
const isEditing = ref(false);
const selectedCheckIn = ref<CheckIn | null>(null); // 选中的打卡项（列表数据，用于展示）
const selectedCheckInDetail = ref<CheckIn | null>(null); // 详细数据（仅在编辑时加载，包含完整字段）
const checkInStats = ref<CheckInDoneRate | null>(null);
const searchQuery = ref('');
const activeFilter = ref('in-progress');
const showMenu = ref(false); // 三个点菜单

// Tab选项
const filterTabs = [
  { label: '进行中', value: 'in-progress', icon: Play },
  { label: '已过期', value: 'expired', icon: AlertCircle },
  { label: '未开始', value: 'upcoming', icon: CalendarIcon },
  { label: '已暂停', value: 'paused', icon: PauseCircle }
];

// 表单数据
const formData = ref<{
  id?: string;
  title: string;
  content: string;
  content: string;
  contentJson: any;
  checkInType: string;
  cultivateType: string;
  numbers: number[];
  reminder: boolean;
  reminderHour: number;
  reminderMinute: number;
  beginTime: string | null;
  endTime: string | null;
}>({
  id: undefined,
  title: '',
  content: '',
  contentJson: null,
  checkInType: CheckInType.AS_WISH.value, // 灵活打卡
  cultivateType: CultivateType.PHYSICAL_CULTIVATION.value, // 炼体
  numbers: [],
  reminder: false,
  reminderHour: 9,
  reminderMinute: 0,
  beginTime: null,
  endTime: null
});

// FlashEditor 引用
const flashEditorRef = ref();

// 自定义图片上传器
const customImageUploader = (file: File) => {
  return uploadDocumentFile(file).then(response => {
    if (response.code === 200 || response.code === 0) {
      return {
        errorCode: 0,
        data: {
          src: response.data,
          alt: file.name
        }
      };
    } else {
      throw new Error(response.msg || '上传失败');
    }
  });
};

// 图片上传配置
const imageConfig = computed(() => {
  return {
    uploader: customImageUploader,
    maxSize: 30,
    acceptTypes: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    onError: errorMessage
  };
});

// 类型选项
const typeOptions = [
  { label: CultivateType.PHYSICAL_CULTIVATION.name, value: CultivateType.PHYSICAL_CULTIVATION.value, icon: Dumbbell, color: '#4CAF50', desc: '增强体魄，提升身体素质' },
  { label: CultivateType.SKILL_CULTIVATION.name, value: CultivateType.SKILL_CULTIVATION.value, icon: Hammer, color: '#2196F3', desc: '掌握技能，提升专业能力' },
  { label: CultivateType.SPIRITUAL_CULTIVATION.name, value: CultivateType.SPIRITUAL_CULTIVATION.value, icon: Brain, color: '#9C27B0', desc: '修心养性，提升精神境界' }
];

// 周几选项
const weekDays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

// 获取类型配置
const getTypeConfig = (type: string | null | undefined) => {
  return typeOptions.find(t => t.value === type) || typeOptions[0];
};

// 获取打卡日文本
const getCheckInDaysText = (numbers: number[] | undefined) => {
  if (!numbers || numbers.length === 0) return '每天';
  if (numbers.length === 7) return '每天';
  return numbers.map(n => weekDays[n - 1]).join('、');
};

// 获取状态
const getItemStatus = (item: CheckIn) => {
  if ((item as any).status === 'PAUSED') return 'paused';
  if (item.endTime) {
    const endDate = new Date(item.endTime);
    if (endDate < new Date()) {
      return 'expired';
    }
  }
  if (item.beginTime) {
    const beginDate = new Date(item.beginTime);
    if (beginDate > new Date()) {
      return 'upcoming';
    }
  }
  return 'in-progress';
};

// 筛选后的列表
const filteredItems = computed(() => {
  let items = checkInItems.value;
  items = items.filter(item => {
    const status = getItemStatus(item);
    return activeFilter.value === status;
  });
  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase();
    items = items.filter(item =>
      (item.title?.toLowerCase() || '').includes(query) ||
      (item.content?.toLowerCase() || '').includes(query)
    );
  }
  return items;
});

// 拖拽排序用的本地列表（双向绑定）
const localFilteredItems = computed({
  get: () => filteredItems.value,
  set: async (reordered: CheckIn[]) => {
    // 乐观更新：用新顺序替换 checkInItems 中对应的项
    const reorderedIds = new Set(reordered.map(i => i.id));
    const others = checkInItems.value.filter(i => !reorderedIds.has(i.id));
    checkInItems.value = [...reordered, ...others];

    // 只对当前筛选的项重新赋 sort（0, 1, 2...）
    const ids = reordered.map(i => i.id).filter((id): id is string => !!id);
    try {
      await saveCheckInListSortAPI(ids);
    } catch (error) {
      console.error('保存排序失败:', error);
      await loadCheckInList();
    }
  }
});

// 本周打卡情况
const weekCheckInStatus = ref<{
  date: string; // YYYY-MM-DD
  monthDay: string; // MM/DD
  dayLabel: string; // 周一
  status: number; // 1=已完成, 0=未完成, -1=未到/无需
}[]>([]);

// 获取本周日期范围
const getWeekRange = () => {
  const now = new Date();
  const day = now.getDay(); // 0 is Sunday
  const diff = now.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
  const monday = new Date(now.setDate(diff));
  
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    days.push(d);
  }
  return days;
};

// 加载打卡项目列表
const loadCheckInList = async () => {
  try {
    isLoading.value = true;
    const response = await getCheckInListAPI();
    if (response.code === 200 && response.data) {
      checkInItems.value = response.data;
      if (filteredItems.value.length > 0 && !selectedCheckIn.value) {
        await selectCheckIn(filteredItems.value[0]);
      }
    }
  } catch (error) {
    console.error('加载打卡列表失败:', error);
  } finally {
    isLoading.value = false;
  }
};

// 选中打卡项
const selectCheckIn = async (item: CheckIn) => {
  if (!item.id) return;

  selectedCheckIn.value = item;
  showMenu.value = false;

  try {
    // 加载统计数据
    const statsResponse = await getCheckInDoneRateByIdAPI(item.id);
    if (statsResponse.code === 200 && statsResponse.data) {
      checkInStats.value = statsResponse.data;
    }

    // 加载本周打卡记录
    const weekDays = getWeekRange();
    const beginTime = weekDays[0].toISOString().split('T')[0];
    const endTime = weekDays[6].toISOString().split('T')[0];

    const weeklyResponse = await getCheckInDailyListAPI({
      checkInId: item.id,
      beginTime,
      endTime
    });

    if (weeklyResponse.code === 200 && weeklyResponse.data) {
      const dailyMap = new Map();
      weeklyResponse.data.forEach(daily => {
        dailyMap.set(daily.date, daily);
      });

      const today = new Date().toISOString().split('T')[0];
      
      let weeklyDone = 0;
      let weeklyTotal = 0;

      weekCheckInStatus.value = weekDays.map((d, index) => {
        const dateStr = d.toISOString().split('T')[0];
        const daily = dailyMap.get(dateStr);
        
        let status = -1;
        let isEnabled = false;
        let isDone = false;

        // 如果有记录
        if (daily) {
          isEnabled = daily.enabled;
          isDone = daily.done;
          if (isDone) {
            status = 1; // 已完成
          } else if (isEnabled) {
             // 如果是今天或以前，且 enabled=true，算未完成
             // 我们这里简化逻辑：只要 enabled=true 且没 done，就是 0 (未完成)
            status = 0;
          } else {
            status = -1;
          }
        } else {
          // 没有记录，根据规则判断是否应该打卡
          // isDateTask 会检查 checkInType, numbers, beginTime, endTime 等
          isEnabled = isDateTask(item, dateStr);
          isDone = false;
          
           // 如果应该打卡但是没记录
           // 如果是未来的日期，或者今天的日期但是还没操作，通常是 pending (-1) 或者 uncompleted (0)
           // 为了和卡片保持一致，如果应该打卡，就计入 total
           // 但是状态显示上：
           // 如果是过去的日子(及今天)，显示未完成(0)
           // 如果是未来的日子，显示待定(-1)
           const now = new Date();
           const target = new Date(dateStr);
           // 只比较日期部分
           const nowStr = now.toISOString().split('T')[0];
           
           if (!isEnabled) {
             status = -1;
           } else {
             if (dateStr > nowStr) {
               status = -1; // 未来，Pending
             } else {
               status = 0; // 过去或今天，应打未打
             }
           }
        }
        
        // 统计本周数据
        if (isEnabled) {
          weeklyTotal++;
          if (isDone) {
             weeklyDone++;
          }
        }

        // 格式化日期 MM/DD
        const month = d.getMonth() + 1;
        const date = d.getDate();
        const monthDay = `${month}/${date}`;

        return {
          date: dateStr,
          monthDay,
          dayLabel: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'][index],
          status
        };
      });

      // 更新统计卡片数据 (使用本周数据覆盖)
      if (checkInStats.value) {
        checkInStats.value.done = weeklyDone;
        checkInStats.value.total = weeklyTotal;
        checkInStats.value.doneRate = weeklyTotal > 0 ? weeklyDone / weeklyTotal : 0;
      }
    }
  } catch (error) {
    console.error('加载打卡详情失败:', error);
  }
};

// 切换筛选tab
const setFilter = (filter: string) => {
  activeFilter.value = filter;
  selectedCheckIn.value = null;
  if (filteredItems.value.length > 0) {
    selectCheckIn(filteredItems.value[0]);
  }
};

// 打开添加模态框
const openAddModal = () => {
  isEditing.value = false;
  formData.value = {
    id: undefined,
    title: '',
    content: '',
    contentJson: null,
    checkInType: CheckInType.AS_WISH.value, // 默认为灵活打卡
    cultivateType: CultivateType.PHYSICAL_CULTIVATION.value,
    numbers: [],
    reminder: false,
    reminderHour: 9,
    reminderMinute: 0,
    beginTime: null,
    endTime: null
  };
  showEditModal.value = true;
};

// 打开编辑模态框
const openEditModal = async () => {
  if (!selectedCheckIn.value?.id) return;

  isEditing.value = true;
  showMenu.value = false;

  try {
    // 加载完整详情数据用于编辑
    const detailResponse = await getCheckInByIdAPI(selectedCheckIn.value.id);
    if (detailResponse.code === 200 && detailResponse.data) {
      selectedCheckInDetail.value = detailResponse.data;

      const frontendNumbers = (detailResponse.data.numbers || []).map(n => n - 1);
      formData.value = {
        id: detailResponse.data.id,
        title: detailResponse.data.title || '',
        content: detailResponse.data.content || '',
        contentJson: detailResponse.data.contentJson || null,
        checkInType: detailResponse.data.checkInType ?? CheckInType.AS_WISH.value,
        cultivateType: detailResponse.data.cultivateType ?? CultivateType.PHYSICAL_CULTIVATION.value,
        numbers: frontendNumbers,
        reminder: false,
        reminderHour: 9,
        reminderMinute: 0,
        beginTime: detailResponse.data.beginTime ? detailResponse.data.beginTime.split('T')[0] : null,
        endTime: detailResponse.data.endTime ? detailResponse.data.endTime.split('T')[0] : null
      };
      showEditModal.value = true;
    }
  } catch (error) {
    console.error('加载打卡详情失败:', error);
    alert('加载详情失败，请重试');
  }
};

// 关闭模态框
const closeModal = () => {
  showEditModal.value = false;
};

// 切换周几选择
const toggleWeekDay = (dayIndex: number) => {
  const index = formData.value.numbers.indexOf(dayIndex);
  if (index === -1) {
    formData.value.numbers.push(dayIndex);
  } else {
    formData.value.numbers.splice(index, 1);
  }
};

// 保存打卡项目
const saveCheckIn = async () => {
  if (!formData.value.title?.trim()) {
    alert('请输入打卡标题');
    return;
  }

  if (formData.value.checkInType === CheckInType.AS_FORCE.value && formData.value.numbers.length === 0) {
    alert('请选择至少一个打卡日');
    return;
  }

  // 获取编辑器内容
  const jsonContent = flashEditorRef.value?.getJSON() || null;
  const textContent = flashEditorRef.value?.getText() || '';

  formData.value.content = textContent;
  formData.value.contentJson = jsonContent;

  try {
    const backendNumbers = formData.value.checkInType === CheckInType.AS_FORCE.value
      ? formData.value.numbers.map(n => n + 1)
      : [];

    const operation = formData.value.id ? 2 : 1;

    const saveData: CheckInParam = operation === 2 && selectedCheckInDetail.value
      ? {
          ...selectedCheckInDetail.value,
          title: formData.value.title,
          content: formData.value.content,
          contentJson: formData.value.contentJson,
          checkInType: formData.value.checkInType,
          cultivateType: formData.value.cultivateType,
          numbers: backendNumbers,
          beginTime: formData.value.beginTime ?? undefined,
          endTime: formData.value.endTime ?? undefined,
          operation: operation
        }
      : {
          title: formData.value.title,
          content: formData.value.content,
          contentJson: formData.value.contentJson,
          checkInType: formData.value.checkInType,
          cultivateType: formData.value.cultivateType,
          numbers: backendNumbers,
          beginTime: formData.value.beginTime ?? undefined,
          endTime: formData.value.endTime ?? undefined,
          tags: [],
          operation: operation
        };

    const response = await saveCheckInAPI(saveData);
    if (response.code === 200) {
      // 实时更新今日打卡数据
      if (response.data && response.data.id) {
        await updateTodayCheckInData(response.data.id);
      }

      closeModal();
      await loadCheckInList();
      if (response.data && response.data.id) {
        const saved = checkInItems.value.find(item => item.id === response.data.id);
        if (saved) {
          await selectCheckIn(saved);
        }
      }
    }
  } catch (error) {
    console.error('保存打卡项目失败:', error);
    alert('保存失败，请重试');
  }
};

/**
 * 实时更新今日打卡数据
 * 当打卡设置更改后，自动更新今日的打卡数据
 * 每个打卡设置每天都会有一条数据，通过 enabled 字段标记是否需要打卡
 * 只有在有效时间范围内（beginTime 到 endTime）才会产生数据
 */
const updateTodayCheckInData = async (checkInId: string) => {
  try {
    const today = getCurrentDate();
    const targetDate = new Date(today);

    // 获取打卡设置
    const checkIn = await getCheckInById(checkInId);
    if (!checkIn) {
      console.error('打卡设置不存在:', checkInId);
      return;
    }

    // 已暂停 -> 禁用今日记录
    if (checkIn.status === 'PAUSED') {
      const existing = await getCheckInDailyByCheckInIdAndDate(checkInId, today);
      if (existing && existing.enabled) {
        await saveCheckInDaily({ id: existing.id, enabled: false });
      }
      return;
    }

    // 检查是否在有效时间范围内
    if (checkIn.beginTime) {
      const beginDate = new Date(checkIn.beginTime);
      if (targetDate < beginDate) {
        console.log(`⏭️ 跳过未开始的打卡: ${checkInId} (开始时间: ${checkIn.beginTime})`);
        return; // 还没开始，不需要产生数据
      }
    }

    if (checkIn.endTime) {
      const endDate = new Date(checkIn.endTime);
      if (targetDate > endDate) {
        console.log(`⏭️ 跳过已结束的打卡: ${checkInId} (结束时间: ${checkIn.endTime})`);
        return; // 已经结束，不需要产生数据
      }
    }

    // 判断今日是否需要打卡
    const shouldCheckIn = isDateTask(checkIn, today);

    // 查询今日是否已有记录
    const existing = await getCheckInDailyByCheckInIdAndDate(checkInId, today);

    if (!existing) {
      // 没有记录 -> 创建（无论是否需要打卡，都创建记录）
      await saveCheckInDaily({
        checkInId: checkInId,
        checkInType: checkIn.checkInType,
        cultivateType: checkIn.cultivateType,
        date: today,
        enabled: shouldCheckIn, // 根据规则设置 enabled
        done: false,
      });
      console.log(`✅ 已创建今日打卡记录: ${checkInId} (${today}) - enabled: ${shouldCheckIn}`);
    } else {
      // 已有记录 -> 更新 enabled 状态
      if (existing.enabled !== shouldCheckIn) {
        await saveCheckInDaily({
          id: existing.id,
          enabled: shouldCheckIn,
        });
        console.log(`✅ 已更新今日打卡记录: ${checkInId} (${today}) - enabled: ${shouldCheckIn}`);
      }
    }
  } catch (error) {
    console.error('更新今日打卡数据失败:', error);
  }
};

// 暂停/恢复打卡
const togglePause = async () => {
  if (!selectedCheckIn.value?.id) return;
  const isPaused = (selectedCheckIn.value as any).status === 'PAUSED';
  const newStatus = isPaused ? null : 'PAUSED';
  try {
    await saveCheckInAPI({ id: selectedCheckIn.value.id, status: newStatus } as any);
    showMenu.value = false;
    await loadCheckInList();
    const updated = checkInItems.value.find(item => item.id === selectedCheckIn.value?.id);
    if (updated) await selectCheckIn(updated);
    if (selectedCheckIn.value?.id) await updateTodayCheckInData(selectedCheckIn.value.id);
  } catch (error) {
    console.error('暂停/恢复打卡失败:', error);
  }
};

// 删除打卡项目
const deleteCheckIn = async () => {
  if (!selectedCheckIn.value?.id) return;

  const confirmed = await confirmDanger(`确定要删除 "${selectedCheckIn.value.title}" 吗？`);
  if (!confirmed) {
    return;
  }

  try {
    const checkInId = selectedCheckIn.value.id;

    // 先清理今日的打卡数据（与暂停逻辑一致，将 enabled 设为 false）
    // 这样今日打卡列表不会出现无标题的幽灵卡片，同时不影响历史数据
    const today = getCurrentDate();
    const existing = await getCheckInDailyByCheckInIdAndDate(checkInId, today);
    if (existing && existing.enabled) {
      await saveCheckInDaily({ id: existing.id, enabled: false });
      console.log(`🗑️ 删除打卡前已禁用今日记录: ${checkInId} (${today})`);
    }

    const response = await deleteCheckInByIdAPI(checkInId);
    if (response.code === 200) {
      showMenu.value = false;
      await loadCheckInList();
      if (filteredItems.value.length > 0) {
        await selectCheckIn(filteredItems.value[0]);
      } else {
        selectedCheckIn.value = null;
      }
    }
  } catch (error) {
    console.error('删除打卡项目失败:', error);
    alert('删除失败，请重试');
  }
};

// 返回上一页
const goBack = () => {
  router.back();
};

// 窗口尺寸
const windowWidth = ref(window.innerWidth);
const windowHeight = ref(window.innerHeight);

// 响应式计算弹窗宽高 - 类似Notion的大尺寸 (与GlobalSettingsModal一致)
const modalWidth = computed(() => {
  if (windowWidth.value < 768) {
    return '95%';
  } else if (windowWidth.value < 1024) {
    return '90%';
  } else if (windowWidth.value < 1440) {
    return '85%';
  }
  return '1200px'; // 最大宽度
});

const modalHeight = computed(() => {
  if (windowHeight.value < 600) {
    return '90vh';
  }
  return '85vh';
});

// 监听窗口大小变化
const handleResize = () => {
  windowWidth.value = window.innerWidth;
  windowHeight.value = window.innerHeight;
};

// 初始化
onMounted(() => {
  loadCheckInList();
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
});
</script>

<template>
  <div class="check-in-settings-page">
    <div class="settings-container">
      <!-- 左侧列表 -->
      <div class="left-panel">
        <!-- 头部 -->
        <div class="panel-header">
          <button class="back-btn" @click="goBack">
            <ArrowLeft :size="18" />
          </button>
          <h2>打卡设置列表</h2>
          <button class="add-btn" @click="openAddModal">
            <Plus :size="18" />
          </button>
        </div>

        <!-- 搜索框 -->
        <div class="search-box">
          <Search :size="16" class="search-icon" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="搜索打卡..."
            class="search-input"
          />
          <button v-if="searchQuery" @click="searchQuery = ''" class="clear-btn">
            <X :size="14" />
          </button>
        </div>

        <!-- Tab筛选 -->
        <div class="filter-tabs">
          <button
            v-for="tab in filterTabs"
            :key="tab.value"
            class="filter-tab"
            :class="{ active: activeFilter === tab.value }"
            @click="setFilter(tab.value)"
          >
            <component :is="tab.icon" :size="16" />
            <span>{{ tab.label }}</span>
          </button>
        </div>

        <!-- 列表 -->
        <div class="checkin-list">
          <div v-if="isLoading" class="loading">加载中...</div>

          <div v-else-if="filteredItems.length === 0" class="empty-list">
            <p>{{ searchQuery ? '没有找到匹配的打卡' : '暂无打卡项目' }}</p>
            <button v-if="!searchQuery" class="btn-add-first" @click="openAddModal">
              <Plus :size="16" />
              添加第一个
            </button>
          </div>

          <VueDraggable
            v-else
            v-model="localFilteredItems"
            :animation="150"
            ghost-class="ghost-checkin"
            handle=".checkin-card"
          >
            <div
              v-for="item in localFilteredItems"
              :key="item.id"
              class="checkin-card"
              :class="{ selected: selectedCheckIn?.id === item.id }"
              @click="selectCheckIn(item)"
            >
              <div class="card-icon" :style="{ background: getTypeConfig(item.cultivateType).color }">
                <component :is="getTypeConfig(item.cultivateType).icon" :size="20" />
              </div>
              <div class="card-content">
                <h4>{{ item.title }}</h4>
                <p class="card-rule">{{ getCheckInDaysText(item.numbers) }}</p>
              </div>
            </div>
          </VueDraggable>
        </div>
      </div>

      <!-- 右侧详情 -->
      <div class="right-panel">
        <div v-if="!selectedCheckIn" class="empty-detail">
          <CalendarIcon :size="64" class="empty-icon" />
          <h3>选择一个打卡项目</h3>
          <p>在左侧列表中选择或创建一个打卡项目来查看详情</p>
          <button class="btn-primary" @click="openAddModal">
            <Plus :size="18" />
            创建新打卡
          </button>
        </div>

        <div v-else class="detail-view">
          <!-- 详情头部 -->
          <div class="detail-header">
            <div class="header-left">
              <div class="header-icon" :style="{ background: getTypeConfig(selectedCheckIn.cultivateType).color }">
                <component :is="getTypeConfig(selectedCheckIn.cultivateType).icon" :size="32" />
              </div>
              <div class="header-info">
                <h2>{{ selectedCheckIn.title }}</h2>
                <p>打卡规则：{{ getCheckInDaysText(selectedCheckIn.numbers) }}</p>
              </div>
            </div>
            <div class="header-actions">
              <button class="menu-btn" @click="showMenu = !showMenu">
                <MoreVertical :size="20" />
              </button>
              <div v-if="showMenu" class="dropdown-menu">
                <button @click="openEditModal">
                  <Edit2 :size="16" />
                  编辑
                </button>
                <button @click="togglePause">
                  <PauseCircle v-if="(selectedCheckIn as any)?.status !== 'PAUSED'" :size="16" />
                  <PlayCircle v-else :size="16" />
                  {{ (selectedCheckIn as any)?.status === 'PAUSED' ? '恢复' : '暂停' }}
                </button>
                <button @click="deleteCheckIn" class="danger">
                  <Trash2 :size="16" />
                  删除
                </button>
              </div>
            </div>
          </div>

          <!-- 统计卡片 -->
          <div class="stats-cards">
            <div class="stat-card">
              <div class="stat-label">本周完成</div>
              <div class="stat-value">{{ checkInStats?.done || 0 }}/{{ checkInStats?.total || 0 }}</div>
            </div>
            <div class="stat-card highlight">
              <div class="stat-label">完成率</div>
              <div class="stat-value">{{ Math.round((checkInStats?.doneRate || 0) * 100) }}%</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">连续天数</div>
              <div class="stat-value">{{ checkInStats?.continuous || 0 }} 天</div>
            </div>
          </div>

          <!-- 本周打卡情况 -->
          <div class="week-status-section">
            <h3>本周打卡情况</h3>
            <div class="week-days">
              <div
                v-for="(day, index) in weekCheckInStatus"
                :key="index"
                class="week-day"
              >
                <div
                  class="day-status"
                  :class="{
                    'completed': day.status === 1,
                    'uncompleted': day.status === 0,
                    'pending': day.status === -1
                  }"
                >
                  <CheckCircle v-if="day.status === 1" :size="24" />
                  <Circle v-else-if="day.status === 0" :size="24" />
                  <MinusCircle v-else :size="24" />
                </div>
                <div class="day-label">{{ day.dayLabel }}</div>
                <div class="day-date">{{ day.monthDay }}</div>
              </div>
            </div>
          </div>

          <!-- 打卡详情 -->
          <div class="checkin-history-section">
            <h3>打卡详情</h3>
            <div class="history-list">
              <div class="history-item">
                <div class="history-date">
                  <div>2025年1月10日</div>
                  <div class="history-time">打卡时间：06:30</div>
                </div>
                <div class="history-status completed-tag">按时完成</div>
              </div>
              <div class="history-item">
                <div class="history-date">
                  <div>2025年1月9日</div>
                  <div class="history-time">打卡时间：06:45</div>
                </div>
                <div class="history-status late-tag">晚5分钟</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 编辑模态框 -->
    <div v-if="showEditModal" class="modal-overlay" @click.self="closeModal">
      <div
        class="modal-content"
        :style="{
          width: modalWidth,
          height: modalHeight
        }"
      >
        <div class="modal-header">
          <h2>{{ isEditing ? '编辑打卡项目' : '添加打卡项目' }}</h2>
          <button class="close-btn" @click="closeModal">
            <X :size="20" />
          </button>
        </div>

        <div class="modal-body two-column-layout">
          <!-- 左侧：标题和内容 -->
          <div class="modal-column left-column">
            <div class="form-group title-group">
              <label>标题 *</label>
              <input
                v-model="formData.title"
                type="text"
                placeholder="输入打卡标题..."
                maxlength="50"
              />
            </div>
            <div class="form-group editor-group">
              <label>描述</label>
              <div class="editor-wrapper">
                <FlashEditor
                  ref="flashEditorRef"
                  v-model="formData.contentJson"
                  :theme="isDarkTheme ? 'dark' : 'light'"
                  :image="imageConfig"
                  class="borderless-editor"
                />
              </div>
            </div>
          </div>

          <!-- 右侧：设置项 -->
          <div class="modal-column right-column">
            <div class="settings-scroll-area">
              <!-- 打卡周期 -->
              <div class="form-section">
                <h3 class="section-title">
                  <Clock :size="16" />
                  打卡周期
                </h3>
                <div class="form-group">
                  <div class="check-in-type-selector">
                    <button
                      class="type-option-btn"
                      :class="{ active: formData.checkInType === CheckInType.AS_FORCE.value }"
                      @click="formData.checkInType = CheckInType.AS_FORCE.value; formData.numbers = []"
                    >
                      <CalendarClock :size="18" />
                      <span>固定</span>
                      <small>指定</small>
                    </button>
                    <button
                      class="type-option-btn"
                      :class="{ active: formData.checkInType === CheckInType.AS_WISH.value }"
                      @click="formData.checkInType = CheckInType.AS_WISH.value"
                    >
                      <Zap :size="18" />
                      <span>灵活</span>
                      <small>随时</small>
                    </button>
                  </div>
                </div>
                <div v-if="formData.checkInType === CheckInType.AS_FORCE.value" class="form-group">
                  <label>
                    <CalendarDays :size="14" />
                    选择打卡日
                  </label>
                  <div class="weekday-selector">
                    <button
                      v-for="(day, index) in weekDays"
                      :key="index"
                      class="weekday-btn"
                      :class="{ selected: formData.numbers.includes(index) }"
                      @click="toggleWeekDay(index)"
                    >
                      {{ day }}
                    </button>
                  </div>
                </div>
              </div>

              <!-- 生效时间 -->
              <div class="form-section">
                <h3 class="section-title">生效时间</h3>
                  <div class="date-range-group">
                    <div class="form-group">
                      <label>开始</label>
                      <CommonDatePicker
                        v-model="formData.beginTime"
                        placeholder="选择开始日期"
                        :maxDate="formData.endTime"
                      />
                    </div>
                    <div class="form-group">
                      <label>结束</label>
                      <CommonDatePicker
                        v-model="formData.endTime"
                        placeholder="选择结束日期"
                        :minDate="formData.beginTime"
                      />
                    </div>
                  </div>
                </div>

              <!-- 修炼方向 -->
              <div class="form-section">
                <h3 class="section-title">修炼方向 *</h3>
                <div class="training-direction-grid">
                  <button
                    v-for="type in typeOptions"
                    :key="type.value"
                    class="direction-btn"
                    :class="{ active: formData.cultivateType === type.value }"
                    :style="formData.cultivateType === type.value ? {
                      borderColor: type.color,
                      background: type.color + '15'
                    } : {}"
                    @click="formData.cultivateType = type.value"
                  >
                    <component :is="type.icon" :size="20" />
                    <span class="direction-label">{{ type.label }}</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- 底部按钮 -->
            <div class="modal-footer-embedded">
              <button class="btn-secondary" @click="closeModal">
                取消
              </button>
              <button class="btn-primary" @click="saveCheckIn">
                <Save :size="16" />
                保存
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.check-in-settings-page {
  height: 100%;
  display: flex;
  justify-content: center;
  background: var(--color-bg-secondary);
  overflow: hidden;
  padding: 24px;
}

/* 内容容器 */
.settings-container {
  display: flex;
  width: 100%;
  max-width: 1200px;
  height: 100%;
  overflow: hidden;
  background: var(--color-bg-card);
  border-radius: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

/* ========== 左侧列表面板 ========== */
.left-panel {
  width: 360px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-card);
  border-right: 1px solid var(--color-border);
  border-radius: 16px 0 0 16px;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.panel-header h2 {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
  flex: 1;
  text-align: center;
}

.back-btn,
.add-btn {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.back-btn:hover,
.add-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.add-btn {
  color: #4CAF50;
}

.add-btn:hover {
  background: rgba(76, 175, 80, 0.1);
}

/* 搜索框 */
.search-box {
  position: relative;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.search-icon {
  position: absolute;
  left: 2rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--color-text-secondary);
}

.search-input {
  width: 100%;
  padding: 0.6rem 0.75rem 0.6rem 2.25rem;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  font-size: 0.9rem;
  color: var(--color-text-primary);
  transition: border-color 0.2s ease;
  background: var(--color-bg-card);
}

.search-input:focus {
  outline: none;
  border-color: #4CAF50;
}

.clear-btn {
  position: absolute;
  right: 2rem;
  top: 50%;
  transform: translateY(-50%);
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: none;
  background: var(--color-bg-hover);
  color: var(--color-text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.clear-btn:hover {
  background: var(--color-border);
}

/* Tab筛选 */
.filter-tabs {
  display: flex;
  padding: 0.75rem 1.5rem;
  gap: 0.5rem;
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.filter-tab {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.6rem 0.75rem;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--color-text-secondary);
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.filter-tab:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.filter-tab.active {
  background: rgba(76, 175, 80, 0.1);
  color: #4CAF50;
  font-weight: 500;
}

/* 列表 */
.checkin-list {
  flex: 1;
  overflow-y: auto;
  padding: 1rem 1.5rem;
}

.checkin-list::-webkit-scrollbar {
  width: 6px;
}

.checkin-list::-webkit-scrollbar-track {
  background: transparent;
}

.checkin-list::-webkit-scrollbar-thumb {
  background: var(--color-border);
  border-radius: 3px;
}

.loading,
.empty-list {
  text-align: center;
  padding: 3rem 1rem;
  color: var(--color-text-secondary);
}

.btn-add-first {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.6rem 1rem;
  background: #4CAF50;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-add-first:hover {
  background: #45a049;
}

/* 打卡卡片 - 增强版 */
.checkin-card {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  padding: 1.25rem;
  border-radius: 12px;
  border: 2px solid var(--color-bg-hover);
  background: var(--color-bg-card);
  cursor: pointer;
  transition: all 0.2s ease;
  margin-bottom: 1rem;
}

.checkin-card:hover {
  border-color: var(--color-border);
  transform: translateX(4px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.checkin-card.selected {
  background: rgba(76, 175, 80, 0.05);
  border-color: #4CAF50;
  box-shadow: 0 2px 12px rgba(76, 175, 80, 0.2);
}

/* 拖拽占位样式 */
.ghost-checkin {
  opacity: 0.4;
  background: var(--color-bg-hover) !important;
  border: 2px dashed var(--color-border) !important;
}

.card-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}

.card-content {
  flex: 1;
  min-width: 0;
}

.card-content h4 {
  font-size: 1rem;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0 0 0.5rem 0;
}

.card-rule {
  font-size: 0.85rem;
  color: var(--color-text-secondary);
  margin: 0 0 0.75rem 0;
}

.card-progress {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.progress-bar {
  flex: 1;
  height: 8px;
  background: var(--color-bg-hover);
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s ease;
}

.progress-text {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--color-text-primary);
  min-width: 40px;
  text-align: right;
}

/* ========== 右侧详情面板 ========== */
.right-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-secondary);
  overflow: hidden;
  border-radius: 0 16px 16px 0;
}

.empty-detail {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 3rem;
  text-align: center;
}

.empty-icon {
  color: var(--color-text-tertiary);
  margin-bottom: 1.5rem;
}

.empty-detail h3 {
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0 0 0.75rem 0;
}

.empty-detail p {
  font-size: 1rem;
  color: var(--color-text-secondary);
  margin: 0 0 2rem 0;
  max-width: 400px;
}

.detail-view {
  flex: 1;
  overflow-y: auto;
  padding: 2rem;
}

/* 详情头部 */
.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2rem;
  background: var(--color-bg-card);
  border-radius: 12px;
  margin-bottom: 2rem;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 1.5rem;
}

.header-icon {
  width: 64px;
  height: 64px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}

.header-info h2 {
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0 0 0.5rem 0;
}

.header-info p {
  font-size: 0.95rem;
  color: var(--color-text-secondary);
  margin: 0;
}

.header-actions {
  position: relative;
}

.menu-btn {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  border: none;
  background: var(--color-bg-hover);
  color: var(--color-text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.menu-btn:hover {
  background: var(--color-border);
  color: var(--color-text-primary);
}

.dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 0.5rem;
  background: var(--color-bg-card);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  overflow: hidden;
  min-width: 120px;
  z-index: 10;
}

.dropdown-menu button {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border: none;
  background: var(--color-bg-card);
  color: var(--color-text-primary);
  cursor: pointer;
  transition: background 0.2s ease;
  text-align: left;
  font-size: 0.9rem;
}

.dropdown-menu button:hover {
  background: var(--color-bg-hover);
}

.dropdown-menu button.danger {
  color: #f44336;
}

.dropdown-menu button.danger:hover {
  background: rgba(244, 67, 54, 0.1);
}

/* 统计卡片 */
.stats-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.stat-card {
  background: var(--color-bg-card);
  padding: 1.5rem;
  border-radius: 12px;
  text-align: center;
}

.stat-card.highlight {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.stat-label {
  font-size: 0.9rem;
  color: var(--color-text-secondary);
  margin-bottom: 0.75rem;
}

.stat-card.highlight .stat-label {
  color: rgba(255, 255, 255, 0.9);
}

.stat-value {
  font-size: 2rem;
  font-weight: 700;
  color: var(--color-text-primary);
}

.stat-card.highlight .stat-value {
  color: white;
}

/* 本周打卡情况 */
.week-status-section {
  background: var(--color-bg-card);
  padding: 2rem;
  border-radius: 12px;
  margin-bottom: 2rem;
}

.week-status-section h3 {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0 0 1.5rem 0;
}

.week-days {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 1rem;
}

.week-day {
  text-align: center;
}

.day-status {
  width: 48px;
  height: 48px;
  margin: 0 auto 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
}

.day-status.completed {
  background: rgba(76, 175, 80, 0.1);
  color: #4CAF50;
}

.day-status.uncompleted {
  background: rgba(244, 67, 54, 0.1);
  color: #f44336;
}

.day-status.pending {
  background: var(--color-bg-hover);
  color: var(--color-text-tertiary);
}

.day-label {
  font-size: 0.85rem;
  color: var(--color-text-primary);
  margin-bottom: 0.25rem;
  font-weight: 500;
}

.day-date {
  font-size: 0.75rem;
  color: var(--color-text-secondary);
}

/* 打卡历史 */
.checkin-history-section {
  background: var(--color-bg-card);
  padding: 2rem;
  border-radius: 12px;
}

.checkin-history-section h3 {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0 0 1.5rem 0;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.history-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.25rem;
  background: var(--color-bg-secondary);
  border-radius: 8px;
  transition: all 0.2s ease;
}

.history-item:hover {
  background: var(--color-bg-hover);
}

.history-date {
  flex: 1;
}

.history-date > div:first-child {
  font-size: 0.95rem;
  font-weight: 500;
  color: var(--color-text-primary);
  margin-bottom: 0.25rem;
}

.history-time {
  font-size: 0.85rem;
  color: var(--color-text-secondary);
}

.history-status {
  padding: 0.4rem 0.75rem;
  border-radius: 6px;
  font-size: 0.85rem;
  font-weight: 500;
}

.completed-tag {
  background: rgba(76, 175, 80, 0.1);
  color: #4CAF50;
}

.late-tag {
  background: rgba(255, 152, 0, 0.1);
  color: #FF9800;
}

/* 模态框样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

.modal-content {
  background: var(--color-bg-card);
  border-radius: 16px;
  /* width: 90%; */
  /* max-width: 1000px; */
  /* height: 80vh; */
  /* max-height: 800px; */
  display: flex;
  flex-direction: column;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.modal-header h2 {
  font-size: 1.3rem;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.close-btn {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.close-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.modal-body {
  flex: 1;
  overflow: hidden;
  padding: 0;
  display: flex;
}

.two-column-layout {
  display: flex;
  height: 100%;
}

.modal-column {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
}

.left-column {
  flex: 1.5;
  border-right: 1px solid var(--color-border);
  overflow-y: auto;
}

.right-column {
  flex: 1;
  background: var(--color-bg-secondary);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 1.25rem; /* 减少内边距 */
}

.settings-scroll-area {
  flex: 1;
  overflow-y: auto;
  padding-bottom: 0.5rem;
  /* 隐藏滚动条但保留功能 */
  scrollbar-width: none;
}

.settings-scroll-area::-webkit-scrollbar {
  display: none;
}

.form-section {
  margin-bottom: 1.25rem; /* 减少间距 */
}

.section-title {
  font-size: 1rem;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0 0 1rem 0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.editor-group {
  flex: 1;
  display: flex;
  flex-direction: column;
  margin-bottom: 0;
}

.editor-group label {
  flex-shrink: 0;
}

.form-group {
  margin-bottom: 0.75rem; /* 减少表单组间距 */
}

.form-group label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.85rem; /* 稍微减小字体 */
  font-weight: 500;
  color: var(--color-text-secondary); /* 次要颜色更柔和 */
  margin-bottom: 0.4rem;
}

.form-group input[type="text"],
.form-group textarea {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  font-size: 0.95rem;
  color: var(--color-text-primary);
  transition: border-color 0.2s ease;
  box-sizing: border-box;
  font-family: inherit;
  background: var(--color-bg-card);
}

.form-group input:focus,
.form-group textarea:focus {
  outline: none;
  border-color: #4CAF50;
}

.form-group textarea {
  resize: vertical;
  min-height: 100px;
}

.editor-wrapper {
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-bg-card);
  overflow: hidden;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 400px;
}

.editor-wrapper :deep(.flash-editor) {
  flex: 1;
  padding: 12px !important;
  min-height: 0 !important; /* 允许 flex 压缩 */
  height: 100%;
}

.editor-wrapper :deep(.ProseMirror) {
  outline: none !important;
  color: var(--color-text-primary) !important;
}

.editor-wrapper :deep(.ProseMirror p) {
  color: var(--color-text-primary) !important;
}

.editor-wrapper :deep(.ProseMirror p.is-editor-empty:first-child::before) {
  color: var(--color-text-tertiary) !important;
}

.date-range-group {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.date-input {
  width: 100%;
  padding: 0.5rem; /* 减小内边距 */
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-bg-card);
  color: var(--color-text-primary);
  font-size: 0.95rem;
  font-family: inherit;
  transition: border-color 0.2s ease;
}

.date-input:focus {
  outline: none;
  border-color: #4CAF50;
}

.check-in-type-selector {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.type-option-btn {
  display: flex;
  flex-direction: row; /* 改为横向，更紧凑 */
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem; /* 减小内边距 */
  border: 1px solid var(--color-border); /* 减细边框 */
  border-radius: 8px;
  background: var(--color-bg-card);
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s ease;
}

.type-option-btn small {
  display: none; /* 隐藏小字描述，更简洁 */
}

.type-option-btn.active {
  border-color: #4CAF50;
  background: rgba(76, 175, 80, 0.1);
  color: #4CAF50;
}

.weekday-selector {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.5rem;
}

.weekday-btn {
  padding: 0.4rem; /* 减小内边距 */
  border-radius: 6px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 0.8rem;
  color: var(--color-text-secondary);
  font-weight: 500;
}

.weekday-btn:hover {
  background: var(--color-bg-hover);
  border-color: var(--color-text-tertiary);
}

.weekday-btn.selected {
  background: #4CAF50;
  border-color: #4CAF50;
  color: white;
}

.training-direction-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.75rem;
}

.direction-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  padding: 0.75rem 0.5rem; /* 减小内边距 */
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-bg-card);
  cursor: pointer;
  transition: all 0.2s ease;
  color: var(--color-text-secondary);
}

.direction-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.direction-btn.active {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  border-color: currentColor; /* 使用文字颜色（激活时会变色）作为边框 */
}

.direction-label {
  font-weight: 600;
  font-size: 0.85rem;
}

.direction-desc {
  display: none; /* 隐藏描述，更紧凑 */
}

.modal-footer-embedded {
  display: flex;
  gap: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--color-border);
  margin-top: auto;
}

.btn-primary,
.btn-secondary {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  border-radius: 8px;
  font-size: 0.95rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
}

.btn-primary {
  background: #4CAF50;
  color: white;
}

.btn-primary:hover {
  background: #45a049;
}

.btn-secondary {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  color: var(--color-text-primary);
}

.btn-secondary:hover {
  background: var(--color-bg-hover);
}

/* 响应式 */
@media (max-width: 1024px) {
  .check-in-settings-page {
    padding: 16px;
  }

  .left-panel {
    width: 320px;
  }

  .stats-cards {
    grid-template-columns: 1fr;
  }

  .week-days {
    grid-template-columns: repeat(7, 1fr);
    gap: 0.5rem;
  }

  .day-status {
    width: 40px;
    height: 40px;
  }
}

@media (max-width: 768px) {
  .check-in-settings-page {
    padding: 0;
  }

  .settings-container {
    flex-direction: column;
    border-radius: 0;
  }

  .left-panel {
    width: 100%;
    height: 40%;
    border-right: none;
    border-bottom: 1px solid var(--color-border);
    border-radius: 0;
  }

  .right-panel {
    height: 60%;
    border-radius: 0;
  }

  .training-direction-grid {
    grid-template-columns: 1fr;
  }

  .weekday-selector {
    grid-template-columns: repeat(3, 1fr);
  }

  .detail-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .header-left {
    width: 100%;
  }

  /* Modal Responsive Styles */
  .modal-body.two-column-layout {
    flex-direction: column;
    overflow-y: auto;
  }

  .modal-column.left-column {
    flex: none;
    width: 100%;
    border-right: none;
    border-bottom: 1px solid var(--color-border);
    height: auto;
    padding-bottom: 1rem;
    overflow-y: visible;
  }

  .modal-column.right-column {
    flex: none;
    width: 100%;
    height: auto;
    overflow-y: visible;
  }

  .editor-wrapper {
    min-height: 250px; /* Smaller editor on mobile */
  }

  .modal-content {
    height: 95vh;
  }
}
</style>

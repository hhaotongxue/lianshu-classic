<template>
  <div class="flash-kanban-page" :class="{ 'dark-theme': isDarkTheme }">
    <!-- 头部栏 -->
    <header class="kanban-header">
      <div class="header-left">
        <button class="back-btn" @click="$router.push('/cultivation/flash')">
          <ArrowLeft :size="18" />
          <span>返回列表</span>
        </button>
        <span class="view-title">任务看板</span>
      </div>

      <div class="header-right">
        <!-- 视图切换：按周、按天等 -->
        <div class="view-toggles" :class="'active-mode-' + viewMode">
          <div class="toggle-slider"></div>
          <button 
            :class="{ active: viewMode === 'day' }" 
            @click="setViewMode('day')"
          >日</button>
          <button 
            :class="{ active: viewMode === 'week' }" 
            @click="setViewMode('week')"
          >周</button>
          <button 
            :class="{ active: viewMode === 'month' }" 
            @click="setViewMode('month')"
          >月</button>
        </div>

        <!-- 日期选择器 -->
        <div class="date-picker-wrapper">
          <button class="date-nav-btn" @click="navigateDate(-1)" :disabled="viewMode === 'custom'" :class="{ disabled: viewMode === 'custom' }"><ChevronLeft :size="16" /></button>
          
          <div class="current-date-range">
            <CommonDatePicker
              v-model="customStartDate"
              @update:model-value="onCustomDateSelect"
            >
              <template #trigger="{ toggle, isOpen }">
                <span @click="toggle" class="date-text" :class="{active: isOpen}">{{ customStartDate || '开始日期' }}</span>
              </template>
            </CommonDatePicker>
            <span class="separator">~</span>
            <CommonDatePicker
              v-model="customEndDate"
              @update:model-value="onCustomDateSelect"
            >
              <template #trigger="{ toggle, isOpen }">
                <span @click="toggle" class="date-text" :class="{active: isOpen}">{{ customEndDate || '截止日期' }}</span>
              </template>
            </CommonDatePicker>
          </div>

          <button class="date-nav-btn" @click="navigateDate(1)" :disabled="viewMode === 'custom'" :class="{ disabled: viewMode === 'custom' }"><ChevronRight :size="16" /></button>
        </div>

        <button class="refresh-btn" @click="loadKanbanData">
          <RefreshCw :size="16" :class="{ 'loading-spin': loading }" />
          <span>刷新</span>
        </button>
      </div>
    </header>

    <!-- 看板主体区 -->
    <main class="kanban-board">
      <div v-if="loading" class="board-loading">加载中...</div>
      
      <div v-else class="kanban-columns">
        <!-- 待处理列 -->
        <div class="kanban-column column-todo">
          <div class="column-header">
            <div class="column-title">
              <span class="status-dot dot-todo"></span>
              待处理 <span class="count">{{ todoList.length }}</span>
            </div>
            <button class="add-task-btn" @click="handleCreateEmptyTask('todo')">
              <Plus :size="16" />
            </button>
          </div>
          
          <div class="column-content">
            <draggable
              class="drag-area"
              v-model="todoList"
              group="kanban-flashes"
              item-key="id"
              ghost-class="ghost-card"
              @change="(evt) => handleDragChange(evt, 'todo')"
            >
              <template #item="{ element }">
                <FlashKanbanItemCard 
                  :flash="element" 
                  @save="handleSaveCard"
                  @delete="handleDeleteCard"
                  @change-task-date="(date) => handleTaskDateChange(element, date)"
                  @change-status="(status) => handleStatusChange(element, status)"
                />
              </template>
            </draggable>
          </div>
        </div>

        <!-- 进行中列 -->
        <div class="kanban-column column-in_progress">
          <div class="column-header">
            <div class="column-title">
              <span class="status-dot dot-in_progress"></span>
              进行中 <span class="count">{{ inProgressList.length }}</span>
            </div>
            <button class="add-task-btn" @click="handleCreateEmptyTask('in_progress')">
              <Plus :size="16" />
            </button>
          </div>
          
          <div class="column-content">
            <draggable
              class="drag-area"
              v-model="inProgressList"
              group="kanban-flashes"
              item-key="id"
              ghost-class="ghost-card"
              @change="(evt) => handleDragChange(evt, 'in_progress')"
            >
              <template #item="{ element }">
                <FlashKanbanItemCard 
                  :flash="element" 
                  @save="handleSaveCard"
                  @delete="handleDeleteCard"
                  @change-task-date="(date) => handleTaskDateChange(element, date)"
                  @change-status="(status) => handleStatusChange(element, status)"
                />
              </template>
            </draggable>
          </div>
        </div>

        <!-- 已完成列 -->
        <div class="kanban-column column-done">
          <div class="column-header">
            <div class="column-title">
              <span class="status-dot dot-done"></span>
              已完成 <span class="count">{{ doneList.length }}</span>
            </div>
            <button class="add-task-btn" @click="handleCreateEmptyTask('done')">
              <Plus :size="16" />
            </button>
          </div>
          
          <div class="column-content">
            <draggable
              class="drag-area"
              v-model="doneList"
              group="kanban-flashes"
              item-key="id"
              ghost-class="ghost-card"
              @change="(evt) => handleDragChange(evt, 'done')"
            >
              <template #item="{ element }">
                <FlashKanbanItemCard 
                  :flash="element" 
                  @save="handleSaveCard"
                  @delete="handleDeleteCard"
                  @change-task-date="(date) => handleTaskDateChange(element, date)"
                  @change-status="(status) => handleStatusChange(element, status)"
                />
              </template>
            </draggable>
          </div>
        </div>
      </div>
    </main>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, inject, type Ref } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowLeft, ChevronLeft, ChevronRight, RefreshCw, Plus } from 'lucide-vue-next';
import draggable from 'vuedraggable';
import FlashKanbanItemCard from './components/FlashKanbanItemCard.vue';
import CommonDatePicker from '@/core/components/common/CommonDatePicker.vue';
import { getFlashListAPI, saveFlashStatusAPI, saveFlashAPI, deleteFlashAPI, saveFlashListSortAPI } from '@/api/trajectory/flash/flashApi';
import { useGlobalTags } from '@/core/composables/useGlobalTags';
import { successMessage, errorMessage } from '@/core/utils/messageUtils';
import { confirmDanger } from '@/core/utils/confirmUtils';
import { generateUUIDv7 } from '@/core/utils/uuid';

const router = useRouter();
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));

// 状态列表
const todoList = ref<any[]>([]);
const inProgressList = ref<any[]>([]);
const doneList = ref<any[]>([]);

const loading = ref(false);

// 日期视图模式
const viewMode = ref<'day' | 'week' | 'month' | 'custom'>((localStorage.getItem('flashKanbanViewMode') as any) || 'day');
const referenceDate = ref(new Date());

const getLocalSafely = (key: string) => {
  const val = localStorage.getItem(key);
  return (val === 'null' || val === 'undefined' || val === null) ? '' : val;
};

const customStartDate = ref<string>(getLocalSafely('flashKanbanCustomStart'));
const customEndDate = ref<string>(getLocalSafely('flashKanbanCustomEnd'));

const { tags: globalTags } = useGlobalTags('GLOBAL');
const { tags: flashTags } = useGlobalTags('FLASH');

const availableTags = computed(() => {
  const merged = [...flashTags.value, ...globalTags.value];
  const seen = new Set<string>();
  return merged.filter(t => {
    if (seen.has(t.id)) return false;
    seen.add(t.id);
    return true;
  });
});

const getTagsFromIds = (tagIds: string[] | undefined) => {
  if (!tagIds || tagIds.length === 0) return [];
  return tagIds
    .map(id => availableTags.value.find(t => t.id === id))
    .filter(t => t !== undefined);
};

// 计算仅依赖视角的日期范围
const calculatedRange = computed(() => {
  const ref = new Date(referenceDate.value);
  const start = new Date(ref);
  const end = new Date(ref);
  
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);
  
  if (viewMode.value === 'week') {
    const day = start.getDay();
    const diff = start.getDate() - day + (day === 0 ? -6 : 1); // 调整到周一
    start.setDate(diff);
    end.setDate(start.getDate() + 6);
  } else if (viewMode.value === 'month') {
    start.setDate(1);
    end.setMonth(end.getMonth() + 1, 0);
  }
  
  // yyyy-mm-dd 格式用于 API
  const pad = (n: number) => n.toString().padStart(2, '0');
  return {
    start: `${start.getFullYear()}-${pad(start.getMonth()+1)}-${pad(start.getDate())}`,
    end: `${end.getFullYear()}-${pad(end.getMonth()+1)}-${pad(end.getDate())}`
  };
});

// 计算组件最终使用的实际日期范围
const dateRange = computed(() => {
  if (viewMode.value === 'custom') {
    return { start: customStartDate.value, end: customEndDate.value };
  }
  return calculatedRange.value;
});

// 同步计算结果到UI
watch([calculatedRange, viewMode], ([newRange, newMode]) => {
  if (newMode !== 'custom') {
    customStartDate.value = newRange.start;
    customEndDate.value = newRange.end;
  }
}, { immediate: true });

const setViewMode = (mode: 'day' | 'week' | 'month') => {
  viewMode.value = mode;
  localStorage.setItem('flashKanbanViewMode', mode);
};

const onCustomDateSelect = () => {
  viewMode.value = 'custom';
  localStorage.setItem('flashKanbanViewMode', 'custom');
  localStorage.setItem('flashKanbanCustomStart', customStartDate.value || '');
  localStorage.setItem('flashKanbanCustomEnd', customEndDate.value || '');
  loadKanbanData();
};

const navigateDate = (step: number) => {
  if (viewMode.value === 'custom') return;
  const newDate = new Date(referenceDate.value);
  if (viewMode.value === 'day') newDate.setDate(newDate.getDate() + step);
  if (viewMode.value === 'week') newDate.setDate(newDate.getDate() + (step * 7));
  if (viewMode.value === 'month') newDate.setMonth(newDate.getMonth() + step);
  referenceDate.value = newDate;
};

const resetToToday = () => {
  referenceDate.value = new Date();
};

const loadKanbanData = async () => {
  loading.value = true;
  try {
    const params: any = {
      pageNum: 1,
      pageSize: 1000, // 看板一次性加载多一点
      orderBySort: true,
      hasTaskDate: true // 确保只加载已设定日期的看板任务
    };
    
    if (dateRange.value.start && dateRange.value.start !== 'null') {
      params.taskDateStart = dateRange.value.start;
      params.taskDateEnd = dateRange.value.end;
    }
    
    const res = await getFlashListAPI(params);
    if (res.code === 200) {
      const allData = (res.data || []).map((f: any) => ({
        ...f,
        tags: getTagsFromIds(f.tagIds)
      }));
      
      todoList.value = allData.filter((f: any) => (f.status === 'todo' || (!f.status && !f.done)));
      inProgressList.value = allData.filter((f: any) => f.status === 'in_progress');
      doneList.value = allData.filter((f: any) => (f.status === 'done' || f.done));
    }
  } catch (err) {
    console.error('看板数据加载失败', err);
  } finally {
    loading.value = false;
  }
};

const handleDragChange = async (evt: any, currentStatus: string) => {
  const getList = (status: string) => {
    if (status === 'todo') return todoList;
    if (status === 'in_progress') return inProgressList;
    if (status === 'done') return doneList;
    return null;
  };

  const targetList = getList(currentStatus);
  if (!targetList) return;

  if (evt.moved) {
    // 同列移动只更新排序
    const ids = targetList.value.map((i: any) => i.id);
    try {
      await saveFlashListSortAPI(ids);
    } catch (err) {
      console.error('排序保存失败', err);
    }
  } else if (evt.added) {
    // 跨列移动（移入），需更新状态和本列新排序
    const element = evt.added.element;
    const oldStatus = element.status || 'todo';
    
    if (oldStatus !== currentStatus) {
      element.status = currentStatus;
      element.done = currentStatus === 'done';
      
      try {
        await saveFlashStatusAPI({ id: element.id, status: currentStatus });
        const ids = targetList.value.map((i: any) => i.id);
        await saveFlashListSortAPI(ids);
      } catch (err) {
        console.error('更新状态或排序失败', err);
        errorMessage('操作失败');
      }
    }
  }
};



const handleSaveCard = async (data: { flash: any; contentMd: string; tags?: any[] }) => {
  try {
    const payload: any = { id: data.flash.id, contentMd: data.contentMd };
    if (data.tags !== undefined) {
      payload.tagIds = data.tags.map(t => t.id);
    }
    const res = await saveFlashAPI(payload);
    if (res.code === 200) {
      data.flash.contentMd = data.contentMd;
      if (data.tags !== undefined) {
        data.flash.tags = data.tags;
      }
      successMessage('已保存');
    }
  } catch (err) {
    console.error('保存失败', err);
    errorMessage('保存失败');
  }
};

const handleDeleteCard = async (flash: any) => {
  const confirmed = await confirmDanger({
    title: '删除闪念',
    message: '确定要删除这条闪念吗？(放入回收站)'
  });
  if (!confirmed) return;
  try {
    const res = await deleteFlashAPI(flash.id);
    if (res.code === 200) {
      successMessage('已删除');
      loadKanbanData();
    }
  } catch (err) {
    console.error('删除失败', err);
    errorMessage('删除失败');
  }
};

const handleTaskDateChange = async (flash: any, date: string | null) => {
  try {
    const res = await saveFlashAPI({ id: flash.id, taskDate: date });
    if (res.code === 200) {
      flash.taskDate = date || undefined;
      successMessage(date ? '日期已更新' : '日期已清除');
    }
  } catch (err) {
    console.error('日期更新失败', err);
    errorMessage('日期更新失败');
  }
};

const handleStatusChange = async (flash: any, newStatus: string) => {
  const previousStatus = flash.status || 'todo';
  if (previousStatus === newStatus) return;

  const getList = (status: string) => {
    if (status === 'todo') return todoList;
    if (status === 'in_progress') return inProgressList;
    if (status === 'done') return doneList;
    return null;
  };

  const removeList = getList(previousStatus);
  const addList = getList(newStatus);

  if (removeList) {
    removeList.value = removeList.value.filter(item => item.id !== flash.id);
  }

  // 修改状态数据
  flash.status = newStatus;
  flash.done = newStatus === 'done';

  // 乐观插入新列顶部
  if (addList) {
    addList.value.unshift(flash);
  }

  try {
    const res = await saveFlashStatusAPI({ id: flash.id, status: newStatus });
    if (res.code !== 200 && res.code !== 0) {
      throw new Error(res.msg || '切换失败');
    }
  } catch (err: any) {
    // 回滚
    flash.status = previousStatus;
    flash.done = previousStatus === 'done';
    if (addList) {
      addList.value = addList.value.filter(item => item.id !== flash.id);
    }
    if (removeList) {
      removeList.value.unshift(flash);
    }
    errorMessage('状态切换失败: ' + (err.message || '网络错误'));
  }
};

const handleCreateEmptyTask = async (status: string) => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const taskDate = `${year}-${month}-${day}`;
  
  const newId = generateUUIDv7();
  const newTask: any = {
    id: newId,
    contentMd: '',
    status: status,
    taskDate: taskDate,
    createTime: new Date(),
    updateTime: new Date(),
    tags: []
  };

  let targetList: any;
  if (status === 'todo') targetList = todoList;
  else if (status === 'in_progress') targetList = inProgressList;
  else if (status === 'done') targetList = doneList;

  // 乐观更新
  if (targetList) {
    targetList.value.unshift(newTask);
  }
  
  try {
    const res = await saveFlashAPI({
      id: newId,
      status,
      taskDate,
      contentMd: '',
    });
    
    if (res.code !== 200) {
      throw new Error(res.msg || '创建失败');
    }
  } catch (err: any) {
    // 回滚
    if (targetList) {
      targetList.value = targetList.value.filter((item: any) => item.id !== newId);
    }
    console.error('创建任务失败', err);
    errorMessage(err.message || '创建失败，数据已回滚');
  }
};

watch([viewMode, referenceDate], () => {
  loadKanbanData();
});

onMounted(() => {
  loadKanbanData();
});

</script>

<style scoped>
.flash-kanban-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-page);
  overflow: hidden;
}

.kanban-header {
  height: 60px;
  min-height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  background: transparent;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
  width: 200px;
}

.back-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: transparent;
  border: none;
  cursor: pointer;
  color: var(--color-text-secondary);
  font-size: 14px;
  padding: 4px 8px;
  border-radius: 6px;
  transition: background 0.2s;
}

.back-btn:hover {
  background: var(--color-bg-active);
  color: var(--color-text-primary);
}

.view-title {
  font-weight: 600;
  font-size: 16px;
  color: var(--color-text-primary);
}

.view-toggles {
  position: relative;
  display: flex;
  background: transparent;
  padding: 4px;
  border-radius: 8px;
  border: 1px solid var(--color-border);
  z-index: 1;
}

.toggle-slider {
  position: absolute;
  top: 4px;
  bottom: 4px;
  width: calc((100% - 8px) / 3);
  background: var(--color-bg-active);
  border-radius: 6px;
  z-index: -1;
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.active-mode-day .toggle-slider {
  transform: translateX(0);
}
.active-mode-week .toggle-slider {
  transform: translateX(100%);
}
.active-mode-month .toggle-slider {
  transform: translateX(200%);
}

.view-toggles button {
  flex: 1;
  background: transparent !important;
  border: none;
  padding: 4px 16px;
  border-radius: 6px;
  cursor: pointer;
  color: var(--color-text-secondary);
  font-size: 13px;
  transition: color 0.3s;
  box-shadow: none !important;
}

.view-toggles button.active {
  color: var(--color-primary);
  font-weight: 500;
}

.date-picker-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
}

.date-nav-btn {
  background: var(--color-bg-page);
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  width: 28px;
  height: 28px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}
.date-nav-btn:hover {
  background: var(--color-bg-active);
  color: var(--color-primary);
}

.current-date-range {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
  width: auto;
  min-width: 236px;
  justify-content: center;
}

.date-text {
  cursor: pointer;
  transition: color 0.2s;
  padding: 2px 8px;
  border-radius: 4px;
  white-space: nowrap;
}

.date-text:hover, .date-text.active {
  color: var(--color-primary);
  background: var(--color-bg-active);
}

.separator {
  color: var(--color-text-tertiary);
  margin: 0 2px;
}

.date-nav-btn.disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 24px;
}

.refresh-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: transparent;
  border: 1px solid var(--color-border);
  cursor: pointer;
  color: var(--color-text-secondary);
  font-size: 13px;
  padding: 6px 12px;
  border-radius: 6px;
  transition: all 0.2s;
}

.refresh-btn:hover {
  background: var(--color-bg-active);
  color: var(--color-text-primary);
}

.loading-spin {
  animation: spin 1s linear infinite;
}

@keyframes spin { 100% { transform: rotate(360deg); } }

.kanban-board {
  flex: 1;
  overflow-x: auto;
  overflow-y: hidden;
  padding: 24px;
}

.board-loading {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  color: var(--color-text-secondary);
  font-size: 14px;
}

.kanban-columns {
  display: flex;
  gap: 20px;
  height: 100%;
  min-width: 900px;
}

.kanban-column {
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0; /* 强制所有列严格等宽，不受内部内容撑大影响 */
}

.column-header {
  padding: 16px 12px 16px 4px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.column-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.count {
  font-size: 12px;
  background: var(--color-bg-active);
  padding: 2px 8px;
  border-radius: 12px;
  color: var(--color-text-secondary);
  font-weight: normal;
}

.add-task-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4px;
  border-radius: 6px;
  transition: all 0.2s;
}

.add-task-btn:hover {
  background: var(--color-bg-active);
  color: var(--color-text-primary);
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.dot-todo { background: #3B82F6; }
.dot-in_progress { background: #F59E0B; }
.dot-done { background: #10B981; }

.column-content {
  flex: 1;
  padding: 8px 16px 8px 4px; /* 增加右侧 padding 拉开与滚动条的距离 */
  overflow-y: auto;
}

.drag-area {
  min-height: 100%;
  height: 100%;
}

.ghost-card {
  opacity: 0.5;
  background: #F3F4F6;
  border: 2px dashed #D1D5DB;
}

.dark-theme .ghost-card {
  background: #374151;
  border-color: #4B5563;
}
</style>

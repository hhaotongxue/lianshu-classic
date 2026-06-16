<script setup lang="ts">
import { ref, computed, onMounted, watch, inject, type Ref } from 'vue';
import {
  Layers,
  MoveHorizontal,
} from 'lucide-vue-next';
import FlashInputForm from '@/views/cultivation/flash/components/FlashInputForm.vue';
import FlashItemCard from '@/views/cultivation/flash/components/FlashItemCard.vue';
import { useGlobalTags, type Tag } from '@/core/composables/useGlobalTags';

import {
  getFlashListAPI,
  saveFlashAPI,
  saveFlashDoneAPI,
  deleteFlashAPI,
  getFlashDailyFocusStatsAPI
} from '@/api/trajectory/flash/flashApi';
import type { Flash } from '@/api/trajectory/flash/flashData';
import { successMessage, errorMessage } from '@/core/utils/messageUtils';
import { confirmDanger } from '@/core/utils/confirmUtils';
import DailyActionStat from '@/views/cultivation/calendar/components/stats/DailyActionStat.vue';

// 注入主题状态
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));

// 扩展 Flash 类型
interface FlashWithTags extends Flash {
  tags?: Tag[];
}

// ============ 标签管理 ============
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

const getTagsFromIds = (tagIds: string[] | undefined): Tag[] => {
  if (!tagIds || tagIds.length === 0) return [];
  return tagIds
    .map(id => availableTags.value.find(t => t.id === id))
    .filter((t): t is Tag => t !== undefined);
};

// ============ 筛选状态 ============
const currentFilter = ref<'all' | 'completed'>('all');

const setFilter = (type: 'all' | 'completed') => {
  currentFilter.value = type;
};

// 统计数据
const statsData = ref({
  todayDone: 0,
  todoTotal: 0
});

// ============ 数据池 (Single Pool) ============
const flashPool = ref<Map<string, FlashWithTags>>(new Map());

const loading = ref(false);
const loadingMore = ref(false);
const pageNum = ref(1);
const pageSize = ref(20);
const hasMore = ref(true);

// 编辑状态
const editingFlashId = ref<string | null>(null);

// 加载统计数据
const loadDailyFocusStats = async () => {
  try {
    const res = await getFlashDailyFocusStatsAPI();
    if (res.code === 200 && res.data) {
      statsData.value.todayDone = res.data.todayDone || 0;
      statsData.value.todoTotal = res.data.todoTotal || 0;
    }
  } catch (error) {
    console.error('加载今日完成数据失败:', error);
  }
};

// 所有池内的对象
const currentPoolItems = computed(() => Array.from(flashPool.value.values()));

// 计算置顶列表（派生派发）
const pinnedList = computed(() => {
  return currentPoolItems.value.filter(f => f.pinned).sort((a, b) => {
    if (currentFilter.value === 'completed') {
      const timeA = a.doneDate ? new Date(a.doneDate).getTime() : 0;
      const timeB = b.doneDate ? new Date(b.doneDate).getTime() : 0;
      return timeB - timeA;
    }
    const timeA = a.pinnedTime ? new Date(a.pinnedTime).getTime() : (a.createTime ? new Date(a.createTime).getTime() : 0);
    const timeB = b.pinnedTime ? new Date(b.pinnedTime).getTime() : (b.createTime ? new Date(b.createTime).getTime() : 0);
    return timeB - timeA;
  });
});

// 计算非置顶列表（派生派发）
const unpinnedList = computed(() => {
  return currentPoolItems.value.filter(f => !f.pinned).sort((a, b) => {
      if (currentFilter.value === 'completed') {
        const timeA = a.doneDate ? new Date(a.doneDate).getTime() : 0;
        const timeB = b.doneDate ? new Date(b.doneDate).getTime() : 0;
        return timeB - timeA;
      }
      const timeA = a.createTime ? new Date(a.createTime).getTime() : 0;
      const timeB = b.createTime ? new Date(b.createTime).getTime() : 0;
      return timeB - timeA;
    });
});

// ============ 编辑操作 ============
const startEditing = (flash: Flash) => {
  editingFlashId.value = flash.id ?? null;
};

const cancelEditing = () => {
  editingFlashId.value = null;
};

// 切换完成状态
const toggleDone = async (flashId: string, currentDone: boolean | null | undefined) => {
  const flash = flashPool.value.get(flashId);
  if (!flash) return;
  
  const targetDone = !currentDone;
  try {
    // 乐观 UI：移除该项（由于状态互斥，其将不再满足当前 view 条件）
    flashPool.value.delete(flashId);

    const res = await saveFlashDoneAPI({ id: flashId, done: targetDone });

    if (res.code === 200) {
      successMessage(targetDone ? '已完成' : '已恢复');
      await loadDailyFocusStats();
    } else {
      flashPool.value.set(flashId, flash); // 回滚
      errorMessage('操作失败');
    }
  } catch (error) {
    flashPool.value.set(flashId, flash); // 回滚
    console.error('切换完成状态失败:', error);
    errorMessage('操作失败');
  }
};

// 切换置顶
const togglePin = async (item: FlashWithTags) => {
  const isPinned = !item.pinned;
  const targetFlash = flashPool.value.get(item.id!);
  
  if (targetFlash) {
    targetFlash.pinned = isPinned;
    targetFlash.pinnedTime = isPinned ? new Date().toISOString() : undefined;
  }
  
  try {
    await saveFlashAPI({ id: item.id!, pinned: isPinned });
    successMessage(isPinned ? '已置顶' : '已取消置顶');
  } catch (error) {
    if (targetFlash) targetFlash.pinned = !isPinned; // 回滚
    console.error('操作失败:', error);
    errorMessage('操作失败');
  }
};

// 删除闪念
const handleDelete = async (item: FlashWithTags) => {
  const confirmed = await confirmDanger('删除后无法恢复，确定要删除这条闪念吗？');
  if (!confirmed) return;

  const targetFlash = flashPool.value.get(item.id!);
  
  try {
    // 乐观删除
    if (item.id) {
       flashPool.value.delete(item.id);
    }
    
    await deleteFlashAPI(item.id!);
    successMessage('删除成功');
    await loadDailyFocusStats();
  } catch (e) {
    // 回滚
    if (item.id && targetFlash) {
       flashPool.value.set(item.id, targetFlash);
    }
    console.error('删除失败:', e);
    errorMessage('删除失败');
  }
};

// 保存编辑
const handleSaveFromCard = async ({ flash, contentMd, tags }: { flash: Flash; contentMd: string; tags: Tag[] }) => {
  try {
    const tagIds = tags.map(t => t.id);
    await saveFlashAPI({
      id: flash.id,
      contentMd: contentMd,
      flashType: flash.flashType,
      todoDate: flash.todoDate,
      done: flash.done,
      tagIds,
    });
    successMessage('保存成功');
    cancelEditing();
    await loadAllData(true);
    await loadDailyFocusStats();
  } catch (error) {
    console.error('保存失败:', error);
    errorMessage('保存失败');
  }
};

// ============ 数据加载 ============
const loadPinnedFlashes = async () => {
  try {
    const params: any = {
      pinned: true,
      pageNum: 1,
      pageSize: 100, // 置顶全量加载或满足一页足够大
    };

    if (currentFilter.value === 'completed') {
      params.done = true;
    } else {
      params.done = false;
    }

    const res = await getFlashListAPI(params);
    if (res.code === 200) {
      (res.data || []).forEach(item => {
        flashPool.value.set(item.id!, {
          ...item,
          tags: getTagsFromIds(item.tagIds),
        });
      });
    }
  } catch (error) {
    console.error('加载置顶失败:', error);
  }
};

const loadFlashes = async (reset = true) => {
  try {
    if (reset) {
      loading.value = true;
      pageNum.value = 1;
      hasMore.value = true;
    } else {
      loadingMore.value = true;
    }

    const params: any = {
      pageNum: pageNum.value,
      pageSize: pageSize.value,
      pinned: false, // 隔离：查询时不包含置顶闪念
    };

    if (currentFilter.value === 'completed') {
      params.done = true;
    } else {
      params.done = false;
    }

    const res = await getFlashListAPI(params);

    if (res.code === 200) {
      if (reset) {
         // 清理旧的非置顶数据，全盘保留置顶数据
         const keysToKeep = new Set<string>();
         flashPool.value.forEach((v, k) => {
           if (v.pinned) keysToKeep.add(k);
         });
         const newMap = new Map<string, FlashWithTags>();
         keysToKeep.forEach(k => {
           newMap.set(k, flashPool.value.get(k)!);
         });
         flashPool.value = newMap;
      }

      const newFlashes = (res.data || []);
      newFlashes.forEach(item => {
        flashPool.value.set(item.id!, {
          ...item,
          tags: getTagsFromIds(item.tagIds)
        });
      });
      
      hasMore.value = newFlashes.length >= pageSize.value;
    }
  } catch (error) {
    console.error('加载失败:', error);
    errorMessage('加载失败');
  } finally {
    loading.value = false;
    loadingMore.value = false;
  }
};

const loadAllData = async (reset = true) => {
  if (reset) {
    flashPool.value.clear();
    await loadPinnedFlashes();
  }
  await loadFlashes(reset);
};

// 加载更多
const loadMore = async () => {
  if (loadingMore.value || !hasMore.value) return;
  pageNum.value += 1;
  await loadAllData(false);
};

// 快速添加
const handleQuickAdd = async (data: {
  contentMd: string;
  priority: number;
  tags: Tag[];
}) => {
  try {
    const tagIds = data.tags.map(t => t.id);
    const res = await saveFlashAPI({
      contentMd: data.contentMd,
      done: false,
      priority: data.priority,
      tagIds,
    });

    if (res.code === 200) {
      const newFlash: FlashWithTags = {
        id: res.data?.id,
        contentMd: data.contentMd,
        done: false,
        priority: data.priority,
        pinned: false,
        tagIds: tagIds,
        tags: data.tags,
        createTime: new Date(),
        updateTime: new Date(),
      };

      if (currentFilter.value === 'all') {
        flashPool.value.set(res.data!.id!, newFlash);
      }
      loadDailyFocusStats();
    } else {
      errorMessage('保存失败: ' + res.msg);
    }
  } catch (error) {
    errorMessage('网络异常，保存失败');
  }
};

// 滚动加载
const listRef = ref<HTMLElement>();
const handleScroll = () => {
  if (!listRef.value) return;
  const { scrollTop, scrollHeight, clientHeight } = listRef.value;
  if (scrollTop + clientHeight >= scrollHeight - 100) {
    loadMore();
  }
};

onMounted(() => {
  loadAllData(true);
  loadDailyFocusStats();
});

// 监听筛选条件变化
watch(currentFilter, () => {
  loadAllData(true);
});
</script>

<template>
  <div class="side-work-panel">
    <!-- 区域标题 + 筛选 -->
    <div class="section-header">
      <div class="section-title-row">
        <h2 class="section-title">支线</h2>
      </div>

      <div class="header-right">
        <!-- 统计 -->
        <div class="stats-compact">
          <DailyActionStat
            :todo-total="statsData.todoTotal"
            :todo-done="statsData.todayDone"
          />
        </div>

        <!-- 筛选 -->
        <div class="filter-tabs">
          <button 
            class="filter-tab" 
            :class="{ active: currentFilter === 'all' }" 
            @click="setFilter('all')"
          >
            <Layers :size="14" :stroke-width="1.5" />
            <span>全部</span>
          </button>
          <button 
            class="filter-tab" 
            :class="{ active: currentFilter === 'completed' }" 
            @click="setFilter('completed')"
          >
            <MoveHorizontal :size="14" :stroke-width="1.5" />
            <span>已完成</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 主内容区：输入框 + 列表 -->
    <div class="flash-content" ref="listRef" @scroll="handleScroll">
      <!-- 输入框 -->
      <div class="input-zone">
        <FlashInputForm
          :date="new Date()"
          @submit="handleQuickAdd"
        />
      </div>

      <!-- 卡片列表 -->
      <div class="card-list-zone">
        
        <!-- 置顶列表区 -->
        <div v-if="pinnedList.length > 0" class="zone-divider">
          <span class="divider-text">📌 置顶</span>
        </div>
        
        <FlashItemCard
          v-for="item in pinnedList"
          :key="item.id"
          :flash="item"
          :is-editing="editingFlashId === item.id"
          @start-edit="startEditing(item)"
          @cancel-edit="cancelEditing"
          @save="handleSaveFromCard"
          @delete="handleDelete"
          @toggle-done="toggleDone(item.id, item.done)"
          @toggle-pin="togglePin"
        />

        <!-- 常规列表区标题（有置顶且有普通时展示） -->
        <div v-if="pinnedList.length > 0 && unpinnedList.length > 0" class="zone-divider">
          <span class="divider-text">📝 普通</span>
        </div>

        <FlashItemCard
          v-for="item in unpinnedList"
          :key="item.id"
          :flash="item"
          :is-editing="editingFlashId === item.id"
          @start-edit="startEditing(item)"
          @cancel-edit="cancelEditing"
          @save="handleSaveFromCard"
          @delete="handleDelete"
          @toggle-done="toggleDone(item.id, item.done)"
          @toggle-pin="togglePin"
        />

        <!-- 空状态 -->
        <div v-if="unpinnedList.length === 0 && pinnedList.length === 0 && !loading" class="empty-state">
          <span class="empty-icon">📝</span>
          <p>暂无内容</p>
        </div>

        <!-- 加载中 -->
        <div v-if="loading" class="loading-indicator">
          加载中...
        </div>

        <!-- 加载更多 -->
        <div v-if="!loading && unpinnedList.length > 0" class="load-more-indicator">
          <div v-if="loadingMore" class="loading-more">
            加载更多...
          </div>
          <div v-else-if="!hasMore" class="no-more">
            没有更多了
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.side-work-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

/* 区域标题 */
.section-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 56px;
  margin-bottom: 12px;
}

.section-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-icon {
  font-size: 18px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

/* 紧凑统计 */
.stats-compact {
  display: flex;
  align-items: center;
  padding-right: 4px; /* Give it a little buffer on the right side */
}

/* 筛选标签 */
.filter-tabs {
  display: flex;
  gap: 2px;
  background: var(--color-bg-active);
  border-radius: 8px;
  padding: 3px;
}

.filter-tab {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 12px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--color-text-tertiary);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.filter-tab:hover {
  color: var(--color-text-secondary);
}

.filter-tab.active {
  background: var(--color-bg-card);
  color: var(--color-text-primary);
  font-weight: 500;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

/* 主内容区 */
.flash-content {
  flex: 1;
  overflow-y: auto;
  min-height: 0;
  padding-right: 16px; /* 为滚动条预留空间，避免紧贴卡片 */
}

/* 输入区域 */
.input-zone {
  flex-shrink: 0;
  padding-bottom: 6px;
}

/* 卡片列表区域 */
.card-list-zone {
  padding: 6px 0 24px;
}

/* 区域分割线/小标题 */
.zone-divider {
  display: flex;
  align-items: center;
  margin: 12px 4px 8px 4px;
}

.divider-text {
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-secondary);
}

/* 状态 */
.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: var(--color-text-tertiary);
}

.empty-icon {
  font-size: 32px;
  display: block;
  margin-bottom: 8px;
}

.empty-state p {
  margin: 0;
  font-size: 14px;
}

.loading-indicator {
  text-align: center;
  padding: 40px 20px;
  color: var(--color-text-tertiary);
  font-size: 14px;
}

.load-more-indicator {
  text-align: center;
  padding: 16px;
  font-size: 13px;
  color: var(--color-text-tertiary);
}
</style>

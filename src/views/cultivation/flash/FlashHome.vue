<template>
  <div class="flash-home" :class="{ 'dark-theme': isDarkTheme }">
    <!-- 移动端遮罩 -->
    <div 
      v-if="isMobileSidebarOpen" 
      class="mobile-overlay"
      @click="toggleMobileSidebar"
    ></div>

    <!-- 移动端菜单按钮 -->
    <button 
      v-show="!isMobileSidebarOpen"
      class="mobile-menu-btn"
      @click="toggleMobileSidebar"
    >
      <Menu :size="20" />
      <span>菜单</span>
    </button>

    <!-- 主容器 -->
    <div class="container">
      <!-- 两栏布局: 左侧边栏 + 右侧主内容 -->
      <div class="two-column-layout">
        <!-- 左侧边栏：统计 + 标签筛选 -->
        <aside
          v-if="!singleViewMode"
          class="left-sidebar"
          :class="{ 'mobile-open': isMobileSidebarOpen }"
        >
          <!-- 热力图区域 -->
          <!-- 热力图区域已移除 -->

          <!-- 统计区域 -->
          <!-- 统计区域 -->
          <div class="stats-section">
            <DailyActionStat
              :todo-total="statsData.todoTotal"
              :todo-done="statsData.todayDone"
            />
          </div>

          <!-- 筛选按钮组 -->
          <div class="filter-section">
            <div
              class="filter-item status-todo"
              :class="{ active: currentFilter === 'todo' }"
              @click="setFilter('todo')"
            >
              <span class="status-dot"></span>
              <span>待处理</span>
            </div>

            <div
              class="filter-item status-in-progress"
              :class="{ active: currentFilter === 'in_progress' }"
              @click="setFilter('in_progress')"
            >
              <span class="status-dot"></span>
              <span>进行中</span>
            </div>

            <div
              class="filter-item status-done"
              :class="{ active: currentFilter === 'done' }"
              @click="setFilter('done')"
            >
              <span class="status-dot"></span>
              <span>已完成</span>
            </div>

            <div class="filter-row">
              <div
                class="action-btn-half"
                :class="{ active: currentFilter === 'all' }"
                @click="setFilter('all')"
              >
                <component :is="Layers" :size="16" :stroke-width="1.5" />
                <span>全部闪念</span>
              </div>

              <!-- 跳转到看板视图 -->
              <div
                class="action-btn-half"
                @click="$router.push('/cultivation/flash/kanban')"
              >
                <component :is="LayoutDashboard" :size="16" :stroke-width="2" />
                <span>任务看板</span>
              </div>
            </div>
          </div>

          <!-- 标签分类过滤列表 -->
          <div class="tags-sidebar">
            <div class="sidebar-header">
              <span>标签</span>
            </div>
            <div class="tags-list">
              <div
                v-for="tag in availableTags"
                :key="tag.id"
                class="tag-item"
                :class="{ active: activeTagId === tag.id }"
                @click="setTagFilter(activeTagId === tag.id ? null : tag.id)"
              >
                <div class="tag-content">
                  <TagIcon 
                    :size="16" 
                    class="tag-icon-small" 
                    :style="{ color: getTagDisplayColor(tag.color) }"
                  />
                  <span class="tag-name">{{ tag.name }}</span>
                </div>
                <span class="tag-count" v-if="tagContentCounts[tag.id]">{{ tagContentCounts[tag.id] }}</span>
              </div>
            </div>
          </div>

        </aside>

        <!-- 右侧主内容：输入框 + 卡片列表 -->
        <main class="main-content" ref="listRef" @scroll="handleScroll">
          <!-- 单条查看模式 -->
          <div v-if="singleViewMode" class="single-view-container">
            <div class="single-view-header">
              <div class="single-view-title">
                <Zap :size="20" />
                <span>闪念详情</span>
              </div>
              <button class="back-to-list-btn" @click="exitSingleView">
                <X :size="16" />
                返回列表
              </button>
            </div>

            <div v-if="loadingSingleFlash" class="loading-indicator">
              加载中...
            </div>

            <FlashItemCard
              v-else-if="singleFlash"
              :flash="singleFlash"
              :is-editing="editingFlashId === singleFlash.id"
              @start-edit="startEditing(singleFlash)"
              @cancel-edit="cancelEditing"
              @save="handleSaveFromCard"
              @delete="handleDelete"
              @change-status="(status) => changeStatus(singleFlash!.id!, status)"
              @change-task-date="(date) => changeTaskDate(singleFlash!.id!, date)"
              @toggle-pin="togglePin"
            />
          </div>

          <!-- 正常列表模式 -->
          <template v-else>
            <!-- 输入框区域 -->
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
              :key="'pinned-' + item.id"
              :flash="item"
              :is-editing="editingFlashId === item.id"
              @start-edit="startEditing(item)"
              @cancel-edit="cancelEditing"
              @save="handleSaveFromCard"
              @delete="handleDelete"
              @change-status="(status) => changeStatus(item.id!, status)"
              @change-task-date="(date) => changeTaskDate(item.id!, date)"
              @toggle-pin="togglePin"
            />

            <!-- 常规列表区标题 -->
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
              @change-status="(status) => changeStatus(item.id!, status)"
              @change-task-date="(date) => changeTaskDate(item.id!, date)"
              @toggle-pin="togglePin"
            />

            <!-- 空状态 -->
            <div v-if="unpinnedList.length === 0 && pinnedList.length === 0 && !loading" class="empty-state">
              <span class="empty-icon">📝</span>
              <p>暂无内容</p>
            </div>

            <!-- 首次加载中 -->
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
          </template>
        </main>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, inject, nextTick, type Ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  CalendarIcon,
  MoreHorizontal,
  Layers,
  Menu,
  Star,
  Trash2,
  ArrowUp,
  MoveRight,
  MoveLeft,
  MoveHorizontal,
  X,
  ListTodo,
  FileText,
  FileText as FlashIcon,
  CheckSquare,
  Tag as TagIcon,
  Zap,
  LayoutDashboard
} from 'lucide-vue-next';
import { FlashEditor } from 'lianshu-editor';
import 'lianshu-editor/style.css';
import FlashInputForm from './components/FlashInputForm.vue';
import FlashItemCard from './components/FlashItemCard.vue';
import TagInput from '@/core/components/common/TagInput.vue';
import { useGlobalTags, type Tag } from '@/core/composables/useGlobalTags';
import { uploadDocumentFile } from '@/api/admin/oss/ossAPI.ts';

// 移除 API 直接导入，改为通过 dataService调用
import {
  getFlashListAPI,
  getFlashByIdAPI,
  saveFlashAPI,
  saveFlashStatusAPI,
  deleteFlashAPI,
  getFlashDailyFocusStatsAPI,
  getFlashTagCountsAPI
} from '@/api/trajectory/flash/flashApi';
import type { Flash } from '@/api/trajectory/flash/flashData';
import { successMessage, errorMessage } from '@/core/utils/messageUtils';
import { confirmDanger } from '@/core/utils/confirmUtils';
import DailyActionStat from '@/views/cultivation/calendar/components/stats/DailyActionStat.vue';

// 注入主题状态
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));
const route = useRoute();
const router = useRouter();

// 单条查看模式
const singleViewMode = ref(false);
const singleFlash = ref<FlashWithTags | null>(null);
const loadingSingleFlash = ref(false);

// 扩展 Flash 类型以包含标签
interface FlashWithTags extends Flash {
  tags?: Tag[];
}

// 怎么保持菜单的互斥状态？这个跟以前一样
const activeMenuId = ref<string | null>(null);

const toggleMenu = (id: string) => {
  activeMenuId.value = activeMenuId.value === id ? null : id;
};

const closeMenu = () => {
  activeMenuId.value = null;
};

// 切换置顶状态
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
    closeMenu();
  } catch (error) {
    // 回滚
    if (targetFlash) targetFlash.pinned = !isPinned;
    console.error('操作失败:', error);
    errorMessage('操作失败');
  }
};


const handleDelete = async (item: FlashWithTags) => {
  const confirmed = await confirmDanger('删除后无法恢复，确定要删除这条闪念吗？');
  if (!confirmed) return;

  const targetFlash = flashPool.value.get(item.id!);
  
  try {
    // 乐观删除
    activeMenuId.value = null;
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

// ============ 标签/标签管理 ============
const { tags: globalTags } = useGlobalTags('GLOBAL');
const { tags: flashTags } = useGlobalTags('FLASH');

// 合并全局 + FLASH 标签（去重），用于 tagId → Tag 对象的查找
const availableTags = computed(() => {
  const merged = [...flashTags.value, ...globalTags.value];
  const seen = new Set<string>();
  return merged.filter(t => {
    if (seen.has(t.id)) return false;
    seen.add(t.id);
    return true;
  });
});

// 根据tagIds查找对应的Tag对象
const getTagsFromIds = (tagIds: string[] | undefined): Tag[] => {
  if (!tagIds || tagIds.length === 0) return [];
  return tagIds
    .map(id => availableTags.value.find(t => t.id === id))
    .filter((t): t is Tag => t !== undefined);
};

// 修改状态
const changeStatus = async (flashId: string, newStatus: string) => {
  const flash = flashPool.value.get(flashId);
  if (!flash) return;
  const oldStatus = flash.status;

  try {
    // 乐观 UI
    flash.status = newStatus;
    // 同步更新 done
    if (newStatus === 'done') {
      flash.done = true;
      flash.doneDate = new Date().toISOString();
    } else {
      flash.done = false;
      flash.doneDate = undefined;
    }

    if (currentFilter.value !== 'all' && currentFilter.value !== newStatus) {
      flashPool.value.delete(flashId); // 取消匹配当前视图
    }

    const res = await saveFlashStatusAPI({ id: flashId, status: newStatus });
    if (res.code === 200) {
      successMessage(`状态已更新`);
      await loadDailyFocusStats();
      loadAllTagCounts(); // 切换完成状态可能影响未完成总数
    } else {
      // 回滚
      flash.status = oldStatus;
      flash.done = oldStatus === 'done';
      if (currentFilter.value !== 'all' && currentFilter.value !== newStatus) {
        flashPool.value.set(flashId, flash);
      }
      errorMessage('操作失败');
    }
  } catch (error) {
    console.error('修改状态失败:', error);
    flash.status = oldStatus; // 回滚
    flash.done = oldStatus === 'done';
    if (currentFilter.value !== 'all' && currentFilter.value !== newStatus) {
      flashPool.value.set(flashId, flash);
    }
    errorMessage('操作失败');
  }
};

// 修改任务日期
const changeTaskDate = async (flashId: string, taskDate: string | null) => {
  const flash = flashPool.value.get(flashId);
  if (!flash) return;
  const oldDate = flash.taskDate;

  try {
    flash.taskDate = taskDate || undefined;
    if (singleViewMode.value && singleFlash.value) {
      singleFlash.value.taskDate = taskDate || undefined;
    }
    
    await saveFlashAPI({ id: flashId, taskDate: taskDate });
    successMessage(taskDate ? '已将闪念日期安排至: ' + taskDate : '已取消任务安排日期');
  } catch (err) {
    flash.taskDate = oldDate;
    if (singleViewMode.value && singleFlash.value) {
      singleFlash.value.taskDate = oldDate;
    }
    console.error('安排日期失败', err);
    errorMessage('操作失败');
  }
};



// ============ 响应式侧边栏 ============
const isMobileSidebarOpen = ref(false);

const toggleMobileSidebar = () => {
  isMobileSidebarOpen.value = !isMobileSidebarOpen.value;
};

// ============ 筛选状态 ============
const showFlash = ref(true);
const currentFilter = ref<'all' | 'todo' | 'in_progress' | 'done'>('todo');



// 今日完成统计（从API获取）
const statsData = ref({
  todayDone: 0,
  todoTotal: 0
});

// 标签状态
const activeTagId = ref<string | null>(null);

const setTagFilter = (tagId: string | null) => {
  activeTagId.value = tagId;
};

// ============ 标签统计 ============
const tagContentCounts = ref<Record<string, number>>({});
const loadAllTagCounts = async () => {
  try {
    const isCompleted = currentFilter.value === 'done';
    let params: any = {};
    if (currentFilter.value !== 'all') {
      params.status = currentFilter.value;
    }
    const res = await getFlashTagCountsAPI(params);
    if (res.code === 200 && res.data) {
      tagContentCounts.value = res.data;
    }
  } catch (error) {
    console.error('Failed to load flash tag counts:', error);
  }
};

// 设置筛选类型
const setFilter = (type: 'all' | 'todo' | 'in_progress' | 'done') => {
  currentFilter.value = type;
};



// ============ 数据池 (Single Pool) ============
const flashPool = ref<Map<string, FlashWithTags>>(new Map());

const loading = ref(false);
const loadingMore = ref(false);
const pageNum = ref(1);
const pageSize = ref(20);
const hasMore = ref(true);

// 颜色映射
const colorBlockColors = [
  { name: 'gray', bg: '#9CA3AF' },
  { name: 'blue', bg: '#3B82F6' },
  { name: 'cyan', bg: '#22D3EE' },
  { name: 'green', bg: '#4ADE80' },
  { name: 'lime', bg: '#A3E635' },
  { name: 'yellow', bg: '#FACC15' },
  { name: 'cream', bg: '#FDE047' },
  { name: 'orange', bg: '#FB923C' },
  { name: 'pink', bg: '#F472B6' },
  { name: 'purple', bg: '#C084FC' },
  { name: 'red', bg: '#F87171' },
];

const getTagDisplayColor = (color: string | undefined) => {
  if (!color) return '#6b7280';
  if (color.startsWith('#')) return color;
  const match = colorBlockColors.find(c => c.name === color);
  return match ? match.bg : '#6b7280';
};



// 加载今日完成统计数据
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
    if (currentFilter.value === 'done') {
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
    if (currentFilter.value === 'done') {
      const timeA = a.doneDate ? new Date(a.doneDate).getTime() : 0;
      const timeB = b.doneDate ? new Date(b.doneDate).getTime() : 0;
      return timeB - timeA;
    }
    const timeA = a.createTime ? new Date(a.createTime).getTime() : 0;
    const timeB = b.createTime ? new Date(b.createTime).getTime() : 0;
    return timeB - timeA;
  });
});

// ============ 编辑状态 ============
const editingFlashId = ref<string | null>(null);
const editingContent = ref('');
const editingTags = ref<Tag[]>([]);
const flashEditorRefs = ref<Record<string, any>>({});

const setFlashEditorRef = (id: string, el: any) => {
  if (el) flashEditorRefs.value[id] = el;
};

// ============ 图片上传配置 ============
const imageConfig = computed(() => {
  return {
    uploader: customImageUploader,
    maxSize: 30, // 30MB
    acceptTypes: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    onError: errorMessage
  };
});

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

const startEditing = (flash: Flash) => {
  editingFlashId.value = flash.id;
  editingContent.value = flash.contentJson;
  editingTags.value = (flash as FlashWithTags).tags ? [...(flash as FlashWithTags).tags!] : [];
};

const cancelEditing = () => {
  editingFlashId.value = null;
  editingContent.value = '';
  editingTags.value = [];
};

const saveFlash = async (flash: Flash) => {
  // Original saveFlash implementation, kept for compatibility if needed or removed if fully replaced.
  // Actually, handleSaveFromCard will replace its usage.
  // ... (keep existing implementation or remove if unused)
};

const handleSaveFromCard = async ({ flash, contentMd, tags }: { flash: Flash; contentMd: string; tags: Tag[] }) => {
  try {
     // 将Tag对象转换为tagIds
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

    if (singleViewMode.value && singleFlash.value?.id === flash.id) {
      // 单条查看模式：重新拉取单条数据
      await loadSingleFlash(flash.id!);
    } else {
      await loadAllData(true); // 重置分页
    }

    await loadDailyFocusStats(); // 刷新今日完成数据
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

    if (activeTagId.value) params.tagId = activeTagId.value;
    if (currentFilter.value !== 'all') {
      params.status = currentFilter.value;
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
      pinned: false,
    };

    if (activeTagId.value) params.tagId = activeTagId.value;
    if (currentFilter.value !== 'all') {
      params.status = currentFilter.value;
    }

    const res = await getFlashListAPI(params);

    if (res.code === 200) {
      if (reset) {
         // 在重置分页加载的情况下，我们需要清理旧的非置顶数据，但全盘保留已存在的置顶数据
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
    flashPool.value.clear(); // 强制刷盘式全量复原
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

// ============ 操作 ============
const handleQuickAdd = async (data: {
  contentMd: string;
  priority: number;
  tags: Tag[];
}) => {
  try {
    // 将Tag对象转换为tagIds
    const tagIds = data.tags.map(t => t.id);

    // 🔄 后台异步保存
    const res = await saveFlashAPI({
      contentMd: data.contentMd,
      status: 'todo',
      priority: data.priority,
      tagIds,
    });

    if (res.code === 200) {
      // 🚀 乐观 UI：立即添加到列表顶部
      const newFlash: FlashWithTags = {
        id: res.data?.id,
        contentMd: data.contentMd,
        status: 'todo',
        done: false,
        priority: data.priority,
        pinned: false,
        tagIds: tagIds,
        tags: data.tags,
        createTime: new Date(),
        updateTime: new Date(),
      };

      // 根据当前筛选条件决定是否显示：既然新增固定是未处理状态，在"全部"和"未处理"分类下都应该乐观追加
      if (currentFilter.value === 'all' || currentFilter.value === 'todo') {
        flashPool.value.set(res.data!.id!, newFlash);
      }

      // 刷新统计数据
      loadDailyFocusStats();
      loadAllTagCounts();
    } else {
      errorMessage('保存失败: ' + res.msg);
    }
  } catch (error) {
    errorMessage('网络异常，保存失败');
  }

};

// ============ 格式化 ============
const formatTime = (timeStr: string | undefined | Date): string => {
  if (!timeStr) return '';
  try {
      const date = new Date(timeStr);
      if (isNaN(date.getTime())) {
          return 'Invalid Date';
      }
      const now = new Date();
      const diff = now.getTime() - date.getTime();
      const minutes = Math.floor(diff / 60000);
      const hours = Math.floor(diff / 3600000);
      const days = Math.floor(diff / 86400000);

      if (minutes < 1) return '刚刚';
      if (minutes < 60) return `${minutes}分钟前`;
      if (hours < 24) return `${hours}小时前`;
      if (days < 7) return `${days}天前`;

      return `${date.getMonth() + 1}-${date.getDate()}`;
  } catch (e) {
      return 'Error';
  }
};

const formatTodoDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  if (date.toDateString() === today.toDateString()) return '今天';
  if (date.toDateString() === tomorrow.toDateString()) return '明天';
  
  return `${date.getMonth() + 1}月${date.getDate()}日`;
};

// ============ 滚动加载 ============
const listRef = ref<HTMLElement>();
const handleScroll = () => {
  if (!listRef.value) return;
  const { scrollTop, scrollHeight, clientHeight } = listRef.value;
  // 距离底部100px时触发加载
  if (scrollTop + clientHeight >= scrollHeight - 100) {
    loadMore();
  }
};

onMounted(() => {
  const flashId = route.query.flashId as string;
  if (flashId) {
    loadSingleFlash(flashId);
  } else {
    loadAllData(true);
    loadDailyFocusStats();
  }
  loadAllTagCounts();
});

// 监听筛选条件变化，重新加载数据
watch(currentFilter, () => {
  if (!singleViewMode.value) {
    loadAllData(true);
    loadAllTagCounts(); // 同步刷新对应条件下的标签统计数
  }
});

watch(activeTagId, () => {
  if (!singleViewMode.value) {
    loadAllData(true);
  }
});

// 监听路由 flashId 参数变化
watch(() => route.query.flashId, (flashId) => {
  if (flashId) {
    loadSingleFlash(flashId as string);
  } else {
    exitSingleView();
  }
});

// 加载单条闪念
async function loadSingleFlash(flashId: string) {
  try {
    loadingSingleFlash.value = true;
    singleViewMode.value = true;
    const res = await getFlashByIdAPI(flashId);
    if (res.code === 200 && res.data) {
      singleFlash.value = {
        ...res.data,
        tags: getTagsFromIds(res.data.tagIds)
      };
    } else {
      errorMessage('闪念不存在或已删除');
      exitSingleView();
    }
  } catch (error) {
    console.error('加载闪念失败:', error);
    errorMessage('加载失败');
    exitSingleView();
  } finally {
    loadingSingleFlash.value = false;
  }
}

// 退出单条查看模式
function exitSingleView() {
  singleViewMode.value = false;
  singleFlash.value = null;
  if (route.query.flashId) {
    router.push('/cultivation/flash');
  }
  loadAllData(true);
  loadDailyFocusStats();
}
</script>

<style scoped>
.flash-home {
  width: 100%;
  height: 100vh; /* 强制使用视口高度，确保内部滚动生效 */
  background: var(--color-bg-page);
  display: flex;
  justify-content: center;
  position: relative;
  overflow: hidden;
}

/* 状态颜色圆点 */
.status-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin: 0 4px; /* 水平居中，总宽占据16px，与下方的16px图标完美对齐 */
}
.status-todo .status-dot { background-color: #3B82F6; }
.status-in-progress .status-dot { background-color: #F59E0B; }
.status-done .status-dot { background-color: #10B981; }

.filter-item.active.status-todo { background-color: rgba(59, 130, 246, 0.1); color: #2563EB; }
.filter-item.active.status-in-progress { background-color: rgba(245, 158, 11, 0.1); color: #B45309; }
.filter-item.active.status-done { background-color: rgba(16, 185, 129, 0.1); color: #047857; }
.dark-theme .filter-item.active.status-todo { color: #60A5FA; background-color: rgba(96, 165, 250, 0.15); }
.dark-theme .filter-item.active.status-in-progress { color: #FCD34D; }
.dark-theme .filter-item.active.status-done { color: #6EE7B7; }





/* 移动端遮罩 */
.mobile-overlay {
  display: none;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.4);
  z-index: 99;
  backdrop-filter: blur(2px);
}

.container {
  width: 100%;
  max-width: 1200px; /* 最大宽度限制 */
  height: 100%;
  display: flex;
  padding: 0 40px; /* 增加左右边距，防止内容贴边 */
  box-sizing: border-box;
}





/* 两栏布局 */
.two-column-layout {
  width: 100%;
  height: 100%;
  display: flex;
  gap: 40px; /* 增加两栏之间的间距 */
}

/* 左侧边栏 */
/* 左侧边栏 */
.left-sidebar {
  width: 300px; /* 固定宽度 */
  height: 100%;
  /* background: rgba(150, 150, 150, 0.2); 临时背景色 - 灰色，显示整体容器 */
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  flex-shrink: 0;
  transition: transform 0.3s ease; /* 添加过渡效果 */
  /* 移除 z-index，使用默认层级 */
  padding: 16px 0 24px 0; /* 顶部16px与右侧对齐，底部24px */
  box-sizing: border-box;
}

/* 标签边栏区域 */
.tags-sidebar {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 0 0 24px; /* 统一移除左右 padding，为了和上的 filter-section 齐宽 */
  overflow-y: auto;
  min-height: 0;
}

.sidebar-header {
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-tertiary);
  margin-bottom: 8px;
  padding-left: 16px; /* 对齐文本 */
}

.tags-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.tag-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px; /* 与 filter-item 对齐! */
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.tag-item:hover {
  background: var(--color-bg-hover);
}

.tag-item.active {
  background: var(--color-bg-active);
}

.tag-content {
  display: flex;
  align-items: center;
  gap: 8px; /* 与 filter-item 对齐! */
}

.tag-icon-small {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
}

/* 标签统计数药丸 */
.tag-count {
  font-size: 12px;
  color: var(--color-text-tertiary);
  background: var(--color-bg-hover);
  padding: 2px 8px;
  border-radius: 12px;
  min-width: 20px;
  text-align: center;
}

.tag-name {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.tag-item:hover .tag-name,
.tag-item.active .tag-name {
  color: var(--color-text-primary);
}

/* 提示图标分隔 */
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

/* 日历区域 */
.calendar-section {
  padding: 0 16px 24px 16px; /* 添加左右内边距，与其他模块对齐；顶部无padding，与右侧对齐 */
  /* background: rgba(255, 200, 200, 0.3); 临时背景色 - 粉红 */
}

/* 统计区域 */
.stats-section {
  padding: 16px 20px; /* 调整内边距 */
  /* background: rgba(200, 255, 200, 0.3); 临时背景色 - 绿色 */
  height: 80px; /* 固定高度，确保布局稳定 */
  display: flex;
  align-items: center;
  position: relative;
  justify-content: space-between;
}



/* 筛选区域 */
.filter-section {
  padding: 16px 0; /* 移除左右内边距，使背景全宽 */
  /* background: rgba(200, 200, 255, 0.3); 临时背景色 - 蓝色 */
  display: flex;
  flex-direction: column;
  gap: 2px; /* 菜单项之间 1px 间距 */
}

.filter-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px; /* 文字缩进 16px 以对齐上方内容 */
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  color: var(--color-text-secondary);
  font-size: 14px;
}

.filter-item:hover {
  background: var(--color-bg-hover);
}

.filter-item.active {
  background: var(--color-bg-active);
  color: var(--color-text-primary);
  font-weight: 500;
}

.filter-row {
  display: flex;
  gap: 8px;
  width: 100%;
  padding: 0;
  margin-top: 8px;
  margin-bottom: 4px;
  box-sizing: border-box;
}

.action-btn-half {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding: 8px 16px;
  gap: 8px;
  border-radius: 8px;
  background: transparent;
  border: none;
  color: var(--color-text-secondary);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.action-btn-half svg {
  color: inherit;
}

.action-btn-half:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.action-btn-half.active {
  background: var(--color-bg-active);
  color: var(--color-text-primary);
  font-weight: 500;
}

/* 置顶笔记列表区域 */
.pinned-list-section {
  padding: 16px 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
  overflow-y: auto;
  min-height: 0;
}

/* 右侧主内容 */
.main-content {
  flex: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow-y: auto; /* 修改：允许主内容区域整体滚动 */
  min-width: 0;
  padding-right: 16px; /* 为滚动条预留空间，避免紧贴卡片 */
}

/* 输入区域 */
.input-zone {
  flex-shrink: 0;
  padding: 16px 0 6px 0; /* 底部6px */
  background: var(--color-bg-page);
}

/* 卡片列表区域 */
.card-list-zone {
  /* 移除 overflow-y: auto 和 flex: 1，让它随内容撑开 */
  padding: 6px 0 24px; /* 顶部6px，与输入框底部共12px，等于卡片间距 */
  background: var(--color-bg-page);
}

/* 卡片项容器 */
.item-card {
  margin-bottom: 12px;
  cursor: default;
}

.flash-edit-wrapper {
  background: var(--color-bg-card);
  border: 1px solid #3B82F6;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.1);
  overflow: visible; /* 允许 Popover 溢出 */
}

/* 标签显示样式 */
.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 0;
}

.read-tag-item {
  display: inline-flex;
  align-items: center;
  font-size: 14px; /* 与编辑模式一致 */
  color: #3B82F6;
  background: rgba(59, 130, 246, 0.08);
  padding: 2px 6px; /* 减小左右边距 */
  border-radius: 4px;
}


.item-card.done {
  opacity: 0.6;
}

.item-card.done .card-content {
  text-decoration: line-through;
  color: var(--color-text-tertiary);
}

/* 编辑状态不需要额外样式，由内部的 flash-edit-wrapper 控制 */

/* 闪念卡片包装器 - 使用与输入框一致的样式 */
.flash-card-wrapper.styled-wrapper {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.02);
  transition: all 0.2s;
  display: flex;
  flex-direction: column;
  gap: 0;
}

.flash-card-wrapper.styled-wrapper:hover {
  border-color: var(--color-divider);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

/* 头部区域 - 对应输入框的底部工具栏 */
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  background: var(--color-bg-card);
  border-radius: 12px 12px 0 0;
  height: 48px;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  color: var(--color-text-tertiary);
}

.meta-time {
  color: var(--color-text-secondary);
  font-weight: 500;
}

.meta-date {
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--color-text-tertiary);
}

/* 内容区 - 对应输入框的编辑器区域 */
.card-content {
  padding: 4px 16px 12px 16px; /* 左右16px与头部对齐，上下保留空间 */
  flex: 1;
  min-width: 0;
}

/* 头部操作区 */
.header-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

/* 完成按钮 */
.complete-btn {
  background: transparent;
  border: none;
  padding: 4px;
  color: var(--color-text-tertiary);
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.complete-btn:hover {
  background: var(--color-bg-active);
  color: #3B82F6;
}

.complete-btn.completed {
  color: #3B82F6;
}

.complete-btn.completed:hover {
  background: #EFF6FF;
}

/* 更多按钮 */
.more-btn {
  background: transparent;
  border: none;
  padding: 4px;
  color: var(--color-text-tertiary);
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.more-btn:hover {
  background: var(--color-bg-active);
  color: var(--color-text-primary);
}

/* 下拉菜单容器 */
.menu-container {
  position: relative;
}

/* 下拉菜单 */
.dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  padding: 4px;
  z-index: 1001; /* 高于其他元素 */
  min-width: 120px;
  display: flex;
  flex-direction: column;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  cursor: pointer;
  font-size: 13px;
  color: var(--color-text-secondary);
  border-radius: 4px;
  transition: all 0.2s;
}

.menu-item:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.menu-item.delete {
  color: #EF4444;
}

.menu-item.delete:hover {
  background: #FEF2F2;
}

/* 背景遮罩 */
.menu-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
  cursor: default;
}

/* 待办设置面板 */
.settings-panel {
  min-width: 260px;
}

.dropdown-header {
  padding: 10px 14px;
  border-bottom: 1px solid var(--color-divider);
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-secondary);
  letter-spacing: 0.3px;
}

.todo-settings {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 4px 4px 8px;
}

.todo-settings .setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 8px;
}

.todo-settings .setting-row label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--color-text-secondary);
}

.todo-settings .date-input {
  padding: 5px 10px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-bg-card);
  color: var(--color-text-primary);
  font-size: 12px;
  font-family: inherit;
  transition: border-color 0.2s;
}

.todo-settings .date-input:focus {
  outline: none;
  border-color: #3B82F6;
}

.todo-settings .rating-group {
  display: flex;
  gap: 2px;
}

.todo-settings .rating-btn {
  padding: 3px;
  border: none;
  background: transparent;
  color: var(--color-border);
  cursor: pointer;
  transition: all 0.15s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.todo-settings .rating-btn:hover {
  transform: scale(1.1);
}

.todo-settings .rating-btn.star.active {
  color: var(--color-text-primary);
}

.todo-settings .rating-btn.bolt.active {
  color: var(--color-text-primary);
}

/* 待办面板底部 */
.todo-footer {
  padding: 8px 12px;
  border-top: 1px solid var(--color-divider);
}

.todo-confirm-btn {
  width: 100%;
  padding: 8px 16px;
  border: none;
  border-radius: 8px;
  background: #3B82F6;
  color: white;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.todo-confirm-btn:hover {
  background: #2563EB;
}

/* 下拉动画 */
.dropdown-fade-enter-active,
.dropdown-fade-leave-active {
  transition: all 0.2s ease;
}

.dropdown-fade-enter-from,
.dropdown-fade-leave-to {
  opacity: 0;
  transform: translateY(4px);
}

/* 编辑器只读模式样式 */
.content-editor-readonly {
  pointer-events: none;
  border: none !important;
  background: transparent !important;
  box-shadow: none !important;
  outline: none !important;
}

/* 确保所有嵌套元素都无边框 */
.content-editor-readonly :deep(*:not(input[type="checkbox"])) {
  border: none !important;
  box-shadow: none !important;
  outline: none !important;
}

.content-editor-readonly :deep(.flash-editor) {
  border: none !important;
  background: transparent !important;
  min-height: auto !important;
  padding: 8px 12px !important;
  box-shadow: none !important;
  outline: none !important;
}

.content-editor-readonly :deep(.flash-toolbar) {
  display: none !important;
}

.content-editor-readonly :deep(.flash-content) {
  padding: 0 !important;
  min-height: auto !important;
  border: none !important;
}

.content-editor-readonly :deep(.ProseMirror) {
  padding: 0 !important;
  border: none !important;
  outline: none !important;
  color: var(--color-text-primary) !important;
  caret-color: var(--color-text-primary) !important;
}

.content-editor-readonly :deep(.ProseMirror p) {
  color: var(--color-text-primary) !important;
}

.content-editor-readonly :deep(.ProseMirror *) {
  color: inherit !important;
}

.content-editor-readonly :deep(.ProseMirror p.is-editor-empty:first-child::before) {
  color: var(--color-text-tertiary) !important;
}

.content-editor-readonly :deep(.flash-footer) {
  display: none !important;
}

/* 编辑模式包装器 - 使用与输入框一致的样式 */
.flash-edit-wrapper.styled-wrapper {
  width: 100%; /* 确保宽度与只读模式一致 */
  box-sizing: border-box; /* 确保边框和padding计入宽度 */
  background: var(--color-bg-card);
  border: 1px solid #3B82F6; /* 编辑时使用蓝色边框 */
  border-radius: 12px;
  /* 移除光晕阴影，只保留边框 */
  transition: all 0.2s;
  display: flex;
  flex-direction: column;
  gap: 0;
}

/* 编辑器容器 */
.flash-edit-wrapper .editor-container {
  padding: 4px;
}

/* 无边框编辑器样式 */
.flash-edit-wrapper .borderless-editor {
  border: none !important;
  background: transparent !important;
  box-shadow: none !important;
  outline: none !important;
  padding: 0 !important;
}

.flash-edit-wrapper .borderless-editor :deep(*:not(input[type="checkbox"])) {
  border: none !important;
  box-shadow: none !important;
  outline: none !important;
}

.flash-edit-wrapper .borderless-editor :deep(.flash-editor) {
  min-height: 120px !important;
  padding: 8px 12px !important;
  border: none !important;
}

.flash-edit-wrapper .borderless-editor :deep(.ProseMirror) {
  color: var(--color-text-primary) !important;
  caret-color: var(--color-text-primary) !important;
}

.flash-edit-wrapper .borderless-editor :deep(.ProseMirror p) {
  color: var(--color-text-primary) !important;
}

.flash-edit-wrapper .borderless-editor :deep(.ProseMirror *) {
  color: inherit !important;
}

.flash-edit-wrapper .borderless-editor :deep(.ProseMirror p.is-editor-empty:first-child::before) {
  color: var(--color-text-tertiary) !important;
}

/* 底部操作栏 - 对应输入框的底部工具栏 */
.flash-edit-wrapper .edit-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  background: var(--color-bg-card);
  border-radius: 0 0 12px 12px;
  height: 48px;
}

.action-left,
.action-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 取消按钮 - 圆形灰色X图标 */
.cancel-icon-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #F3F4F6;
  color: #6B7280;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  padding: 0;
}

.cancel-icon-btn:hover {
  background: #E5E7EB;
  color: #374151;
}

/* 保存按钮 - 圆形蓝色箭头，与输入框的发送按钮完全一致 */
.save-arrow-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #3B82F6;
  color: white;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 2px 4px rgba(59, 130, 246, 0.3);
  padding: 0;
}

.save-arrow-btn:hover {
  background: #2563EB;
  transform: translateY(-1px);
}

/* 移动端菜单按钮 - 仿照知识库详情页的目录按钮 */
.mobile-menu-btn {
  display: none; /* 默认隐藏，在media query中显示 */
  position: fixed; /* 固定定位 */
  bottom: 40px; /* 距离底部 */
  left: 20px;
  z-index: 101;
  padding: 10px 16px;
  border-radius: 20px; /* 胶囊形状 */
  border: 1px solid var(--color-border);
  background: var(--color-bg-card);
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  color: var(--color-text-primary);
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  transition: all 0.2s;
  font-size: 14px;
  font-weight: 500;
}

.mobile-menu-btn:hover {
  background: var(--color-bg-hover);
  transform: translateY(-2px);
}

.mobile-menu-btn:active {
  transform: scale(0.95);
}

/* 响应式样式 */
@media (max-width: 1000px) {
  .flash-home {
    justify-content: flex-start; /* 移动端靠左显示（或充满） */
  }

  .container {
    padding: 0; /* 移动端移除容器内边距，利用 sidebar 的 padding */
  }

  .two-column-layout {
    position: relative;
    gap: 0; /* 移动端移除列间距 */
  }

  .left-sidebar {
    position: fixed; /* 改为 fixed 防止受 container padding 影响 */
    left: 0;
    top: 0;
    bottom: 0;
    transform: translateX(-100%); /* 默认隐藏 */
    box-shadow: 2px 0 12px rgba(0,0,0,0.1);
    /* 移动端恢复 padding 以避免内容贴边 */
    padding: 24px;
    width: 300px; /* 移动端宽度稍小 */
    min-width: unset;
    z-index: 100; /* 在移动端遮罩之上，但远低于全局弹窗（通常 9998+） */
    background: var(--color-bg-page);
  }

  .left-sidebar.mobile-open {
    transform: translateX(0);
  }
  
  .mobile-menu-btn {
    display: flex; /* 小屏幕显示按钮 */
  }

  .mobile-overlay {
    display: block; /* 小屏幕允许显示遮罩 */
    z-index: 99; /* 在侧边栏下方，遮挡主内容 */
  }
  
  .input-zone {
    padding-left: 20px; /* 移动端内容保留一些边距 */
    padding-right: 20px;
    padding-top: 60px; /* 按钮下方 */
  }

  .card-list-zone {
    padding-left: 20px;
    padding-right: 20px;
  }
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: var(--color-text-tertiary);
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 12px;
}

.empty-state p {
  margin: 0;
  font-size: 14px;
}

/* 加载中 */
.loading-indicator {
  text-align: center;
  padding: 20px;
  color: var(--color-text-tertiary);
  font-size: 13px;
}

/* 加载更多指示器 */
.load-more-indicator {
  text-align: center;
  padding: 16px 20px;
  color: var(--color-text-tertiary);
  font-size: 13px;
}

.loading-more {
  color: #3B82F6;
}

.no-more {
  color: #D1D5DB;
}


/* 单条查看模式 */
.single-view-container {
  padding: 20px;
  width: 100%;
  max-width: 800px;
  margin: 0 auto;
  box-sizing: border-box;
}

.single-view-container :deep(.flash-item-container) {
  width: 100%;
}

.single-view-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--color-border);
}

.single-view-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.back-to-list-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  color: var(--color-text-secondary);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.back-to-list-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

/* 闪念高亮动画 */
:deep(.flash-highlight) {
  animation: flashHighlight 2s ease-out;
}

@keyframes flashHighlight {
  0% {
    background: rgba(59, 130, 246, 0.2);
    transform: scale(1.02);
  }
  100% {
    background: transparent;
    transform: scale(1);
  }
}

/* 看板切换按钮 */
.kanban-nav-item {
  margin-top: 16px;
}

</style>

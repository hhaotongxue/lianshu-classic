<script setup lang="ts">
import { ref, watch, inject, Ref, onMounted, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n'; // 导入useI18n
import useUserStore from '@/core/stores/user';
import type { KnowledgeBase as ApiKnowledgeBase, KnowledgeBaseListData, KnowledgeBaseParam } from '@/api/trajectory/knowledge-base/knowledgeBaseData';
import {
  saveKnowledgeBaseAPI,
  getKnowledgeBaseListAPI,
  deleteKnowledgeBaseByIdAPI,
  saveKnowledgeBaseListSortAPI,
  updateKnowledgeBaseFrequentAPI
} from '@/api/trajectory/knowledge-base/knowledgeBaseApi';
import { getFlashHeatmapStatsAPI } from '@/api/trajectory/flash/flashApi';
import { useGlobalEvents } from '@/views/ai/composables/useEvents';
import { generateUUIDv7 } from '@/core/utils/uuid';
import { useModuleConfig } from '@/core/composables/useModuleConfig';
import { openUrl } from '@/core/utils/openUrl';

// 扩展KnowledgeBase类型，添加UI需要的属性
interface KnowledgeBase extends ApiKnowledgeBase {
  coverBg?: string;
}

// 引入所需图标
import {
  CheckCircle,
  Book,
  BarChart3,
  Calendar,
  Settings,
  Globe,
  BookOpen,
  LogOut,
  House,
  Hash,
  Users,
  MessageSquare,
  Share2,
  Tag,
  Plus,
  Trash,
  X,
  Sun,
  Moon,
  Monitor,
  PanelLeftClose,
  ExternalLink,
  PanelLeftOpen,
  User,
  TrendingUp,
  ChevronDown,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Menu,
  MoreHorizontal,
  Scissors,
  Lock,
  Download,
  Sparkles,
  FileText,
  Newspaper,
  Lightbulb,
  Star,
  SwatchBook,
  CalendarCheck,
  Image,
  Swords,
  Target,
  Timer, Flower
} from 'lucide-vue-next';

// 引入通知组件
import NotificationView from './NotificationView.vue';
import CreateKnowledgeBaseModal from '@/views/cultivation/knowledge-base/components/CreateKnowledgeBaseModal.vue';
import GlobalSettingsModal from '@/core/components/common/GlobalSettingsModal.vue';
import BookSettingsModal from '@/core/components/book/BookSettingsModal.vue';
import { usePopoutWindow } from '@/core/composables/usePopoutWindow';
import SidebarBookshelf from '@/core/components/sidebar/SidebarBookshelf.vue';
import HeatmapCalendar from './calendar/components/HeatmapCalendar.vue';

const router = useRouter();
const userStore = useUserStore();
const { locale, t } = useI18n(); // 使用i18n

// 使用模块配置
const { visibleMenuModules, loadConfig } = useModuleConfig();

// 图标映射
const iconMap: Record<string, any> = {
  Sun,
  Newspaper,
  Tag,
  Star,
  TrendingUp,
  Globe,
  Lightbulb,
  SwatchBook,
  CalendarCheck,
  Share2,
  Image,
  Flower,
  Swords,
  Target,
  Timer,
};

// 接收props
const props = defineProps<{
  isMobileMode?: boolean;
}>();

// 定义emit
const emit = defineEmits<{
  toggleSidebar: []
}>();

// 注入移动端关闭菜单函数
const closeMobileMenu = inject<() => void>('closeMobileMenu', () => {});

// 弹出窗口功能
const { openInNewWindow } = usePopoutWindow();

// 在新窗口打开当前页面
const handleOpenInNewWindow = () => {
  openInNewWindow();
};

// 切换侧边栏状态
// 切换侧边栏状态
const handleToggleSidebar = () => {
  emit('toggleSidebar');
};



// 注入全局主题状态和切换函数
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));
const themeMode = inject<Ref<'light' | 'dark' | 'system'>>('themeMode', ref('system'));
const globalToggleTheme = inject<Function>('toggleTheme', () => {});
const setThemeMode = inject<Function>('setThemeMode', () => {});

// 将AI相关逻辑保留，以便父组件仍可以使用
const isAiPanelOpenRef = inject<Ref<boolean>>('isAiPanelOpen', ref(false));
const aiPanelActive = ref(false);

// 通知组件引用
const notificationRef = ref(null);

// 添加通知展开状态
const isNotificationExpanded = ref(false);

// 知识库数据供侧边栏使用
const sidebarKnowledgeBases = ref<KnowledgeBase[]>([]);

// 热力图数据
const dailyStats = ref<Record<string, number>>({});

// 热力图收起状态管理
const isHeatmapCollapsed = ref(localStorage.getItem('heatmapCollapsed') === 'true');

// 切换热力图收起/展开状态
const toggleHeatmapCollapse = () => {
  isHeatmapCollapsed.value = !isHeatmapCollapsed.value;
  localStorage.setItem('heatmapCollapsed', String(isHeatmapCollapsed.value));
};

// 今日日期字符串 (YYYY-MM-DD)
const todayDateStr = computed(() => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
});

// 今日闪念数量
const todayFlashCount = computed(() => dailyStats.value[todayDateStr.value] || 0);

// 知识库数量
const knowledgeBaseCount = computed(() => sidebarKnowledgeBases.value.length);

// 定义随机颜色数组，用于知识库封面背景
const coverColors = [
  '#6366F1', '#14B8A6', '#F43F5E', '#F97316', '#8B5CF6',
  '#10B981', '#EC4899', '#F59E0B', '#6B7280', '#0EA5E9',
  '#84CC16', '#EF4444'
];

// 当前选中的知识库ID
const selectedKnowledgeBaseId = ref<string | null>(null);

// 获取知识库封面背景色
const getKnowledgeBaseCoverBg = (index: number) => {
  return coverColors[index % coverColors.length];
};

// 加载知识库列表（仅加载常用知识库用于侧边栏显示）
const loadKnowledgeBases = async () => {
  try {
    // 调用API获取知识库列表
    const response = await getKnowledgeBaseListAPI({});
    if (response.code === 200 && response.data) {
      // 客户端过滤常用知识库（只显示 frequent === 1 的）
      const frequentKnowledgeBases = response.data.filter(knowledgeBase => knowledgeBase.frequent === 1);
      // 为每本书添加封面背景色
      sidebarKnowledgeBases.value = frequentKnowledgeBases.map((knowledgeBase, index) => ({
        ...knowledgeBase,
        coverBg: getKnowledgeBaseCoverBg(index)
      }));
    }
  } catch (error) {
    console.error('加载知识库列表时出错:', error);
  }
};

// 加载热力图统计数据
const loadHeatmapStats = async () => {
  try {
    // 计算日期范围（77天）
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 计算77天前的日期
    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - 76);

    // 如果起始日期不是周日，就向后移动到下一个周日
    const startDayOfWeek = startDate.getDay();
    if (startDayOfWeek !== 0) {
      startDate.setDate(startDate.getDate() + (7 - startDayOfWeek));
    }

    // 计算结束日期：从今天开始，填充到周六
    const endDate = new Date(today);
    const todayDayOfWeek = today.getDay();
    if (todayDayOfWeek !== 6) {
      endDate.setDate(endDate.getDate() + (6 - todayDayOfWeek));
    }

    // 格式化日期为 yyyy-MM-dd
    const formatDate = (date: Date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    const res = await getFlashHeatmapStatsAPI({
      startDate: formatDate(startDate),
      endDate: formatDate(endDate)
    });

    if (res.code === 200 && res.data) {
      dailyStats.value = res.data.dailyStats || {};
    }
  } catch (error) {
    console.error('加载热力图数据失败:', error);
  }
};

const navigateTo = (path: string, newWindow = false) => {
  if (newWindow) {
    const origin = window.location.origin;
    window.open(`${origin}${path}`, '_blank');
  } else {
    router.push(path);
  }
  // 移动端模式下，点击菜单项后关闭菜单
  if (props.isMobileMode) {
    closeMobileMenu();
  }
};

// 保留toggleAiPanel函数以便暴露给父组件
const toggleAiPanel = () => {
  if (isAiPanelOpenRef) {
    isAiPanelOpenRef.value = !isAiPanelOpenRef.value;
    aiPanelActive.value = isAiPanelOpenRef.value;
  }
};

// 获取当前路由路径，用于高亮显示当前页面
// const currentPath = ref(route.path);
const route = useRoute();
const currentPath = computed(() => route.path);

// 页面加载时，从本地存储恢复侧边栏状态
onMounted(() => {
  // 加载模块配置
  loadConfig();

  // 加载知识库列表和热力图数据
  loadKnowledgeBases();
  loadHeatmapStats();
})

// 监听路由变化，更新选中的知识库ID
watch(() => route.path, (newPath) => {
  // 如果当前路由是知识库详情页，提取知识库ID
  const knowledgeBaseMatch = newPath.match(/^\/cultivation\/knowledge-base\/([^/]+)$/);
  if (knowledgeBaseMatch) {
    selectedKnowledgeBaseId.value = knowledgeBaseMatch[1];
  } else {
    // 如果不在知识库详情页，清除选中状态
    selectedKnowledgeBaseId.value = null;
  }
}, { immediate: true });

// 注入侧边栏收起状态
const isSidebarCollapsed = inject<Ref<boolean>>('isSidebarCollapsed', ref(false));

// 监听侧边栏收起，刷新热力图数据
watch(isSidebarCollapsed, (collapsed) => {
  // 当侧边栏从展开变为收起时，刷新热力图（下次展开时数据就是最新的）
  if (collapsed) {
    console.log('[SidebarView] 侧边栏收起，刷新热力图数据');
    loadHeatmapStats();
  }
});

// 监听热力图收起，刷新数据
watch(isHeatmapCollapsed, (collapsed) => {
  // 当热力图从展开变为收起时，刷新数据（下次展开时数据就是最新的）
  if (collapsed) {
    console.log('[SidebarView] 热力图收起，刷新数据');
    loadHeatmapStats();
  }
});

// 计算书架是否应该显示
// 书架展开/收起状态
const isBookshelfExpanded = ref(true);

const showBookshelf = computed(() => {
  return true; // 书架始终显示，跟着侧边栏整体被覆盖
});

// 切换书架展开状态
const toggleBookshelf = () => {
  // 如果侧边栏收起，则显示浮动面板
  if (isSidebarCollapsed.value) {
    showBookshelfPopup.value = !showBookshelfPopup.value;
  } else {
    // 否则正常展开/收起
    isBookshelfExpanded.value = !isBookshelfExpanded.value;
  }
};

// 书架浮动面板状态（用于侧边栏收起时）
const showBookshelfPopup = ref(false);

// 关闭书架浮动面板
const closeBookshelfPopup = () => {
  showBookshelfPopup.value = false;
};

// 处理知识库选择事件
const handleSelectKnowledgeBase = (knowledgeBase: KnowledgeBase) => {
  console.log('Selecting knowledgeBase:', knowledgeBase.id, knowledgeBase.name);
  if (knowledgeBase.id) {
    const path = `/cultivation/knowledge-base/${knowledgeBase.id}`;
    console.log('Navigating to:', path);
    navigateTo(path); // navigateTo 已经处理了移动端菜单关闭
    // selectedKnowledgeBaseId 会由路由 watch 自动更新
  }
};

// 新增知识库相关功能
const showCreateKnowledgeBaseModal = ref(false);

// 打开新增知识库表单
const openCreateKnowledgeBaseModal = () => {
  showCreateKnowledgeBaseModal.value = true;
};

// 关闭新增知识库表单
const closeCreateBookModal = () => {
  showCreateKnowledgeBaseModal.value = false;
};

// 处理创建新书 (乐观 UI)
const handleCreateKnowledgeBase = async (knowledgeBaseData: any) => {
  try {
    // 前端生成 UUID v7
    const id = generateUUIDv7()
    console.log('[SidebarView] 🆕 生成知识库 UUIDv7:', id)

    // 准备提交的数据
    const submitData = {
      id,
      name: knowledgeBaseData.name.trim(),
      description: knowledgeBaseData.description?.trim() || '',
      cultivateType: knowledgeBaseData.cultivateType
    };

    // 🚀 乐观 UI：立即创建知识库对象并添加到列表
    const newKnowledgeBase: KnowledgeBase = {
      ...submitData,
      createTime: new Date(),
      updateTime: new Date(),
      coverBg: getKnowledgeBaseCoverBg(sidebarKnowledgeBases.value.length) // 分配封面颜色
    }

    // 立即更新本地状态
    sidebarKnowledgeBases.value = [...sidebarKnowledgeBases.value, newKnowledgeBase]

    // 立即关闭弹窗
    closeCreateBookModal();

    // 立即跳转到新知识库页面（不显示成功消息）
    navigateTo(`/cultivation/knowledge-base/${id}`);

    // 🔄 异步保存到后端（不阻塞 UI）
    saveKnowledgeBaseAPI(submitData).then(response => {
      if (response.code === 200) {
        console.log('[SidebarView] ✅ 知识库保存成功:', id)
        // 成功时静默，不弹窗
      } else {
        console.warn('[SidebarView] ⚠️ 知识库保存失败:', response.msg)
        // 失败时：1. 回滚数据 2. 提示用户
        sidebarKnowledgeBases.value = sidebarKnowledgeBases.value.filter(kb => kb.id !== id)
        alert('知识库保存失败: ' + response.msg)
      }
    }).catch(error => {
      console.error('[SidebarView] ❌ 知识库保存异常:', error)
      // 失败时：1. 回滚数据 2. 提示用户
      sidebarKnowledgeBases.value = sidebarKnowledgeBases.value.filter(kb => kb.id !== id)
      alert('网络异常，知识库保存失败')
    })
  } catch (error) {
    console.error('[SidebarView] 创建知识库出错:', error);
    alert('创建知识库出错');
  }
};

// 删除知识库确认
const showDeleteKnowledgeBaseModal = ref(false);
const knowledgeBaseToDelete = ref<KnowledgeBase | null>(null);

// 确认删除知识库
const confirmDeleteKnowledgeBase = (knowledgeBase: KnowledgeBase) => {
  knowledgeBaseToDelete.value = knowledgeBase;
  showDeleteKnowledgeBaseModal.value = true;
};

// 删除知识库
const deleteKnowledgeBase = async () => {
  if (!knowledgeBaseToDelete.value || !knowledgeBaseToDelete.value.id) return;

  try {
    const response = await deleteKnowledgeBaseByIdAPI(knowledgeBaseToDelete.value.id);
    if (response.code === 200) {
      showDeleteKnowledgeBaseModal.value = false;
      // 重新加载知识库列表
      await loadKnowledgeBases();
      // 如果删除的是当前选中的知识库，则重定向到知识库列表页
      if (selectedKnowledgeBaseId.value === knowledgeBaseToDelete.value.id) {
        navigateTo('/cultivation/knowledge-base');
      }
    } else {
      alert('删除知识库失败: ' + response.msg);
    }
  } catch (error) {
    console.error('删除知识库出错:', error);
    alert('删除知识库出错');
  }
};

// 处理知识库重新排序
const handleReorderKnowledgeBases = async (reorderedKnowledgeBases: KnowledgeBase[]) => {
  console.log('[SidebarView] 📦 知识库重新排序:', reorderedKnowledgeBases.map(kb => kb.name));

  // 乐观更新 UI
  sidebarKnowledgeBases.value = reorderedKnowledgeBases;

  // 提取 ID 列表（按新顺序）
  const ids = reorderedKnowledgeBases.map(kb => kb.id);

  try {
    await saveKnowledgeBaseListSortAPI(ids);
    console.log('[SidebarView] ✅ 排序保存成功');
  } catch (error) {
    console.error('[SidebarView] ❌ 排序保存失败:', error);
    // 失败时重新加载
    loadKnowledgeBases();
  }
};

// 处理知识库常用状态更新
const handleUpdateFrequent = async (knowledgeBaseId: string, frequent: number) => {
  console.log('[SidebarView] ⭐ 更新知识库常用状态:', knowledgeBaseId, frequent);

  // 乐观更新 UI
  if (frequent !== 1) {
    // 从列表移除
    sidebarKnowledgeBases.value = sidebarKnowledgeBases.value.filter(kb => kb.id !== knowledgeBaseId);
  }

  try {
    await updateKnowledgeBaseFrequentAPI(knowledgeBaseId, frequent);
    console.log('[SidebarView] ✅ 常用状态更新成功');
  } catch (error) {
    console.error('[SidebarView] ❌ 常用状态更新失败:', error);
    // 失败时重新加载
    loadKnowledgeBases();
  }
};

// 右键菜单状态
const contextMenuBook = ref<KnowledgeBase | null>(null);
const contextMenuPosition = ref({ top: '0px', left: '0px' });

// 知识库设置弹窗状态
const showBookSettingsModal = ref(false);
const settingsModalBook = ref<KnowledgeBase | null>(null);
const settingsModalTab = ref('settings');

// 打开知识库右键菜单
const openBookContextMenu = (knowledgeBase: KnowledgeBase, event: MouseEvent) => {
  contextMenuBook.value = knowledgeBase;
  const rect = (event.target as HTMLElement).getBoundingClientRect();
  contextMenuPosition.value = {
    top: `${rect.bottom + 5}px`,
    left: `${rect.left - 140}px`
  };
};

// 关闭右键菜单
const closeContextMenu = () => {
  contextMenuBook.value = null;
};

// 处理右键菜单操作
const handleContextAction = (action: string) => {
  const knowledgeBase = contextMenuBook.value;
  closeContextMenu();

  if (!knowledgeBase) return;

  switch (action) {
    case 'removeFromFavorites':
      console.log('移出常用:', knowledgeBase.name);
      break;
    case 'setOffline':
      console.log('设为离线可用:', knowledgeBase.name);
      break;
    case 'permissions':
      settingsModalBook.value = knowledgeBase;
      settingsModalTab.value = 'permissions';
      showBookSettingsModal.value = true;
      break;
    case 'settings':
      settingsModalBook.value = knowledgeBase;
      settingsModalTab.value = 'settings';
      showBookSettingsModal.value = true;
      break;
    case 'delete':
      confirmDeleteBook(knowledgeBase);
      break;
  }
};

// 知识库设置保存回调
const handleBookSettingsSaved = () => {
  console.log('✅ 知识库设置已保存');
  showBookSettingsModal.value = false;
  loadKnowledgeBases(); // 重新加载知识库列表
};

// 点击空白处关闭菜单
const handleClickOutside = (event: MouseEvent) => {
  if (contextMenuBook.value && !(event.target as HTMLElement).closest('.context-menu')) {
    closeContextMenu();
  }
};

// 添加点击监听
onMounted(() => {
  document.addEventListener('click', handleClickOutside);
});

import { onUnmounted } from 'vue';
onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
});



// 导航到备忘日历页面
const navigateToCalendar = () => {
  router.push('/cultivation/flash');
  if (props.isMobileMode) {
    closeMobileMenu();
  }
};

// 切换主题
const toggleTheme = () => {
  globalToggleTheme();
};

// 设置主题模式
const handleSetThemeMode = (mode: 'light' | 'dark' | 'system') => {
  setThemeMode(mode);
};

// 切换语言
const toggleLanguage = () => {
  const newLocale = locale.value === 'zh-CN' ? 'en-US' : 'zh-CN';
  locale.value = newLocale;
  localStorage.setItem('locale', newLocale);
  console.log('语言已切换到:', newLocale);
};

// 用户弹窗菜单状态
const showUserMenu = ref(false);

// 全局设置弹窗状态
const showGlobalSettings = ref(false);

// 切换用户菜单
const toggleUserMenu = () => {
  showUserMenu.value = !showUserMenu.value;
};

// 关闭用户菜单
const closeUserMenu = () => {
  showUserMenu.value = false;
};

// 打开全局设置弹窗
const openGlobalSettings = () => {
  showGlobalSettings.value = true;
  closeUserMenu(); // 关闭用户菜单
};

// 关闭全局设置弹窗
const closeGlobalSettings = () => {
  showGlobalSettings.value = false;
};

// 使用全局事件监听 Composable（简洁、不入侵原有代码）
useGlobalEvents({
  // 刷新书架
  onBookshelfRefresh: () => {
    loadKnowledgeBases()
  },

  // 导航到知识库
  onBookshelfNavigateBook: (knowledgeBaseId) => {
    console.log('🔍 查找知识库, knowledgeBaseId:', knowledgeBaseId, 'type:', typeof knowledgeBaseId)
    console.log('📚 当前知识库列表:', sidebarKnowledgeBases.value.map(kb => ({ id: kb.id, name: kb.name, idType: typeof kb.id })))
    const knowledgeBase = sidebarKnowledgeBases.value.find(kb => kb.id === knowledgeBaseId)
    console.log('✅ 找到的知识库:', knowledgeBase)
    if (knowledgeBase) {
      console.log('🚀 调用 handleSelectBook')
      handleSelectBook(knowledgeBase)
    } else {
      console.warn('❌ 未找到对应的知识库')
    }
  },

  // 主题切换
  onThemeChange: (isDark) => {
    if (isDarkTheme) {
      isDarkTheme.value = isDark
    }
  },

  // 语言切换
  onLocaleChange: (newLocale) => {
    locale.value = newLocale
  }
})
</script>

<template>
  <div class="sidebar" :class="{ 'collapsed': isSidebarCollapsed, 'mobile-mode': isMobileMode }">
    <div class="sidebar-header">
      <div class="header-left">
        <!-- 显示用户头像和昵称 -->
        <div class="avatar" @click="toggleUserMenu">
          <img v-if="userStore.userInfo?.user?.avatar" :src="userStore.userInfo.user.avatar" alt="头像" class="avatar-img" />
          <template v-else>{{ userStore.userInfo?.user?.nickName?.[0] || '修' }}</template>
        </div>

        <!-- 显示用户昵称或默认文本 -->
        <h3 class="sidebar-title">{{ userStore.userInfo?.user?.nickName || '修炼者' }}</h3>
      </div>

      <div class="header-right">
        <!-- 侧边栏收起/展开按钮 -->
        <div class="sidebar-toggle-btn" @click="handleToggleSidebar" :title="isSidebarCollapsed ? '展开侧边栏' : '收起侧边栏'">
          <component :is="isSidebarCollapsed ? ChevronsRight : ChevronsLeft" class="header-icon" />
        </div>
      </div>
    </div>

    <!-- 热力图区域 - 放在头像下方 -->
    <div class="heatmap-section" v-if="!isSidebarCollapsed">
      <!-- 收起状态：展开按钮 + 今日统计 -->
      <div v-if="isHeatmapCollapsed" class="heatmap-collapsed-bar" key="heatmap-collapsed">
        <div class="heatmap-expand-btn" @click="toggleHeatmapCollapse" title="展开热力图">
          <ChevronDown class="expand-icon" />
        </div>
        <div class="today-stats">
          <span class="stat-item" title="今日闪念">
            <Lightbulb class="stat-icon" />
            <span class="stat-value">{{ todayFlashCount }}</span>
          </span>
          <span class="stat-divider">|</span>
          <span class="stat-item" title="知识库数量">
            <BookOpen class="stat-icon" />
            <span class="stat-value">{{ knowledgeBaseCount }}</span>
          </span>
        </div>
      </div>
      
      <!-- 展开状态：显示热力图 -->
      <HeatmapCalendar 
        v-if="!isHeatmapCollapsed"
        key="heatmap-expanded"
        :daily-stats="dailyStats" 
        @toggle-collapse="toggleHeatmapCollapse"
      />
    </div>

    <!-- 分割线 (仅收起时显示) -->
    <div class="sidebar-divider" v-show="isSidebarCollapsed"></div>





    <!-- 主菜单 -->
    <div class="sidebar-menu" :key="`menu-${locale}`">
      <div
        v-for="module in visibleMenuModules"
        :key="module.id"
        class="menu-item"
        :class="{ active: currentPath === module.route || currentPath.includes(module.route) }"
        @click="navigateTo(module.route, module.id === 'multiverse')"
      >
        <component :is="iconMap[module.icon]" class="item-icon" />
        <span class="menu-text">{{ module.name }}</span>
      </div>
    </div>



    <!-- 知识空间标识 -->
    <div class="knowledge-section">
      <div v-if="isSidebarCollapsed" class="sidebar-divider"></div>
      <div class="section-label">
        <span class="label-text">知识空间</span>
      </div>
    </div>

    <!-- 知识空间菜单项 -->
    <div class="sidebar-menu">
      <div
          v-ai="{ id: 'btn_calendar', description: '打开闪念页面' }"
          class="menu-item"
          :class="{ active: currentPath.includes('/cultivation/flash') }"
          @click="navigateToCalendar"
      >
        <Lightbulb class="item-icon" />
        <span class="menu-text">闪念</span>
      </div>

    </div>

    <!-- 书架区域 - 使用独立组件 -->
    <SidebarBookshelf
      v-if="showBookshelf"
      :key="`bookshelf-${locale}`"
      :knowledgeBases="sidebarKnowledgeBases"
      :selectedKnowledgeBaseId="selectedKnowledgeBaseId"
      :isCollapsed="isSidebarCollapsed"
      @selectKnowledgeBase="handleSelectKnowledgeBase"
      @createKnowledgeBase="openCreateKnowledgeBaseModal"
      @deleteKnowledgeBase="confirmDeleteKnowledgeBase"
      @reorderKnowledgeBases="handleReorderKnowledgeBases"
      @updateFrequent="handleUpdateFrequent"
      @refreshKnowledgeBases="loadKnowledgeBases"
    />
    
    <!-- 底部功能菜单 - 已移至右侧工具栏 -->
    <!-- <div class="sidebar-footer-menu">
      <div class="menu-item" @click="handleOpenInNewWindow" title="新窗">
        <div class="menu-item-content">
          <ExternalLink class="item-icon" />
          <span class="menu-text">新窗</span>
        </div>
      </div>
      <div class="menu-item" @click="openGlobalSettings" :title="$t('nav.settings')">
        <div class="menu-item-content">
          <Settings class="item-icon" />
          <span class="menu-text">{{ $t('nav.settings') }}</span>
        </div>
      </div>
    </div> -->

  </div>

  <!-- 用户弹窗菜单 -->
  <div v-if="showUserMenu" class="user-menu-overlay" @click="closeUserMenu">
    <div class="user-menu-popup" @click.stop :key="`user-menu-${locale}`">
      <!-- 用户信息头部 -->
      <div class="user-menu-header">
        <div class="user-info">
          <div class="user-name">{{ userStore.userInfo?.user?.nickName || '修炼者' }}</div>
          <div class="user-email">{{ userStore.userInfo?.user?.email || 'user@example.com' }}</div>
        </div>
      </div>

      <!-- 偏好设置 -->
      <div class="user-menu-section">
        <div class="preference-item">
          <span>{{ $t('common.theme') }}</span>
          <div class="theme-toggle-group">
            <button
              class="theme-toggle-btn"
              :class="{ active: themeMode === 'light' }"
              @click="handleSetThemeMode('light')"
              title="浅色主题"
            >
              <Sun class="theme-icon" />
            </button>
            <button
              class="theme-toggle-btn"
              :class="{ active: themeMode === 'dark' }"
              @click="handleSetThemeMode('dark')"
              title="深色主题"
            >
              <Moon class="theme-icon" />
            </button>
            <button
              class="theme-toggle-btn"
              :class="{ active: themeMode === 'system' }"
              @click="handleSetThemeMode('system')"
              title="跟随系统"
            >
              <Monitor class="theme-icon" />
            </button>
          </div>
        </div>

        <div class="preference-item">
          <span>{{ $t('common.language') }}</span>
          <button class="language-toggle-btn" @click="toggleLanguage">
            {{ locale === 'zh-CN' ? '中文' : 'English' }}
          </button>
        </div>
      </div>



      <!-- 退出登录已移至全局设置 -->
      <!-- <div class="user-menu-footer">
        <div class="user-menu-item logout-item" @click="handleLogout(); closeUserMenu();">
          <LogOut class="user-menu-icon" />
          <span>{{ $t('common.logout') }}</span>
        </div>
      </div> -->
    </div>
  </div>

  <!-- 创建新书弹窗 -->
  <CreateKnowledgeBaseModal
    :visible="showCreateKnowledgeBaseModal"
    @close="closeCreateBookModal"
    @create="handleCreateKnowledgeBase"
  />

  <!-- 删除知识库确认对话框 -->
  <div v-if="showDeleteKnowledgeBaseModal" class="modal-overlay" @click="showDeleteKnowledgeBaseModal = false">
    <div class="modal-content delete-modal" @click.stop :key="`delete-modal-${locale}`">
      <div class="modal-header">
        <h3 class="modal-title">{{ $t('cultivation.deleteBook') }}</h3>
        <button class="close-btn" @click="showDeleteKnowledgeBaseModal = false">
          <X class="close-icon" />
        </button>
      </div>
      <div class="modal-body">
        <p class="confirm-text">{{ $t('cultivation.confirmDeleteBook', { name: knowledgeBaseToDelete?.name }) }}</p>
        <p class="warning-text">{{ $t('cultivation.deleteBookWarning') }}</p>
      </div>
      <div class="modal-footer">
        <button class="btn btn-cancel" @click="showDeleteKnowledgeBaseModal = false">{{ $t('common.cancel') }}</button>
        <button class="btn btn-delete" @click="deleteKnowledgeBase">{{ $t('common.delete') }}</button>
      </div>
    </div>
  </div>

  <!-- 全局设置弹窗 -->
  <GlobalSettingsModal
    :visible="showGlobalSettings"
    @close="closeGlobalSettings"
  />

  <!-- 书架浮动面板（侧边栏收起时使用） -->
  <div v-if="showBookshelfPopup && isSidebarCollapsed" class="bookshelf-popup-overlay" @click="closeBookshelfPopup">
    <div class="bookshelf-popup" @click.stop>
      <div class="bookshelf-popup-header">
        <h3 class="bookshelf-popup-title">{{ $t('cultivation.noteBook') }}</h3>
        <button class="add-book-btn" :title="$t('cultivation.addNewBook')" @click="openCreateBookModal">
          <Plus class="add-icon" />
        </button>
      </div>
      <div class="bookshelf-popup-list">
        <div
            v-for="knowledgeBase in sidebarKnowledgeBases"
            :key="knowledgeBase.id"
            class="popup-book-item"
            :class="{ active: selectedKnowledgeBaseId === knowledgeBase.id }"
            @click="handleSelectBook(knowledgeBase); closeBookshelfPopup();"
        >
          <div class="book-icon">
            <BookOpen class="book-icon-svg" />
          </div>
          <div class="book-info">
            <span class="book-title">{{ knowledgeBase.name }}</span>
          </div>
          <button class="book-action-btn" @click.stop="openBookContextMenu(knowledgeBase, $event)" title="更多操作">
            <MoreHorizontal class="action-icon" />
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- 知识库设置弹窗 -->
  <BookSettingsModal
    :visible="showBookSettingsModal"
    :knowledge-base="settingsModalBook"
    :initialTab="settingsModalTab"
    @close="showBookSettingsModal = false"
    @saved="handleBookSettingsSaved"
  />
</template>

<style scoped lang="less">
/* CSS变量定义 - 优化白色背景显示 */
:root {
  --bg-light: #F7F7F8;
  --bg-secondary: #F7F7F8;
  --border-color: #e5e7eb;
  --text-color: #1f2937;
  --text-secondary: #6b7280;
  --text-light: #9ca3af;
  --text-primary: #1f2937;
  --hover-bg: #f3f4f6;
  --bg-hover: #f3f4f6;
  --primary: #f08080;
  --primary-light: rgba(240, 128, 128, 0.1);
  --danger: #ef4444;
  --danger-light: rgba(239, 68, 68, 0.1);
}

/* 暗色主题变量 */
.dark-theme,
.dark {
  --bg-light: #1a1a1a;
  --bg-secondary: #2a2a2a;
  --border-color: #333;
  --text-color: #e0e0e0;
  --text-secondary: #adb5bd;
  --text-light: #888;
  --text-primary: #f9fafb;
  --hover-bg: rgba(255, 255, 255, 0.05);
  --bg-hover: rgba(255, 255, 255, 0.05);
  --primary: #f08080;
  --primary-light: rgba(240, 128, 128, 0.2);
  --danger: #ef4444;
  --danger-light: rgba(239, 68, 68, 0.1);
}

.sidebar {
  width: 100%; /* 侧边栏宽度由父容器控制，这里填满即可 */
  height: 100%;
  background-color: var(--color-bg-primary);
  display: flex;
  flex-direction: column;
  color: var(--text-color);
  position: relative;
  overflow: visible; /* Allow button to stick out */
  z-index: 1; /* 确保侧边栏在正确的层级 */
  transition: width 0.3s ease;
}

/* 自定义右边界线，留下上下空白 */
.sidebar::after {
  content: '';
  position: absolute;
  top: 16px;
  bottom: 16px;
  right: 0;
  width: 1px;
  background-color: var(--border-color);
  pointer-events: none;
}

.sidebar-footer {
  margin-top: auto;
  padding: 8px;
  border-top: 1px solid var(--border-color);
}

.sidebar-toggle-item {
  justify-content: center;
  color: var(--text-secondary);
  padding: 8px; /* Make it square-ish or just centered */
  margin: 0 8px; /* Add margin to center it nicely if needed */
}

.sidebar-toggle-item:hover {
  color: var(--primary);
  background-color: var(--hover-bg);
}

.item-icon-large {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
}

/* 侧边栏收起状态 */
.sidebar.collapsed {
  width: 60px;
}

.sidebar.collapsed .sidebar-title {
  display: none;
}

.sidebar.collapsed .menu-text {
  display: none;
}

.sidebar.collapsed .add-book-btn {
  display: none;
}

.sidebar.collapsed .menu-item {
  justify-content: center;
  padding: 8px;
  margin: 1px 6px;
  gap: 0;
}

.sidebar.collapsed .item-icon {
  margin: 0;
  flex-shrink: 0;
}

.sidebar.collapsed .avatar {
  margin: 0 auto;
}

.sidebar.collapsed .calendar-section {
  border-top: none;
  padding-top: 0;
  margin-top: 8px;
}

.sidebar.collapsed .section-label {
  display: none;
}

.sidebar.collapsed .bookshelf-section {
  border-top: none;
  padding-top: 0;
  margin-top: 8px;
}

.sidebar.collapsed .sidebar-book-list {
  display: none;
}

.sidebar.collapsed .header-left {
  justify-content: center;
  width: 100%;
  padding: 0;
  overflow: visible; /* Ensure avatar is not clipped */
}

.sidebar.collapsed .sidebar-header {
  justify-content: center;
  padding: 20px 10px; /* Adjust padding for collapsed state */
  gap: 0;
}





.sidebar-header {
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
  position: relative;
  min-height: 80px;
  justify-content: space-between; /* 确保内容两端对齐 */
}

.header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  /* overflow: hidden; Removed to fix avatar hover clipping */
  min-width: 0; /* Ensure text truncation works */
  flex: 1;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 2px; /* Minimal gap */
}

.avatar {
  width: 40px;
  height: 40px;
  background-color: var(--color-primary);
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: bold;
  flex-shrink: 0;
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.2s ease;

  &:hover {
    transform: scale(1.05);
  }
}

/* 分割线样式 - 仅在收起时显示，且居中短横线 */
.sidebar-divider {
  height: 1px;
  background-color: var(--border-color);
  width: 20px;
  margin: 0 auto 10px auto;
  flex-shrink: 0;
}

/* 热力图区域样式 */
.heatmap-section {
  padding: 0 16px 16px 16px;
  flex-shrink: 0;
}

/* 热力图收起时的横向布局 */
.heatmap-collapsed-bar {
  display: flex;
  align-items: center;
  gap: 12px;
}

/* 展开按钮 - 样式与 HeatmapCalendar 的收起按钮保持一致 */
.heatmap-expand-btn {
  width: 20px; /* 固定大小，近似热力图格子 */
  height: 20px;
  border-radius: 4px; /* 这里改为4px，Heatmap里是3px，微调一致更好，但4px也不错 */
  background: #EBEDF0;
  border: none;
  outline: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.2s ease, background-color 0.2s ease;
  flex-shrink: 0;
}

.heatmap-expand-btn:hover {
  background: #d1d5db;
  outline: 2px solid rgba(0, 0, 0, 0.3);
  outline-offset: 0;
  transform: scale(1.1);
  z-index: 10;
}

.heatmap-expand-btn:active {
  transform: scale(0.95);
  outline: none;
}

.heatmap-expand-btn .expand-icon {
  width: 12px;
  height: 12px;
  color: #6b7280;
}

.heatmap-expand-btn:hover .expand-icon {
  color: #374151;
}

/* 今日统计样式 */
.today-stats {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--color-text-secondary, #6b7280);
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.stat-icon {
  width: 14px;
  height: 14px;
  color: var(--color-text-tertiary, #9ca3af);
}

.stat-value {
  font-weight: 600;
  color: var(--color-text-primary, #374151);
}

.stat-divider {
  color: var(--color-border, #e5e7eb);
}

.sidebar-toggle-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  color: var(--text-secondary);
  transition: background-color 0.2s;
}

.sidebar-toggle-btn:hover {
  background-color: var(--hover-bg, rgba(0, 0, 0, 0.05));
  color: var(--primary);
}

/* 侧边栏收起时的头部样式调整 */
.sidebar.collapsed .sidebar-header {
  flex-direction: column; /* 垂直排列 */
  justify-content: center;
  padding: 20px 10px 10px 10px; /* Reduced bottom padding */
  gap: 16px; /* 头像和按钮之间的间距 */
  min-height: auto;
}

.sidebar.collapsed .header-right {
  width: 100%;
  justify-content: center;
}


.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.sidebar-title {
  margin: 0;
  font-size: 16px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 150px; /* 限制最大宽度 */
  opacity: 1;
  transition: opacity 0.4s ease 0.1s, width 0.4s ease 0.1s;
  flex: 1;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 通知相关样式 */
.notification-trigger,
.collapse-trigger,
.expand-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  transition: background-color 0.2s;
  position: relative;
}

.notification-trigger:hover,
.collapse-trigger:hover,
.expand-trigger:hover {
  background-color: var(--hover-bg, rgba(0, 0, 0, 0.05));
}

.header-icon {
  width: 18px;
  height: 18px;
  color: var(--color-text-secondary);
}

.notification-section {
  padding: 12px 15px;
  border-bottom: 1px solid var(--border-color);
  animation: fadeIn 0.3s ease;
  background-color: var(--bg-secondary);
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.notification-content {
  margin-top: 5px;
}

.notification-row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.notification-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: transform 0.2s;
}

.notification-item:hover {
  transform: translateY(-2px);
}

.icon-bg {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.like {
  background-color: rgba(249, 115, 115, 0.1);
  color: #f97373;
}

.follow {
  background-color: rgba(96, 165, 250, 0.1);
  color: #60a5fa;
}

.comment {
  background-color: rgba(139, 92, 246, 0.1);
  color: #8b5cf6;
}

.collab {
  background-color: rgba(52, 211, 153, 0.1);
  color: #34d399;
}

.notification-icon-small {
  width: 18px;
  height: 18px;
}

.notification-text {
  font-size: 12px;
  color: var(--color-text-primary);
  white-space: nowrap;
}

/* 新增的知识库操作样式 */
.add-book-btn {
  background: none;
  border: none;
  color: var(--color-text-secondary);
  cursor: pointer;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.2s;
}

.add-book-btn:hover {
  background-color: var(--hover-bg, rgba(0, 0, 0, 0.03));
  color: var(--color-primary);
}

.add-icon {
  width: 16px;
  height: 16px;
}

/* 用户弹窗菜单样式 */
.user-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: transparent;
  z-index: 2000;
}

.user-menu-popup {
  position: absolute;
  top: 70px;
  left: 15px;
  width: 250px;
  background-color: var(--bg-light);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  overflow: hidden;
  animation: slideIn 0.2s ease-out;
  backdrop-filter: blur(10px);
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.user-menu-header {
  padding: 16px;
  border-bottom: 1px solid var(--border-color);
}

.user-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.user-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-color);
}

.user-email {
  font-size: 14px;
  color: var(--text-secondary);
}

.user-menu-section {
  padding: 16px;
  border-top: 1px solid var(--border-color);
}

.user-menu-settings {
  border-top: 1px solid var(--border-color);
  padding: 8px 0;
}

.settings-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  cursor: pointer;
  transition: background-color 0.2s;
  color: var(--text-color);
}

.settings-item:hover {
  background-color: var(--hover-bg);
}

.user-menu-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  cursor: pointer;
  transition: background-color 0.2s;
  color: var(--text-color);
}

.user-menu-item:hover {
  background-color: var(--hover-bg);
}

.user-menu-icon {
  width: 18px;
  height: 18px;
  color: var(--text-secondary);
}

.preference-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.preference-item:last-child {
  margin-bottom: 0;
}

.preference-item span {
  font-size: 14px;
  color: var(--text-color);
}

.theme-toggle-group {
  display: flex;
  background-color: var(--bg-secondary);
  border-radius: 8px;
  padding: 2px;
  gap: 2px;
}

.theme-toggle-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 28px;
  border: none;
  background: transparent;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
}

.theme-toggle-btn:hover:not(.active) {
  background-color: rgba(0, 0, 0, 0.05);
}

.dark-theme .theme-toggle-btn:hover:not(.active) {
  background-color: rgba(255, 255, 255, 0.05);
}

.theme-toggle-btn.active::after {
  content: '';
  position: absolute;
  bottom: 2px;
  left: 50%;
  transform: translateX(-50%);
  width: 20px;
  height: 2px;
  background-color: var(--color-primary);
  border-radius: 1px;
}

.theme-icon {
  width: 16px;
  height: 16px;
  color: #6b7280;
  transition: all 0.2s;
}

.dark-theme .theme-icon {
  color: #ffffff;
}

.theme-toggle-btn.active .theme-icon {
  color: var(--color-primary);
}

.language-toggle-btn {
  background-color: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  padding: 4px 12px;
  font-size: 14px;
  color: var(--text-color);
  cursor: pointer;
  transition: all 0.2s;
  min-width: 70px;
}

.language-toggle-btn:hover {
  background-color: var(--bg-light);
  border-color: var(--primary);
}

.user-menu-footer {
  border-top: 1px solid var(--border-color);
  padding: 8px 0;
}

.logout-item {
  color: var(--danger);
}

.logout-item .user-menu-icon {
  color: var(--danger);
}

.logout-item:hover {
  background-color: var(--danger-light);
}

.sidebar-menu {
  padding: 4px 0;
  display: flex;
  flex-direction: column;
}

.menu-item {
  padding: 6px 12px;
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  border-radius: var(--radius-md);
  margin: 1px 8px;
  color: var(--color-text-secondary);
}

.menu-item:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.menu-item.active {
  background-color: var(--color-bg-active);
  color: var(--color-text-primary);
  font-weight: 500;
}

.menu-item.ai-active {
  background-color: rgba(147, 51, 234, 0.08); /* More subtle */
  color: #9333ea;
}

.item-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.menu-text {
  white-space: nowrap;
  font-size: 14px;
  font-weight: 400;
}

/* 闪念区域样式 */
.calendar-section {
  margin-top: 8px;
  padding-top: 0;
}

.section-label {
  padding: 4px 12px;
  /* margin-bottom: 2px; Removed to equalize spacing with top */
}

.label-text {
  font-size: 12px;
  color: var(--color-text-tertiary);
  font-weight: 400;
  opacity: 0.6;
}

.calendar-menu-item {
  /* 闪念菜单项样式 */
}

/* 书架区域样式 */
.bookshelf-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  margin-top: 0;
  padding-top: 0;
}

.bookshelf-menu-item {
  position: relative;
}

.bookshelf-menu-item .add-book-btn {
  margin-left: auto;
  opacity: 0;
  transition: opacity 0.2s;
}

.bookshelf-menu-item:hover .add-book-btn {
  opacity: 1;
}

/* 侧边栏中的知识库列表样式 - 重新设计 */
.sidebar-book-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 2px 0;
  margin-left: 20px;
}

.sidebar-book-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  border-radius: var(--radius-md);
  transition: all 0.2s ease;
  position: relative;
  background: transparent;
  margin: 1px 8px; /* Consistent margin with menu items */
}

.sidebar-book-item:hover {
  background-color: var(--color-bg-hover);
}

.sidebar-book-item.active {
  background-color: var(--color-bg-active);
}


/* 底部固定菜单样式 */
.sidebar-footer-menu {
  margin-top: auto; /* 确保它沉底 */
  padding: 8px 0;
  /* border-top: 1px solid var(--border-color); Removed as per user request */
  background-color: var(--bg-secondary); /* 可选：稍微改变背景色以区分 */
}

/* 侧边栏收起时的底部菜单样式调整 */
.sidebar.collapsed .sidebar-footer-menu {
  padding: 8px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.sidebar.collapsed .sidebar-footer-menu .menu-item {
  justify-content: center;
  padding: 8px;
  margin: 1px 6px;
  width: calc(100% - 12px);
}

.menu-item-content {
  display: flex;
  align-items: center;
  width: 100%;
  gap: 12px;
}

.sidebar.collapsed .menu-item-content {
  justify-content: center;
  width: auto;
  gap: 0;
}

.book-item-content {
  display: flex;
  align-items: center;
  flex: 1;
  cursor: pointer;
}

.book-action-btn {
  opacity: 0;
  background: transparent;
  border: none;
  color: var(--color-text-tertiary);
  cursor: pointer;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.2s;
}

.sidebar-book-item:hover .book-action-btn {
  opacity: 1;
}

.book-action-btn:hover {
  background: var(--hover-bg, rgba(0, 0, 0, 0.05));
  color: var(--color-error);
}

.action-icon {
  width: 14px;
  height: 14px;
}

.book-icon {
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 8px;
  color: var(--color-text-secondary);
  flex-shrink: 0;
}

.book-icon-svg {
  width: 16px;
  height: 16px;
}

.book-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: 1;
  min-width: 0;
}

.book-title {
  font-size: 14px;
  font-weight: 400;
  color: var(--color-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 新增知识库按钮样式改进 */
.add-book-btn {
  background: none;
  border: none;
  color: var(--color-text-tertiary);
  cursor: pointer;
  width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.2s;
  flex-shrink: 0;
}

.add-book-btn:hover {
  background-color: var(--hover-bg, rgba(0, 0, 0, 0.05));
  color: var(--color-text-primary);
}

.add-icon {
  width: 14px;
  height: 14px;
}

/* 删除确认对话框样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background-color: var(--color-bg-primary);
  border-radius: 8px;
  width: 90%;
  max-width: 400px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid var(--color-border);
}

.modal-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.close-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--color-text-secondary);
}

.close-icon {
  width: 18px;
  height: 18px;
}

.modal-body {
  padding: 16px;
}

.modal-footer {
  padding: 16px;
  border-top: 1px solid var(--color-border);
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.btn {
  padding: 8px 16px;
  border-radius: 4px;
  border: none;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-cancel {
  background-color: transparent;
  border: 1px solid var(--color-border);
}

.btn-delete {
  background-color: var(--color-error);
  color: white;
}

/* 书架浮动面板样式 */
.bookshelf-popup-overlay {
  position: fixed;
  top: 0;
  left: 60px;
  right: 0;
  bottom: 0;
  background-color: transparent;
  z-index: 1500;
  pointer-events: all;
}

.bookshelf-popup {
  position: absolute;
  top: 0;
  left: 0;
  width: 220px;
  height: 100%;
  background-color: var(--color-bg-primary);
  border-right: 1px solid var(--color-border);
  box-shadow: 4px 0 12px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  animation: slideInFromLeft 0.2s ease-out;
}

@keyframes slideInFromLeft {
  from {
    transform: translateX(-100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

.bookshelf-popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid var(--color-border);
}

.bookshelf-popup-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.bookshelf-popup-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.popup-book-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-radius: 6px;
  transition: all 0.2s;
  cursor: pointer;
  margin-bottom: 4px;
}

.popup-book-item:hover {
  background-color: var(--hover-bg, rgba(0, 0, 0, 0.05));
}

.popup-book-item.active {
  background-color: var(--color-bg-active);
}

.popup-book-item .book-icon {
  margin-right: 12px;
}

.popup-book-item .book-info {
  flex: 1;
  min-width: 0;
}

.popup-book-item .book-action-btn {
  opacity: 0;
}

.popup-book-item:hover .book-action-btn {
  opacity: 1;
}

/* ==================== 移动端模式样式 ==================== */
.sidebar.mobile-mode {
  width: 100% !important;
  height: auto;
  max-height: 70vh;
  overflow-y: auto;
  overflow-x: hidden;
}

.sidebar.mobile-mode::after {
  display: none;
}

.sidebar.mobile-mode .sidebar-header {
  padding: 16px;
  min-height: auto;
}

.sidebar.mobile-mode .header-right {
  display: none; /* 移动端不需要收起按钮 */
}

.sidebar.mobile-mode .sidebar-menu {
  padding: 4px 0;
}

.sidebar.mobile-mode .menu-item {
  padding: 10px 12px;
  margin: 1px 8px;
  font-size: 15px;
}

.sidebar.mobile-mode .menu-text {
  display: inline; /* 确保显示文字 */
}

.sidebar.mobile-mode .item-icon {
  width: 20px;
  height: 20px;
}

/* 移动端书架样式调整 */
.sidebar.mobile-mode .bookshelf-section {
  margin-top: 0;
  padding-top: 8px;
  border-top: 1px solid var(--color-border);
}

/* 确保移动端不应用收起状态 */
.sidebar.mobile-mode.collapsed {
  width: 100% !important;
}

.sidebar.mobile-mode.collapsed .sidebar-title,
.sidebar.mobile-mode.collapsed .menu-text,
.sidebar.mobile-mode.collapsed .add-book-btn,
.sidebar.mobile-mode.collapsed .sidebar-book-list {
  display: block;
}

.sidebar.mobile-mode.collapsed .menu-item {
  justify-content: flex-start;
  padding: 10px 12px;
  margin: 1px 8px;
  gap: 12px;
}

.sidebar.mobile-mode.collapsed .header-left {
  justify-content: flex-start;
  width: auto;
}

.sidebar.mobile-mode.collapsed .sidebar-header {
  flex-direction: row;
  justify-content: space-between;
}

/* 知识空间标识样式 */
.section-label {
  padding: 6px 20px 8px;
  font-size: 12px;
  color: var(--text-light);
  font-weight: 500;
  letter-spacing: 0.5px;
}

.sidebar.collapsed .section-label {
  display: none;
}
</style>
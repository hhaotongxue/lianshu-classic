<script setup lang="ts">
import { ref, computed, onMounted, watch, inject, nextTick, type Ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import {
  Share2,
  FileText,
  Video,
  Image,
  Search,
  CheckCircle,
  Clock,
  Trash2,
  ExternalLink,
  Settings,
  Plus,
  Check,
  X,
  Link,
  Unlink,
} from 'lucide-vue-next';
import {
  getSelfMediaAssets,
  getSelfMediaAssetStats,
  deleteSelfMediaAsset,
  updateSelfMediaAsset,
  insertSelfMediaAsset,
  updateSelfMediaAssetSort,
  parsePlatformsJson,
  getSelfMediaAssetById,
  type SelfMediaAsset,
  type PlatformPublishStatus,
} from '@/core/data/db/self-media-asset-repository';
import { getDocumentByIdAPI } from '@/api/trajectory/document/documentApi';
import { queryDocumentById, type DbDocument } from '@/core/data/db/document-repository';
import {
  getSelfMediaPlatformByValue,
  getSelfMediaContentTypeByValue,
  getSelfMediaStatusByValue,
  getSelfMediaHotspotTypeByValue,
  getAllSelfMediaPlatforms,
  getAllSelfMediaContentTypes,
  getAllSelfMediaStatuses,
  getAllSelfMediaHotspotTypes,
} from '@/core/enums';
import { LianshuEditor } from 'lianshu-editor';
import 'lianshu-editor/style.css';
import { uploadDocumentFile } from '@/api/admin/oss/ossAPI.ts';
import { errorMessage } from '@/core/utils/messageUtils';
import MediaStatsCard from './components/MediaStatsCard.vue';
import CustomSelect from '@/views/ai/components/CustomSelect.vue';
import { openUrl } from '@/core/utils/openUrl';
import { successMessage } from '@/core/utils/messageUtils';
import { confirmDanger } from '@/core/utils/confirmUtils';
import { VueDraggable } from 'vue-draggable-plus';
import { generateUUIDv7 } from '@/core/utils/uuid';
import LinkDocumentModal from './components/LinkDocumentModal.vue';

const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));

// LianshuEditor
const editorRef = ref<InstanceType<typeof LianshuEditor> | null>(null);

const customImageUploader = (file: File) => {
  return uploadDocumentFile(file).then(response => {
    if (response.code === 200 || response.code === 0) {
      return { errorCode: 0, data: { src: response.data, alt: file.name } };
    } else { throw new Error(response.msg || '上传失败'); }
  });
};
const imageConfig = computed(() => ({
  uploader: customImageUploader,
  maxSize: 30,
  acceptTypes: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
  onError: errorMessage,
}));

const router = useRouter();
const route = useRoute();

// 数据状态
const assets = ref<SelfMediaAsset[]>([]);
const stats = ref({
  total: 0,
  pending: 0,
  publishing: 0,
  published: 0,
});
const loading = ref(false);

// 筛选状态
const filterStatus = ref<string>('PENDING'); // 整体发布进度：'' | 'PENDING' | 'PUBLISHING' | 'PUBLISHED'
const searchKeyword = ref('');
const groupBy = ref<'content_type' | 'hotspot_type'>('content_type'); // 分组方式

// 统计卡片引用
const statsCardRef = ref<InstanceType<typeof MediaStatsCard> | null>(null);

// 编辑/新建弹窗状态
const editModalVisible = ref(false);
const isCreating = ref(false);
const editingAsset = ref<SelfMediaAsset | null>(null);
const editPlatformStatuses = ref<PlatformPublishStatus[]>([]);
const editTitle = ref('');
const editContentType = ref<string>('');
const editStatus = ref<string>('PENDING');
const editHotspotType = ref<string>('EVERGREEN');
const editSourceId = ref<string>('');
const editLinkedDocTitle = ref<string>('');

// 标题同步：右侧输入框 <-> LianshuEditor标题
const handleEditorTitleUpdate = (newTitle: string) => {
  editTitle.value = newTitle;
};

// 自动保存
let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
const saveStatus = ref<string>('');

const debouncedAutoSave = () => {
  if (isCreating.value || !editingAsset.value) return;
  if (autoSaveTimer) clearTimeout(autoSaveTimer);
  saveStatus.value = '保存中...';
  autoSaveTimer = setTimeout(() => performAutoSave(), 3000);
};

const performAutoSave = async () => {
  if (isCreating.value || !editingAsset.value) return;
  try {
    const markdownContent = editorRef.value?.getMarkdown?.() || '';

    await updateSelfMediaAsset(editingAsset.value.id, {
      platforms: editPlatformStatuses.value,
      content_type: editContentType.value || undefined,
      status: editStatus.value,
      title_at_platform: editTitle.value.trim() || null,
      content_md: markdownContent,
      source_id: editSourceId.value || '',
      hotspot_type: editHotspotType.value,
    });
    saveStatus.value = '已保存';
    loadData();
  } catch (e) {
    saveStatus.value = '保存失败';
    console.error('自动保存失败:', e);
  }
};

// 内容变化触发自动保存
const handleContentChange = () => {
  debouncedAutoSave();
};

// 监听右侧字段变化触发自动保存
watch(editTitle, () => debouncedAutoSave());
watch(editContentType, () => debouncedAutoSave());
watch(editStatus, () => debouncedAutoSave());
watch(editHotspotType, () => debouncedAutoSave());
watch(editPlatformStatuses, () => debouncedAutoSave(), { deep: true });
watch(editSourceId, () => debouncedAutoSave());

// 关联文档弹窗
const linkDocModalVisible = ref(false);

// 计算属性：筛选后的资源列表
const filteredAssets = computed(() => {
  let result = assets.value;
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase();
    result = result.filter(a => {
      if (a.title_at_platform?.toLowerCase().includes(keyword)) return true;
      const platforms = parsePlatformsJson(a.platforms_json);
      return platforms.some(p => getPlatformName(p.platform).toLowerCase().includes(keyword));
    });
  }
  return result;
});

// 按内容分类分组（响应式，支持组内拖拽 v-model）
type AssetGroup = { key: string; name: string; assets: SelfMediaAsset[] };
const groupedAssets = ref<AssetGroup[]>([]);

const rebuildGroups = () => {
  const result: AssetGroup[] = [];

  if (groupBy.value === 'content_type') {
    // 按内容分类分组
    const contentTypes = getAllSelfMediaContentTypes();
    for (const ct of contentTypes) {
      const items = filteredAssets.value.filter(a => a.content_type === ct.value);
      if (items.length > 0) result.push({ key: ct.value, name: ct.name, assets: items });
    }
    const uncategorized = filteredAssets.value.filter(
      a => !a.content_type || !contentTypes.find(ct => ct.value === a.content_type)
    );
    if (uncategorized.length > 0) result.push({ key: '__other__', name: '其他', assets: uncategorized });
  } else {
    // 按热度类型分组
    const hotspotTypes = getAllSelfMediaHotspotTypes();
    for (const ht of hotspotTypes) {
      const items = filteredAssets.value.filter(a => a.hotspot_type === ht.value);
      if (items.length > 0) result.push({ key: ht.value, name: ht.name, assets: items });
    }
    const uncategorized = filteredAssets.value.filter(
      a => !a.hotspot_type || !hotspotTypes.find(ht => ht.value === a.hotspot_type)
    );
    if (uncategorized.length > 0) result.push({ key: '__other__', name: '未分类', assets: uncategorized });
  }

  groupedAssets.value = result;
};

watch([filteredAssets, groupBy], () => rebuildGroups(), { immediate: true });

// 组内拖拽结束后保存排序
const handleGroupDragEnd = async () => {
  const allOrdered = groupedAssets.value.flatMap(g => g.assets);
  const sortItems = allOrdered.map((asset, index) => ({ id: asset.id, sort: index }));
  try {
    await updateSelfMediaAssetSort(sortItems);
    assets.value = allOrdered;
  } catch (error) {
    console.error('保存排序失败:', error);
  }
};

// 拖拽是否可用（有筛选条件时禁用）
const isDraggable = computed(() => !searchKeyword.value && !filterStatus.value);

// 加载数据
const loadData = async () => {
  loading.value = true;
  try {
    const [assetList, assetStats] = await Promise.all([
      getSelfMediaAssets({
        status: filterStatus.value || undefined,
      }),
      getSelfMediaAssetStats(),
    ]);
    assets.value = assetList;
    stats.value = assetStats;
  } catch (error) {
    console.error('加载自媒体数据失败:', error);
  } finally {
    loading.value = false;
  }
};

// 获取平台列表
const getPlatformStatuses = (asset: SelfMediaAsset): PlatformPublishStatus[] => {
  return parsePlatformsJson(asset.platforms_json);
};

const getPlatformName = (platformValue: string): string => {
  const platform = getSelfMediaPlatformByValue(platformValue);
  return platform?.name || platformValue;
};

// 计算发布进度
const getPublishProgress = (asset: SelfMediaAsset): { published: number; total: number } => {
  const platforms = parsePlatformsJson(asset.platforms_json);
  return {
    published: platforms.filter(p => p.published).length,
    total: platforms.length,
  };
};

// 获取状态名称
const getStatusName = (status: string): string => {
  const s = getSelfMediaStatusByValue(status);
  return s?.name || status;
};

// 获取内容类型图标
const getContentTypeIcon = (contentType: string) => {
  switch (contentType) {
    case 'LONG_VIDEO':
    case 'SHORT_VIDEO':
      return Video;
    case 'CAROUSEL':
      return Image;
    default:
      return FileText;
  }
};

// 删除资源
const handleDelete = async (id: string, e: Event) => {
  e.stopPropagation();
  const confirmed = await confirmDanger('确定要删除这条自媒体记录吗？', '确认删除');
  if (!confirmed) return;
  try {
    await deleteSelfMediaAsset(id);
    await loadData();
    successMessage('已删除');
  } catch (error) {
    console.error('删除失败:', error);
  }
};

// 格式化时间
const formatTime = (timeStr: string | null): string => {
  if (!timeStr) return '-';
  try {
    const date = new Date(timeStr);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch {
    return timeStr;
  }
};

// 获取热度类型显示名称
const getHotspotTypeName = (hotspotType: string | null): string => {
  if (!hotspotType) return '';
  const type = getSelfMediaHotspotTypeByValue(hotspotType);
  return type?.name || '';
};

// 跳转到文档详情
const handleViewDetail = async (asset: SelfMediaAsset, e: Event) => {
  e.stopPropagation();
  if (asset.source_id) {
    try {
      const response = await getDocumentByIdAPI(asset.source_id);
      if (response.code === 200 && response.data) {
        const knowledgeBaseId = response.data.knowledgeBaseId;
        if (knowledgeBaseId) {
          router.push(`/cultivation/knowledge-base/${knowledgeBaseId}?documentId=${asset.source_id}`);
        }
      }
    } catch (error) {
      console.error('获取文档信息失败:', error);
    }
  }
};

// 打开新建弹窗
const openCreateModal = (options?: { sourceId?: string; sourceTitle?: string }) => {
  isCreating.value = true;
  editingAsset.value = null;
  editPlatformStatuses.value = [];
  editTitle.value = options?.sourceTitle || '';
  editContentType.value = '';
  editStatus.value = 'PENDING';
  editHotspotType.value = 'EVERGREEN';
  editSourceId.value = options?.sourceId || '';
  editLinkedDocTitle.value = options?.sourceTitle || '';
  saveStatus.value = '';
  editModalVisible.value = true;

  // 等待编辑器挂载后清空内容
  nextTick(() => {
    if (editorRef.value) {
      editorRef.value.setMarkdown('');
    }
  });
};

// 打开编辑弹窗
const handleCardClick = async (asset: SelfMediaAsset) => {
  isCreating.value = false;
  editingAsset.value = asset;
  editPlatformStatuses.value = parsePlatformsJson(asset.platforms_json).map(p => ({ ...p }));
  editTitle.value = asset.title_at_platform || '';
  editContentType.value = asset.content_type || '';
  editStatus.value = asset.status || 'PENDING';
  editHotspotType.value = asset.hotspot_type || 'EVERGREEN';
  editSourceId.value = asset.source_id || '';
  editLinkedDocTitle.value = '';

  saveStatus.value = '';

  // 如果有关联文档，获取文档标题
  if (asset.source_id) {
    try {
      const doc = await queryDocumentById(asset.source_id);
      if (doc) editLinkedDocTitle.value = doc.title;
    } catch (e) { /* ignore */ }
  }

  // 先显示弹窗
  editModalVisible.value = true;

  // 等待编辑器挂载后加载内容
  await nextTick();
  if (editorRef.value && asset.content_md) {
    editorRef.value.setMarkdown(asset.content_md);
  }
};

// 切换平台发布状态
const togglePlatformPublished = (platformValue: string, e: Event) => {
  e.stopPropagation();
  const idx = editPlatformStatuses.value.findIndex(x => x.platform === platformValue);
  if (idx >= 0) {
    // 已存在，移除
    editPlatformStatuses.value.splice(idx, 1);
  } else {
    // 不存在，添加
    editPlatformStatuses.value.push({ platform: platformValue });
  }
};

// 检查平台是否已发布
const isPlatformPublished = (platformValue: string) => {
  return editPlatformStatuses.value.some(x => x.platform === platformValue);
};

// 打开关联文档弹窗
const openLinkDocModal = () => {
  linkDocModalVisible.value = true;
};

// 关联文档弹窗确认
const handleLinkDocConfirm = (data: { documentId: string; documentTitle: string; knowledgeBaseId: string }) => {
  editSourceId.value = data.documentId;
  editLinkedDocTitle.value = data.documentTitle;
  linkDocModalVisible.value = false;
};

// 关联文档弹窗 - 新建文档
const handleCreateDocumentInKB = async (data: { knowledgeBaseId: string; knowledgeBaseName: string }) => {
  // 关闭弹窗
  linkDocModalVisible.value = false;

  // 跳转到知识库页面并创建新文档
  router.push({
    path: '/cultivation/knowledge-base',
    query: {
      kbId: data.knowledgeBaseId,
      action: 'create'
    }
  });
};

// 取消关联文档
const unlinkDoc = () => {
  editSourceId.value = '';
  editLinkedDocTitle.value = '';
};

// 获取内容预览
const getContentPreview = (content: string | null, maxLength: number = 60): string => {
  if (!content) return '';
  const text = content.trim();
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

// 保存（新建或编辑）
const handleSaveEdit = async () => {
  // 清除自动保存定时器
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
  }
  try {
    const markdownContent = editorRef.value?.getMarkdown?.() || '';

    if (isCreating.value) {
      // 新建
      if (!editTitle.value.trim()) {
        errorMessage('请输入标题');
        return;
      }
      await insertSelfMediaAsset({
        id: generateUUIDv7(),
        platforms: editPlatformStatuses.value,
        content_type: editContentType.value || undefined,
        status: editStatus.value,
        title_at_platform: editTitle.value.trim(),
        content_md: markdownContent,
        source_id: editSourceId.value || undefined,
        hotspot_type: editHotspotType.value,
      });
      successMessage('创建成功');
    } else {
      // 编辑
      if (!editingAsset.value) return;
      await updateSelfMediaAsset(editingAsset.value.id, {
        platforms: editPlatformStatuses.value,
        content_type: editContentType.value || undefined,
        status: editStatus.value,
        title_at_platform: editTitle.value.trim() || null,
        content_md: markdownContent,
        source_id: editSourceId.value || '',
        hotspot_type: editHotspotType.value,
      });
      successMessage('保存成功');
    }
    editModalVisible.value = false;
    editingAsset.value = null;
    saveStatus.value = '';
    await loadData();
  } catch (error) {
    console.error('保存失败:', error);
    errorMessage('保存失败');
  }
};

// 关闭弹窗时清理
const handleCloseModal = async () => {
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
    // 有未保存的内容，立即保存
    if (!isCreating.value && editingAsset.value) {
      await performAutoSave();
    }
  }
  editModalVisible.value = false;
  editingAsset.value = null;
  saveStatus.value = '';
};

// 处理平台标签点击
const handlePlatformClick = (ps: PlatformPublishStatus, e: Event) => {
  e.stopPropagation();
  if (ps.publishUrl) {
    let url = ps.publishUrl.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }
    openUrl(url);
  }
};

// 新建成功

const checkRouteAction = async () => {
  if (route.query.action === 'create') {
    nextTick(() => {
      openCreateModal({
        sourceId: (route.query.sourceId as string) || undefined,
        sourceTitle: (route.query.sourceTitle as string) || undefined,
      });
      // 清除 query 参数避免刷新重复触发
      router.replace({ query: {} });
    });
  } else if (route.query.action === 'edit' && route.query.assetId) {
    const assetId = route.query.assetId as string;
    let assetToEdit = assets.value.find(a => a.id === assetId);
    if (!assetToEdit) {
      try {
        const dbAsset = await getSelfMediaAssetById(assetId);
        if (dbAsset) assetToEdit = dbAsset;
      } catch (e) {
        console.error('获取待编辑自媒体数据失败', e);
      }
    }
    
    if (assetToEdit) {
      nextTick(() => {
        handleCardClick(assetToEdit!);
        // 清除 query 参数避免刷新重复触发
        router.replace({ query: {} });
      });
    }
  }
};

onMounted(() => {
  loadData().then(() => {
    checkRouteAction();
  });
});

watch(() => route.query, () => {
  if (route.query.action && assets.value.length > 0) {
    checkRouteAction();
  }
});

// 监听筛选条件变化
watch([filterStatus], () => {
  loadData();
});
</script>

<template>
  <div class="self-media-page">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <Share2 class="header-icon" />
        <h1 class="page-title">自媒体</h1>
      </div>
    </div>

    <!-- 统计卡片 -->
    <MediaStatsCard ref="statsCardRef" />

    <!-- 内容统计 -->
    <div class="content-stats">
      <div class="stat-item" :class="{ active: filterStatus === 'PENDING' }" @click="filterStatus = 'PENDING'">
        <span class="stat-value pending">{{ stats.pending }}</span>
        <span class="stat-label">选题</span>
      </div>
      <div class="stat-item" :class="{ active: filterStatus === 'PUBLISHING' }" @click="filterStatus = 'PUBLISHING'">
        <span class="stat-value publishing">{{ stats.publishing }}</span>
        <span class="stat-label">待发布</span>
      </div>
      <div class="stat-item" :class="{ active: filterStatus === 'PUBLISHED' }" @click="filterStatus = 'PUBLISHED'">
        <span class="stat-value published">{{ stats.published }}</span>
        <span class="stat-label">已发布</span>
      </div>
      <div class="stat-item" :class="{ active: !filterStatus }" @click="filterStatus = ''">
        <span class="stat-value">{{ stats.total }}</span>
        <span class="stat-label">全部</span>
      </div>
      <button class="btn-new" @click="openCreateModal">
        <Plus :size="16" />
        <span>新建</span>
      </button>
    </div>

    <!-- 筛选栏 -->
    <div class="filter-section">
      <div class="filter-left">
        <div class="search-box">
          <Search class="search-icon" />
          <input
            v-model="searchKeyword"
            type="text"
            placeholder="搜索标题..."
            class="search-input"
          />
        </div>
      </div>
      <div class="filter-right">
        <div class="group-by-buttons" :class="groupBy">
          <div class="segmented-slider"></div>
          <button
            class="group-by-btn"
            :class="{ active: groupBy === 'content_type' }"
            @click="groupBy = 'content_type'"
          >
            按内容分类
          </button>
          <button
            class="group-by-btn"
            :class="{ active: groupBy === 'hotspot_type' }"
            @click="groupBy = 'hotspot_type'"
          >
            按热度分类
          </button>
        </div>
      </div>
    </div>

    <!-- 内容列表 - 按分类分组 -->
    <div class="content-section">
      <div v-if="loading" class="loading-state">
        <div class="loading-spinner"></div>
        <span>加载中...</span>
      </div>

      <div v-else-if="filteredAssets.length === 0" class="empty-state">
        <div class="empty-icon-wrapper">
          <Share2 class="empty-icon" />
        </div>
        <p class="empty-text">暂无自媒体内容</p>
        <p class="empty-hint">点击右上角「新建」按钮创建</p>
        <button class="btn-empty-create" @click="openCreateModal">
          <Plus :size="16" />
          新建自媒体
        </button>
      </div>

      <template v-else>
        <div v-for="group in groupedAssets" :key="group.key" class="category-section">
          <div class="category-header">
            <span class="category-name">{{ group.name }}</span>
            <span class="category-count">{{ group.assets.length }}</span>
          </div>
          <VueDraggable
            v-model="group.assets"
            class="asset-grid"
            :disabled="!isDraggable"
            :animation="200"
            ghost-class="drag-ghost"
            @end="handleGroupDragEnd"
          >
            <div
              v-for="asset in group.assets"
              :key="asset.id"
              class="asset-card"
              :class="asset.status.toLowerCase()"
              @click="handleCardClick(asset)"
            >
              <div class="card-body">
                <!-- 操作按钮（悬浮右上角） -->
                <div class="card-actions">
                  <button
                    v-if="asset.source_id"
                    class="card-action-btn"
                    @click="handleViewDetail(asset, $event)"
                    title="查看文档"
                  >
                    <ExternalLink :size="15" />
                  </button>
                  <button
                    class="card-action-btn delete"
                    @click="handleDelete(asset.id, $event)"
                    title="删除"
                  >
                    <Trash2 :size="15" />
                  </button>
                </div>

                <!-- 标题 -->
                <h3 class="card-title">
                  {{ asset.title_at_platform || '未设置标题' }}
                </h3>

                <!-- 平台标签（只显示已发布的） -->
                <div class="card-platforms" v-if="getPlatformStatuses(asset).length > 0">
                  <span
                    v-for="ps in getPlatformStatuses(asset)"
                    :key="ps.platform"
                    class="platform-pill published"
                    @click="handlePlatformClick(ps, $event)"
                  >
                    <CheckCircle class="pill-icon" />
                    {{ getPlatformName(ps.platform) }}
                  </span>
                </div>

                <!-- 底部：状态 + 热度类型 + 时间 -->
                <div class="card-bottom">
                  <div class="card-bottom-left">
                    <div class="status-badge" :class="asset.status.toLowerCase()">
                      <component :is="asset.status === 'PUBLISHED' ? CheckCircle : Clock" class="status-icon" />
                      <span>{{ getStatusName(asset.status) }}</span>
                    </div>
                    <div v-if="asset.hotspot_type" class="hotspot-type-badge">
                      {{ getHotspotTypeName(asset.hotspot_type) }}
                    </div>
                  </div>
                  <span class="card-time">{{ formatTime(asset.create_time) }}</span>
                </div>
              </div>
            </div>
          </VueDraggable>
        </div>
      </template>
    </div>

    <!-- 编辑/新建弹窗（左右布局） -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="editModalVisible" class="edit-overlay" @click.self="handleCloseModal">
          <Transition name="modal-scale">
            <div v-if="editModalVisible" class="edit-modal">
              <div class="edit-header">
                <h3>{{ isCreating ? '新建自媒体' : '编辑自媒体' }}
                  <span v-if="saveStatus && !isCreating" class="save-status">{{ saveStatus }}</span>
                </h3>
                <button class="close-btn" @click="handleCloseModal">
                  <X :size="18" />
                </button>
              </div>
              <div class="edit-body-split">
                <!-- 左侧：LianshuEditor 内容编辑 -->
                <div class="edit-left">
                  <div class="editor-wrapper">
                    <LianshuEditor
                      ref="editorRef"
                      :title="editTitle"
                      :editable="true"
                      :theme="isDarkTheme ? 'dark' : 'light'"
                      :image="imageConfig"
                      :placeholder="'输入内容...'"
                      class="selfmedia-editor"
                      @update:title="handleEditorTitleUpdate"
                      @update:modelValue="handleContentChange"
                    />
                  </div>
                </div>
                <!-- 右侧：设置项 -->
                <div class="edit-right">
                  <div class="edit-right-scroll">
                    <!-- 内容分类 -->
                    <div class="edit-group">
                      <label class="edit-label">内容分类</label>
                      <div class="content-type-grid">
                        <div
                          v-for="ct in getAllSelfMediaContentTypes()"
                          :key="ct.value"
                          class="content-type-chip"
                          :class="{ active: editContentType === ct.value }"
                          @click="editContentType = editContentType === ct.value ? '' : ct.value"
                          :title="ct.description"
                        >
                          {{ ct.name }}
                        </div>
                      </div>
                    </div>

                    <!-- 关联文档 -->
                    <div class="edit-group">
                      <label class="edit-label">关联文档</label>
                      <div v-if="editLinkedDocTitle" class="linked-doc">
                        <FileText :size="15" class="linked-doc-icon" />
                        <span class="linked-doc-title">{{ editLinkedDocTitle }}</span>
                        <button class="unlink-btn" @click="unlinkDoc" title="取消关联">
                          <Unlink :size="14" />
                        </button>
                      </div>
                      <button v-else class="btn-link-doc" @click="openLinkDocModal">
                        <Link :size="16" />
                        <span>选择关联文档</span>
                      </button>
                    </div>

                    <!-- 状态选择 -->
                    <div class="edit-group">
                      <label class="edit-label">状态</label>
                      <div class="status-grid">
                        <div
                          v-for="status in getAllSelfMediaStatuses()"
                          :key="status.value"
                          class="status-chip"
                          :class="{ active: editStatus === status.value }"
                          @click="editStatus = status.value"
                        >
                          {{ status.name }}
                        </div>
                      </div>
                    </div>

                    <!-- 热度类型 -->
                    <div class="edit-group">
                      <label class="edit-label">热度类型</label>
                      <div class="hotspot-type-grid">
                        <div
                          v-for="type in getAllSelfMediaHotspotTypes()"
                          :key="type.value"
                          class="hotspot-type-chip"
                          :class="{ active: editHotspotType === type.value }"
                          @click="editHotspotType = type.value"
                        >
                          {{ type.name }}
                        </div>
                      </div>
                    </div>

                    <!-- 发布平台 -->
                    <div class="edit-group">
                      <label class="edit-label">发布平台</label>
                      <div class="platform-grid">
                        <div
                          v-for="platform in getAllSelfMediaPlatforms()"
                          :key="platform.value"
                          class="platform-chip"
                          :class="{ published: isPlatformPublished(platform.value) }"
                          @click="togglePlatformPublished(platform.value, $event)"
                        >
                          <CheckCircle v-if="isPlatformPublished(platform.value)" class="chip-icon" :size="14" />
                          <span>{{ platform.name }}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <!-- 底部按钮 -->
                  <div class="edit-right-footer">
                    <button class="btn-cancel" @click="handleCloseModal">取消</button>
                    <button class="btn-save" @click="handleSaveEdit">
                      <Check :size="16" />
                      保存
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>

    <!-- 关联文档弹窗 -->
    <Teleport to="body">
      <LinkDocumentModal
        :visible="linkDocModalVisible"
        @close="linkDocModalVisible = false"
        @confirm="handleLinkDocConfirm"
        @create-document="handleCreateDocumentInKB"
      />
    </Teleport>
  </div>
</template>

<style scoped lang="less">
.self-media-page {
  padding: 24px;
  max-width: 1200px;
  margin: 0 auto;
}

// 页面头部
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-icon {
  width: 28px;
  height: 28px;
  color: var(--color-primary);
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.btn-new {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 2px 8px rgba(240, 128, 128, 0.3);

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(240, 128, 128, 0.4);
  }

  &:active {
    transform: translateY(0);
  }
}

// 内容统计
.content-stats {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;

  .btn-new {
    margin-left: auto;
  }
}

.content-stats .stat-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: var(--color-text-tertiary);
  }

  &.active {
    border-color: var(--color-primary);
    background: rgba(240, 128, 128, 0.05);
  }

  .stat-value {
    font-size: 18px;
    font-weight: 700;
    color: var(--color-text-primary);

    &.pending {
      color: #6b7280;
    }

    &.publishing {
      color: #f59e0b;
    }

    &.published {
      color: #10b981;
    }
  }

  .stat-label {
    font-size: 13px;
    color: var(--color-text-secondary);
  }
}

// 筛选栏
.filter-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  gap: 16px;
}

.filter-left {
  flex: 1;
}

.search-box {
  position: relative;
  max-width: 300px;
}

.search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  width: 16px;
  height: 16px;
  color: var(--color-text-tertiary);
}

.search-input {
  width: 100%;
  padding: 10px 12px 10px 40px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  font-size: 14px;
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
  outline: none;
  transition: border-color 0.2s;

  &:focus {
    border-color: var(--color-primary);
  }

  &::placeholder {
    color: var(--color-text-tertiary);
  }
}

.filter-right {
  display: flex;
  gap: 12px;
  align-items: center;
}

.group-by-buttons {
  display: flex;
  position: relative;
  background: var(--color-bg-active);
  padding: 4px;
  border-radius: 8px;
  z-index: 1;

  &.hotspot_type .segmented-slider {
    transform: translateX(100%);
  }
}

.segmented-slider {
  position: absolute;
  top: 4px;
  bottom: 4px;
  left: 4px;
  width: calc(50% - 4px);
  background: var(--color-bg-primary);
  border-radius: 6px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1), 0 1px 2px rgba(0, 0, 0, 0.06);
  transition: transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  z-index: 1;
}

.group-by-btn {
  flex: 1;
  text-align: center;
  position: relative;
  padding: 6px 14px;
  border: none;
  border-radius: 6px;
  background: transparent;
  font-size: 13px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: color 0.3s ease;
  white-space: nowrap;
  z-index: 2;

  &:hover {
    color: var(--color-text-primary);
  }

  &.active {
    color: var(--color-primary);
    font-weight: 500;
  }
}

.filter-item {
  min-width: 140px;

  &.is-disabled {
    opacity: 0.5;
    pointer-events: none;
  }
}

// 内容区域
.content-section {
  min-height: 300px;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: var(--color-text-secondary);
  gap: 12px;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

// 空状态
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
}

.empty-icon-wrapper {
  width: 72px;
  height: 72px;
  border-radius: 20px;
  background: linear-gradient(135deg, rgba(240, 128, 128, 0.1), rgba(240, 128, 128, 0.05));
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20px;
}

.empty-icon {
  width: 32px;
  height: 32px;
  color: var(--color-primary);
}

.empty-text {
  font-size: 16px;
  font-weight: 500;
  color: var(--color-text-primary);
  margin: 0 0 8px 0;
}

.empty-hint {
  font-size: 14px;
  color: var(--color-text-tertiary);
  margin: 0 0 20px 0;
}

.btn-empty-create {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 20px;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    opacity: 0.9;
  }
}

// 分类分组
.category-section {
  margin-bottom: 32px;

  &:last-child {
    margin-bottom: 0;
  }
}

.category-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
  padding-bottom: 10px;
  border-bottom: 2px solid var(--color-border);
}

.category-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.category-count {
  font-size: 12px;
  font-weight: 500;
  padding: 2px 8px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  color: var(--color-text-secondary);
}

// 卡片网格
.asset-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

.drag-ghost {
  opacity: 0.4;
}

.asset-card {
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 14px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.25s ease;
  position: relative;

  &:hover {
    transform: translateY(-3px);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
    border-color: var(--color-text-tertiary);
  }
}

.card-body {
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  position: relative;
  min-height: 140px;
}

.card-actions {
  position: absolute;
  top: 14px;
  right: 14px;
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s;

  .asset-card:hover & {
    opacity: 1;
  }
}

.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 500;
  padding: 2px 8px;
  border-radius: 4px;
  flex-shrink: 0;

  &.pending {
    background: rgba(107, 114, 128, 0.1);
    color: #6b7280;
  }

  &.publishing {
    background: rgba(245, 158, 11, 0.1);
    color: #f59e0b;
  }

  &.published {
    background: rgba(16, 185, 129, 0.1);
    color: #10b981;
  }

  .status-icon {
    width: 12px;
    height: 12px;
  }
}

.card-actions .card-action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border: none;
  background: transparent;
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-text-tertiary);
  transition: all 0.2s;

  &:hover {
    background: var(--color-bg-hover);
    color: var(--color-text-primary);
  }

  &.delete:hover {
    background: rgba(239, 68, 68, 0.1);
    color: #ef4444;
  }
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
  padding-right: 60px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

// 平台标签
.card-platforms {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.platform-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  padding: 3px 10px;
  border-radius: 12px;
  background: var(--color-bg-primary);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border);
  transition: all 0.2s;

  &.published {
    background: rgba(16, 185, 129, 0.08);
    border-color: rgba(16, 185, 129, 0.2);
    color: #10b981;
  }

  .pill-icon {
    width: 12px;
    height: 12px;
  }
}

// 底部
.card-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 14px;
  border-top: 1px solid var(--color-border);
  margin-top: auto;
}

.card-bottom-left {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.hotspot-type-badge {
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  font-weight: 500;
  padding: 2px 8px;
  border-radius: 4px;
  background: rgba(139, 92, 246, 0.1);
  color: #8b5cf6;
  flex-shrink: 0;
}

.progress-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.progress-bar {
  width: 60px;
  height: 4px;
  background: var(--color-border);
  border-radius: 2px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #10b981, #34d399);
  border-radius: 2px;
  transition: width 0.3s ease;
}

.progress-text {
  font-size: 12px;
  font-weight: 500;
  color: #10b981;
}

.card-time {
  font-size: 12px;
  color: var(--color-text-tertiary);
}

// 热度进度条
.hotspot-bar-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  font-weight: 500;
  color: var(--color-text-secondary);

  .hotspot-value {
    font-weight: 600;
    color: var(--color-text-primary);
  }
}

.hotspot-bar-track {
  width: 100%;
  height: 10px;
  background: #ef4444;
  border-radius: 5px;
  overflow: hidden;
}

.hotspot-bar-fill-green {
  height: 100%;
  border-radius: 5px;
  background: #22c55e;
  transition: width 0.3s ease;
}

// 编辑弹窗
.edit-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.edit-modal {
  background: var(--color-bg-primary);
  border-radius: 16px;
  width: 85vw;
  max-width: 1100px;
  height: 80vh;
  max-height: 80vh;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.15);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.edit-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;

  h3 {
    font-size: 17px;
    font-weight: 600;
    color: var(--color-text-primary);
    margin: 0;
    display: flex;
    align-items: center;
    gap: 12px;
  }
}

.save-status {
  font-size: 12px;
  font-weight: 400;
  color: var(--color-text-tertiary);
}

.close-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-text-tertiary);
  transition: all 0.2s;

  &:hover {
    background: var(--color-bg-hover);
    color: var(--color-text-primary);
  }
}

// 左右分栏布局
.edit-body-split {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.edit-left {
  flex: 1;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--color-border);
  overflow: hidden;
}

.editor-wrapper {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.selfmedia-editor {
  height: 100%;
}

.selfmedia-editor :deep(.editor-content) {
  min-height: 100% !important;
}

.selfmedia-editor :deep(.ProseMirror) {
  color: var(--color-text-primary) !important;
  caret-color: var(--color-text-primary) !important;
  min-height: 300px;
}

.selfmedia-editor :deep(.ProseMirror p) {
  color: var(--color-text-primary) !important;
}

.selfmedia-editor :deep(.ProseMirror p.is-editor-empty:first-child::before) {
  color: var(--color-text-tertiary) !important;
}

.edit-right {
  width: 340px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.edit-right-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.edit-right-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 16px 20px;
  flex-shrink: 0;
}

.edit-group {
  margin-bottom: 18px;

  &:last-child {
    margin-bottom: 0;
  }
}

.edit-label {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-primary);
  display: block;
  margin-bottom: 8px;
}

.edit-hint {
  font-size: 13px;
  color: var(--color-text-tertiary);
  margin: 0 0 10px 0;
}

.edit-input {
  width: 100%;
  padding: 10px 14px;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  font-size: 14px;
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  outline: none;
  transition: all 0.2s;

  &:focus {
    border-color: var(--color-primary);
    box-shadow: 0 0 0 3px rgba(240, 128, 128, 0.1);
  }

  &::placeholder {
    color: var(--color-text-tertiary);
  }
}

// 关联文档
.linked-doc {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 10px;
}

.linked-doc-icon {
  color: var(--color-primary);
  flex-shrink: 0;
}

.linked-doc-title {
  flex: 1;
  font-size: 14px;
  color: var(--color-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.unlink-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  border-radius: 6px;
  cursor: pointer;
  color: var(--color-text-tertiary);
  flex-shrink: 0;
  transition: all 0.2s;

  &:hover {
    background: rgba(239, 68, 68, 0.1);
    color: #ef4444;
  }
}

// 内容分类 chip
.content-type-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.content-type-chip {
  padding: 6px 12px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-bg-secondary);
  font-size: 12px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: var(--color-text-tertiary);
    color: var(--color-text-primary);
  }

  &.active {
    border-color: var(--color-primary);
    background: rgba(240, 128, 128, 0.08);
    color: var(--color-primary);
    font-weight: 500;
  }
}

// 关联文档按钮
.btn-link-doc {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 14px;
  background: var(--color-bg-secondary);
  border: 1px dashed var(--color-border);
  border-radius: 10px;
  cursor: pointer;
  color: var(--color-text-secondary);
  font-size: 14px;
  transition: all 0.2s;

  &:hover {
    background: var(--color-primary-bg);
    border-color: var(--color-primary);
    color: var(--color-primary);
  }
}

// 状态选择 chip
.status-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.status-chip {
  padding: 6px 12px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-bg-secondary);
  font-size: 12px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: var(--color-text-tertiary);
    color: var(--color-text-primary);
  }

  &.active {
    border-color: var(--color-primary);
    background: rgba(240, 128, 128, 0.08);
    color: var(--color-primary);
    font-weight: 500;
  }
}

// 热度类型 chip
.hotspot-type-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.hotspot-type-chip {
  padding: 6px 12px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-bg-secondary);
  font-size: 12px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: var(--color-text-tertiary);
    color: var(--color-text-primary);
  }

  &.active {
    border-color: #8b5cf6;
    background: rgba(139, 92, 246, 0.08);
    color: #8b5cf6;
    font-weight: 500;
  }
}

// 日期输入框
.date-input {
  width: 100%;
  padding: 10px 14px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  font-size: 14px;
  color: var(--color-text-primary);
  outline: none;
  transition: all 0.2s;
  cursor: pointer;

  &:hover {
    border-color: var(--color-text-tertiary);
  }

  &:focus {
    border-color: var(--color-primary);
    background: var(--color-bg-primary);
  }

  &::placeholder {
    color: var(--color-text-tertiary);
  }

  // 日期选择器图标颜色
  &::-webkit-calendar-picker-indicator {
    cursor: pointer;
    filter: var(--color-text-secondary);
  }
}

// 热度配置
.hotspot-config {
  display: flex;
  gap: 12px;
}

.config-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.config-label {
  font-size: 12px;
  color: var(--color-text-secondary);
  font-weight: 500;
}

.config-input {
  width: 100%;
  padding: 10px 14px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  font-size: 14px;
  color: var(--color-text-primary);
  outline: none;
  transition: all 0.2s;

  &:hover {
    border-color: var(--color-text-tertiary);
  }

  &:focus {
    border-color: var(--color-primary);
    background: var(--color-bg-primary);
  }

  &::placeholder {
    color: var(--color-text-tertiary);
  }
}

.hotspot-hint {
  margin-top: 8px;
  font-size: 12px;
  color: var(--color-text-tertiary);
  line-height: 1.4;
}

// 发布平台 chip 样式
.platform-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.platform-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 1px solid var(--color-border);
  border-radius: 20px;
  background: var(--color-bg-secondary);
  font-size: 13px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s;

  .chip-icon {
    width: 14px;
    height: 14px;
  }

  &:hover {
    border-color: #10b981;
    color: #10b981;
  }

  &.published {
    border-color: #10b981;
    background: rgba(16, 185, 129, 0.08);
    color: #10b981;
  }
}

.btn-cancel {
  padding: 8px 16px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: transparent;
  font-size: 13px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: var(--color-bg-hover);
    color: var(--color-text-primary);
  }
}

.btn-save {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border: none;
  border-radius: 8px;
  background: var(--color-primary);
  font-size: 13px;
  font-weight: 500;
  color: white;
  cursor: pointer;
  transition: all 0.2s;

  &:hover:not(:disabled) {
    opacity: 0.9;
  }
}

// 动画
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.25s ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-scale-enter-active,
.modal-scale-leave-active {
  transition: all 0.25s ease;
}
.modal-scale-enter-from,
.modal-scale-leave-to {
  opacity: 0;
  transform: scale(0.95);
}
</style>

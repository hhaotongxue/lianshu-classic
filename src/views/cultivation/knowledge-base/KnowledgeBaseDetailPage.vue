<template>
  <div class="book-detail-page" :class="{ 'is-mobile': isMobile }">
    <!-- 移动端目录按钮 -->
    <button v-if="isMobile" class="mobile-toc-btn" @click="toggleMobileToc">
      <List :size="20" />
      <span>目录</span>
    </button>

    <!-- 移动端目录遮罩层 -->
    <transition name="fade">
      <div v-if="isMobile && isMobileTocVisible" class="mobile-toc-overlay" @click="closeMobileToc"></div>
    </transition>

    <!-- 移动端目录抽屉 -->
    <transition name="slide-left">
      <div v-if="isMobile && isMobileTocVisible" class="mobile-toc-drawer">
        <div class="mobile-toc-header">
          <span class="mobile-toc-title">目录</span>
          <button class="mobile-toc-close" @click="closeMobileToc">
            <X :size="20" />
          </button>
        </div>
        <div class="mobile-toc-content">
          <TableOfContents
            :knowledge-base="currentKnowledgeBase"
            :chapters="documentTree"
            :selectedChapterId="activeSection"
            :currentView="currentView"
            :onBatchUpdate="batchUpdateDocumentsOptimistic"
            @select-chapter="selectSection"
            @create-chapter="createDocument"
            @import-chapters="importDocuments"
            @update-chapter="updateDocument"
            @delete-chapter="deleteDocument"
            @reorder-chapters="reorderDocuments"
            @request-reload="fetchDocuments"
            @move-chapter="moveDocument"
            @toggle-settings="toggleSettings"
            @view-changed="handleViewChanged"
          />
        </div>
      </div>
    </transition>

    <div class="book-content">
      <!-- 加载状态 (骨架屏) - 双栏布局 -->
      <div v-if="loading || error" class="book-loading-skeleton">
        <!-- 左侧目录骨架 -->
        <div class="skeleton-sidebar" :style="{ width: tocWidth + 'px' }">
           <div class="skeleton-toc-header"></div>
           <div class="skeleton-toc-list">
             <div v-for="i in 8" :key="i" class="skeleton-toc-item" :style="{ width: Math.random() * 40 + 40 + '%' }"></div>
           </div>
        </div>
        
        <!-- 右侧内容骨架 -->
        <div class="skeleton-main">
          <div class="skeleton-wrapper">
            <div class="skeleton-header">
              <div class="skeleton-title"></div>
              <div class="skeleton-meta"></div>
            </div>
            <div class="skeleton-content">
              <div class="skeleton-line full"></div>
              <div class="skeleton-line full"></div>
              <div class="skeleton-line three-quarter"></div>
              <div class="skeleton-line full"></div>
              <div class="skeleton-line half"></div>
              <div class="skeleton-line full" style="margin-top: 20px"></div>
              <div class="skeleton-line full"></div>
              <div class="skeleton-line three-quarter"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 正常内容展示 -->
      <template v-else>
        <!-- 目录区域 - 桌面端显示 -->
        <div v-if="!isMobile" class="table-of-contents-container" :style="{ width: tocWidth + 'px' }">
          <TableOfContents
            :knowledge-base="currentKnowledgeBase"
            :chapters="documentTree"
            :selectedChapterId="activeSection"
            :currentView="currentView"
            :onBatchUpdate="batchUpdateDocumentsOptimistic"
            @select-chapter="selectSection"
            @create-chapter="createDocument"
            @import-chapters="importDocuments"
            @update-chapter="updateDocument"
            @delete-chapter="deleteDocument"
            @reorder-chapters="reorderDocuments"
            @request-reload="fetchDocuments"
            @move-chapter="moveDocument"
            @toggle-settings="toggleSettings"
            @view-changed="handleViewChanged"
          />
        </div>

        <!-- 拖拽手柄 - 桌面端显示 -->
        <div
          v-if="!isMobile"
          class="resize-handle"
          @mousedown="startResize"
          @dblclick="resetWidth"
          title="拖拽调整目录宽度，双击重置"
        ></div>
        
        <!-- 内容区域 -->
        <div class="content-container">
          <!-- 首页视图 -->
          <SettingsView
            v-if="currentView === 'settings'"
            :knowledge-base-id="route.params.id"
            @select-document="selectSection"
            @start-writing="startWriting"
          />

          <!-- 素材视图 -->
          <MaterialsView
            v-else-if="currentView === 'materials'"
            :dir-path="kbMaterialsPath"
            :knowledge-base-id="route.params.id"
          />

          <!-- 目录视图 - 文档卡片网格 -->
          <DocumentCardsView
            v-else-if="currentView === 'overview'"
            :chapters="documentTree"
            @select-document="selectSection"
          />

          <!-- 正常内容视图 -->
          <ContentViewer
            v-else-if="currentView === 'contents'"
            ref="contentViewerRef"
            :currentSection="currentSection"
            :knowledge-base-id="route.params.id"
            @update:title="handleDocumentTitleUpdate"
            @update:status="handleDocumentStatusUpdate"
          />
        </div>
      </template>
    </div>
  </div>

  <!-- 知识库设置弹窗 -->
  <BookSettingsModal
    :visible="showBookSettingsModal"
    :knowledge-base="currentKnowledgeBase"
    @close="showBookSettingsModal = false"
    @saved="handleBookSettingsSaved"
  />
</template>

<script setup>
defineProps({ id: String });
import { ref, computed, onMounted, watch, onBeforeUnmount, onUnmounted } from 'vue';
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router';
import { X, BookOpen, FileText, Type, Calendar, Clock, Save, RotateCcw, Scroll, Plus, Menu, List, Settings, PenTool, Sparkles, Image, ArrowUp, Download } from 'lucide-vue-next';
import { ElMessage } from 'element-plus';
import html2canvas from 'html2canvas';
import TableOfContents from './components/TableOfContents.vue';
import dayjs from 'dayjs';
import { downloadImageBase64 } from '@/core/services/image-sign-service';
import ContentViewer from './components/ContentViewer.vue';
import DocumentCardsView from './components/DocumentCardsView.vue';
import MaterialsView from './components/MaterialsView.vue';
import SettingsView from './components/SettingsView.vue';
import { successMessage, errorMessage, infoMessage } from '@/core/utils/messageUtils';
import { getKbMaterialsDir } from '@/core/workspace/materials-storage';

import TagInput from '@/core/components/common/TagInput.vue';
import TagChip from '@/core/components/common/TagChip.vue';
import { getRelationTagsAPI, addRelationTagAPI, removeRelationTagAPI } from '@/api/trajectory/tag/tagRelationApi';
import BookSettingsModal from '@/core/components/book/BookSettingsModal.vue';
import { saveKnowledgeBaseAPI } from '@/api/trajectory/knowledge-base/knowledgeBaseApi';
import { useGlobalEvents } from '@/views/ai/composables/useEvents';
import { generateUUIDv7 } from '@/core/utils/uuid';
import { ModuleType } from '@/core/enums/common/ModuleType';

// 图片转 base64
const imgUrlToBase64 = async (url) => {
  // 1. 尝试使用 Rust 后端代理 (绕过 CORS)
  try {
    const base64 = await downloadImageBase64(url);
    if (base64) return base64;
  } catch (error) {
    console.warn('Rust fetch 失败，降级使用 Canvas 方案:', error);
  }

  // 2. 降级方案：使用 Canvas (受 CORS 限制)
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous'; // 尝试跨域
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = (error) => {
      console.error('Canvas 方案加载图片失败:', error);
      reject(new Error('无法加载图片并转换为Base64'));
    };
    img.src = url;
  });
};

// 标签管理
const localTags = ref([]);

// 加载知识库标签
const loadKnowledgeBaseTags = async (knowledgeBaseId) => {
  if (!knowledgeBaseId) return;

  try {
    const response = await getRelationTagsAPI(ModuleType.KNOWLEDGE_BASE.value, String(knowledgeBaseId));
    if (response.code === 200 && response.data) {
      localTags.value = response.data.map(tag => ({
        id: tag.id,
        name: tag.name,
        color: tag.color || '#22c55e'
      }));
    }
  } catch (error) {
    console.error('加载知识库标签失败:', error);
  }
};

// 标签编辑状态（保留用于其他地方可能的引用）
const isEditingTags = ref(false);
const tagContainerRef = ref(null);

// 知识库说明编辑（保留用于其他地方可能的引用）
const isEditingDescription = ref(false);
const editingDescription = ref('');

// 处理来自 SettingsView 的描述保存
const handleDescriptionSave = async (description) => {
  if (!currentKnowledgeBase.value?.id) return;

  try {
    await saveKnowledgeBaseAPI({
      id: currentKnowledgeBase.value.id,
      description: description
    });
    currentKnowledgeBase.value.description = description;
    successMessage('保存成功');
  } catch (error) {
    console.error('保存描述失败:', error);
    errorMessage('保存失败');
  }
};

// 添加标签
const handleTagAdd = async (tag) => {
  if (!currentKnowledgeBase.value?.id) return;

  try {
    await addRelationTagAPI(ModuleType.KNOWLEDGE_BASE.value, String(currentKnowledgeBase.value.id), tag.id);
    console.log('✅ 标签添加成功');
  } catch (error) {
    console.error('添加标签失败:', error);
  }
};

// 移除标签
const handleTagRemove = async (tag) => {
  if (!currentKnowledgeBase.value?.id) return;

  try {
    await removeRelationTagAPI(ModuleType.KNOWLEDGE_BASE.value, String(currentKnowledgeBase.value.id), tag.id);
    console.log('✅ 标签移除成功');
  } catch (error) {
    console.error('移除标签失败:', error);
  }
};

const route = useRoute();
const router = useRouter();
const knowledgeBaseId = computed(() => route.params.id);

// 素材目录路径
const kbMaterialsPath = ref('');

// 监听知识库ID变化，计算素材路径
watch(knowledgeBaseId, async (id) => {
  if (id) {
    kbMaterialsPath.value = await getKbMaterialsDir(id);
  } else {
    kbMaterialsPath.value = '';
  }
}, { immediate: true });

// ============ 使用 Composables ============

// 1. 知识库管理
const {
  knowledgeBase: currentKnowledgeBase,
  loading: kbLoading,
  fetchKnowledgeBase,
  updateKnowledgeBase,
} = useKnowledgeBase(knowledgeBaseId);

// 2. 文档树管理
const {
  documents: documentList,
  tree: documentTree,
  loading: docsLoading,
  fetchDocuments,
  findDocumentById,
  batchUpdateDocumentsOptimistic,
} = useDocumentTree(knowledgeBaseId);

// 3. 视图状态（需要在 CRUD 之前定义，因为 CRUD 回调会用到）
const {
  currentView,
  activeDocumentId: activeSection,
  switchView,
  selectDocument,
  restoreLastSelection,
  clearSelection,
} = useViewState(knowledgeBaseId);

// 4. 文档 CRUD
const {
  createDocument: createDocumentFromCRUD,
  updateDocument: updateDocumentFromCRUD,
  deleteDocument: deleteDocumentFromCRUD,
  reorderDocuments: reorderDocumentsFromCRUD,
  moveDocument: moveDocumentFromCRUD,
} = useDocumentCRUD(
  knowledgeBaseId,
  // 回调：文档创建后
  (newDoc) => {
    documentList.value = [newDoc, ...documentList.value];
    activeSection.value = newDoc.id;
    currentView.value = 'contents';
    // 后台保存排序
    reorderDocumentsFromCRUD(documentTree.value).catch(err => {
      console.error('❌ 保存文档排序失败:', err);
    });
  },
  // 回调：文档更新后
  (updatedDoc) => {
    const index = documentList.value.findIndex(d => d.id === updatedDoc.id);
    if (index !== -1) {
      documentList.value[index] = { ...documentList.value[index], ...updatedDoc };
    }
  },
  // 回调：文档删除后
  (deletedId) => {
    // 递归收集要删除的文档ID（包括所有子文档）
    const collectDocumentIds = (docId) => {
      const ids = [docId];
      const children = documentList.value.filter(d => d.parentId === docId);
      for (const child of children) {
        ids.push(...collectDocumentIds(child.id));
      }
      return ids;
    };

    const idsToRemove = collectDocumentIds(deletedId);
    documentList.value = documentList.value.filter(d => !idsToRemove.includes(d.id));

    if (activeSection.value === deletedId || idsToRemove.includes(activeSection.value || '')) {
      activeSection.value = null;
      currentView.value = 'settings';
    }
  }
);

// 5. 统计信息
const {
  stats: knowledgeBaseStats,
  formatWordCount,
  formatDate,
  formatDateTime,
} = useKnowledgeBaseStats(documentList);

// 合并 loading 状态
const loading = computed(() => kbLoading.value || docsLoading.value);
const error = ref(null);
const contentViewerRef = ref(null);

// 知识库设置弹窗
const showBookSettingsModal = ref(false);
const handleBookSettingsSaved = async () => {
  showBookSettingsModal.value = false;
  // 重新加载知识库数据
  await init();
};

// 首页卡片引用（用于截图）
const homeCardRef = ref(null);

// 生成分享图片
const generateShareImage = async () => {
  if (!homeCardRef.value) {
    errorMessage('卡片引用不存在');
    return;
  }

  try {
    infoMessage('正在生成图片...');

    // 尝试处理封面图（如果是网络图片，转为base64）
    let coverImage = currentKnowledgeBase.value?.cover;
    if (coverImage && (coverImage.startsWith('http') || coverImage.startsWith('https'))) {
      try {
        // 尝试转换，如果失败（如CORS限制）则保持原URL
        const base64 = await imgUrlToBase64(coverImage);
        coverImage = base64;
      } catch (e) {
        console.warn('封面图转Base64失败，可能存在CORS限制:', e);
      }
    }

    // 强制等待一小会儿确保DOM/样式就绪
    await new Promise(resolve => setTimeout(resolve, 300));

    // 获取当前实际背景色 (从 body 或 CSS 变量获取)
    const bodyStyle = getComputedStyle(document.body);
    // 优先尝试获取 CSS 变量 --color-bg-primary，如果获取不到则默认白色
    // 注意：getComputedStyle 获取的变量值可能包含空格，需要 trim
    let currentBgColor = bodyStyle.getPropertyValue('--color-bg-primary').trim();

    // 如果没有获取到变量（可能是空字符串），则尝试直接获取 body 的背景色
    if (!currentBgColor) {
        currentBgColor = bodyStyle.backgroundColor;
    }

    // 如果还是没有（比如透明），则默认为白色 (兜底)
    if (!currentBgColor || currentBgColor === 'rgba(0, 0, 0, 0)' || currentBgColor === 'transparent') {
        currentBgColor = '#ffffff';
    }

    const canvas = await html2canvas(homeCardRef.value, {
      useCORS: true,
      scale: 2,
      backgroundColor: currentBgColor, // 使用动态获取的背景色
      logging: false,
      onclone: (clonedDoc) => {
        const element = clonedDoc.querySelector('.home-overview');
        if (element) {
          element.style.height = 'auto';
          element.style.minHeight = 'auto';
          element.style.minHeight = 'auto';
          element.style.overflow = 'visible';
        }

        // 如果成功转换了base64，替换 clonedDoc 中的背景图
        if (coverImage && coverImage.startsWith('data:')) {
            const banner = clonedDoc.querySelector('.cover-banner');
            if (banner) {
                // 必须加上 url()
                banner.style.backgroundImage = `url(${coverImage})`;
            }
        }

        // 隐藏操作按钮
        const topActions = clonedDoc.querySelector('.cover-actions-top');
        if (topActions) topActions.style.display = 'none';

        const quickActions = clonedDoc.querySelector('.quick-actions');
        if (quickActions) quickActions.style.display = 'none';
      }
    });

    // 转为图片并下载
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `${currentKnowledgeBase.value?.name || '未命名'}知识库.png`;
    link.href = dataUrl;
    link.click();

    successMessage('图片已生成并开始下载');
  } catch (error) {
    console.error('生成图片失败:', error);
    errorMessage('生成图片失败，请重试');
  }
};

// 拖拽调整宽度相关
const tocWidth = ref(parseInt(localStorage.getItem('tocWidth')) || 280);
const isResizing = ref(false);
const startX = ref(0);
const startWidth = ref(0);

// 移动端相关
const windowWidth = ref(window.innerWidth);
const isMobile = computed(() => windowWidth.value < 768);
const isMobileTocVisible = ref(false);

// 监听窗口大小变化
const handleResize = () => {
  windowWidth.value = window.innerWidth;
  // 当从移动端切换到桌面端时，关闭移动端目录
  if (!isMobile.value) {
    isMobileTocVisible.value = false;
  }
};

// 切换移动端目录显示
const toggleMobileToc = () => {
  isMobileTocVisible.value = !isMobileTocVisible.value;
};

// 关闭移动端目录
const closeMobileToc = () => {
  isMobileTocVisible.value = false;
};

// 可见性设置引用
// ============ Composables ============
import {
  useKnowledgeBase,
  useDocumentTree,
  useDocumentCRUD,
  useViewState,
  useKnowledgeBaseStats,
} from './composables';

// 5. 统计信息
// 当前选中的章节内容
const currentSection = computed(() => {
  if (!activeSection.value) return null;
  return findDocumentById(activeSection.value);
});

// 处理视图变化
const handleViewChanged = (view) => {
  switchView(view);

  // 切换到设置或目录页时，只清除选中章节，不改变视图
  if (view === 'settings' || view === 'overview' || view === 'materials') {
    activeSection.value = null;
  }
};

// 选择章节（包装 composable 方法）
const selectSection = async (chapterOrId) => {
  const chapterId = typeof chapterOrId === 'string' ? chapterOrId : chapterOrId?.id;
  if (!chapterId) return;

  selectDocument(chapterId);

  // 移动端选择章节后关闭目录
  if (isMobile.value) {
    closeMobileToc();
  }
};

// ============ 初始化 ============
const init = async () => {
  error.value = null;

  try {
    // 并行加载知识库和文档
    await Promise.all([
      fetchKnowledgeBase(),
      fetchDocuments(),
      loadKnowledgeBaseTags(knowledgeBaseId.value),
    ]);

    // 恢复上次选中的文档（支持 URL 参数）
    const queryDocumentId = route.query.documentId;
    if (queryDocumentId) {
      selectDocument(queryDocumentId);
    } else {
      restoreLastSelection(documentTree.value);
    }
  } catch (err) {
    console.error('初始化失败:', err);
    error.value = '加载失败';
  }
};

// ============ 文档 CRUD 操作（直接使用 composable）============
// createDocument, updateDocument, deleteDocument, reorderDocuments, moveDocument
// 已通过 useDocumentCRUD 提供，直接使用即可

// 包装 createDocument 以支持旧的调用方式
const createDocument = createDocumentFromCRUD;
const updateDocument = updateDocumentFromCRUD;
const deleteDocument = deleteDocumentFromCRUD;

// 批量导入文档（串行创建，最后一个自动激活）
const importDocuments = async (docsData) => {
  if (!docsData || docsData.length === 0) return;
  for (const docData of docsData) {
    await createDocumentFromCRUD(docData);
  }
};

// 包装 reorderDocuments，支持回调
const reorderDocuments = async (treeData, callback) => {
  try {
    await reorderDocumentsFromCRUD(treeData);
    callback?.(true); // 成功
  } catch (err) {
    console.error('❌ 保存排序失败:', err);
    callback?.(false); // 失败
  }
};

const moveDocument = async (moveData) => {
  try {
    await moveDocumentFromCRUD(
      moveData.documentId,
      moveData.targetKnowledgeBaseId,
      moveData.targetParentId
    );
    // 乐观更新：onDocumentDeleted 回调已经从列表中移除了文档
    // 不需要重新 init()，避免数据库同步延迟导致文档重新出现
  } catch (err) {
    console.error('❌ 移动文档失败:', err);
    errorMessage('移动文档失败');
  }
};

// 开始拖拽调整宽度
const startResize = (e) => {
  isResizing.value = true;
  
  startX.value = e.clientX;
  startWidth.value = tocWidth.value;
  
  const handleMouseMove = (moveEvent) => {
    if (!isResizing.value) return;
    
    const deltaX = moveEvent.clientX - startX.value;
    const newWidth = startWidth.value + deltaX;
    
    if (newWidth >= 200 && newWidth <= 600) {
      tocWidth.value = newWidth;
    } else if (newWidth < 200) {
      tocWidth.value = 200;
    } else if (newWidth > 600) {
      tocWidth.value = 600;
    }
  };
  
  const handleMouseUp = () => {
    isResizing.value = false;
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    
    localStorage.setItem('tocWidth', tocWidth.value.toString());
  };
  
  document.addEventListener('mousemove', handleMouseMove);
  document.addEventListener('mouseup', handleMouseUp);
  document.body.style.cursor = 'col-resize';
  document.body.style.userSelect = 'none';
  e.preventDefault();
};

// 双击重置宽度
const resetWidth = () => {
  tocWidth.value = 320;
  localStorage.setItem('tocWidth', '320');
};

// 从本地存储恢复宽度
const restoreWidth = () => {
  const savedWidth = localStorage.getItem('tocWidth');
  if (savedWidth) {
    const width = parseInt(savedWidth);
    if (width >= 200 && width <= 600) {
      tocWidth.value = width;
    }
  }
};

// 扁平化章节树，用于章节导航
const flattenChapters = (chapters) => {
  const result = [];
  const traverse = (items) => {
    if (!items || !Array.isArray(items)) return;
    items.forEach(item => {
      result.push(item);
      if (item.children && item.children.length > 0) {
        traverse(item.children);
      }
    });
  };
  traverse(chapters);
  return result;
};

// 导航到下一章
const navigateToNextChapter = () => {
  if (!documentTree.value || !activeSection.value) return;

  const flatChapters = flattenChapters(documentTree.value);
  const currentIndex = flatChapters.findIndex(c => c.id === activeSection.value);

  if (currentIndex !== -1 && currentIndex < flatChapters.length - 1) {
    const nextChapter = flatChapters[currentIndex + 1];
    selectSection(nextChapter);
  }
};

// 导航到上一章
const navigateToPreviousChapter = () => {
  if (!documentTree.value || !activeSection.value) return;

  const flatChapters = flattenChapters(documentTree.value);
  const currentIndex = flatChapters.findIndex(c => c.id === activeSection.value);

  if (currentIndex > 0) {
    const prevChapter = flatChapters[currentIndex - 1];
    selectSection(prevChapter);
  }
};

// 注册全局事件监听
useGlobalEvents({
  // 选择章节
  onBookSelectChapter: (chapterId) => {
    const chapter = findDocumentById(chapterId);
    if (chapter) {
      selectSection(chapter);
    }
  },

  // 下一章
  onBookNextChapter: () => {
    navigateToNextChapter();
  },

  // 上一章
  onBookPreviousChapter: () => {
    navigateToPreviousChapter();
  },

  // 创建新章节
  onBookCreateChapter: (parentId) => {
    const newDocument = {
      title: '新章节',
      content: '',
      parentId: parentId || '0'
    };
    createDocument(newDocument);
  },

  // 删除章节
  onBookDeleteChapter: (chapterId) => {
    deleteDocument(chapterId);
  },

  // 切换设置面板
  onBookToggleSettings: () => {
    toggleSettings();
  }
});

// 监听路由参数变化
watch(() => route.params.id, (newId, oldId) => {
  if (newId && newId !== oldId) {
    init();
  }
}, { immediate: true });

// 监听查询参数中的 documentId 变化
watch(() => route.query.documentId, (newDocId) => {
  if (newDocId) {
    selectDocument(String(newDocId));
  }
});

onMounted(() => {
  init();
  restoreWidth();
  window.addEventListener('resize', handleResize);
});

// 处理文档标题更新 (同步到侧边栏)
const handleDocumentTitleUpdate = (newTitle) => {
  // 因为 currentSection 现在返回的是引用，直接修改即可同步到树结构
  if (currentSection.value) {
    currentSection.value.title = newTitle;
    
    // 同时也更新 documentList 中的数据 (如果有扁平化列表的话)
    const docInList = documentList.value.find(d => d.id === currentSection.value.id);
    if (docInList) {
      docInList.title = newTitle;
    }
  }
};

// 处理文档状态更新 (同步到侧边栏图标)
const handleDocumentStatusUpdate = (newStatus) => {
  if (currentSection.value) {
    // 同时更新驼峰和蛇形命名，确保响应式同步
    currentSection.value.documentStatus = newStatus;
    currentSection.value.document_status = newStatus;
    
    // 同步到列表数据
    const docInList = documentList.value.find(d => d.id === currentSection.value.id);
    if (docInList) {
      docInList.documentStatus = newStatus;
      docInList.document_status = newStatus;
    }
  }
};

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
});

// 路由离开前保存
onBeforeRouteLeave(async (to, from, next) => {
  // 如果当前在内容视图，尝试保存
  if (currentView.value === 'contents' && contentViewerRef.value) {
    try {
      console.log('[BookDetail] 离开页面前自动保存...');
      // @ts-ignore
      if (typeof contentViewerRef.value.saveDocument === 'function') {
        // @ts-ignore
        await contentViewerRef.value.saveDocument();
        console.log('[BookDetail] 自动保存完成');
      }
    } catch (e) {
      console.error('[BookDetail] 自动保存失败:', e);
    }
  }
  next();
});


// 开始写作 - 选择第一个章节或创建新章节
const startWriting = () => {
  if (documentTree.value && documentTree.value.length > 0) {
    selectSection(documentTree.value[0]);
  } else {
    console.log('没有章节，可在左侧目录创建');
  }
};

// 切换设置面板（打开知识库设置弹窗）
const toggleSettings = () => {
  showBookSettingsModal.value = true;
};
</script>

<style scoped>
.book-detail-page {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  background-color: var(--color-bg-primary);
  overflow: hidden;
}

.book-content {
  display: flex;
  flex: 1;
  height: 100%;
  overflow: hidden;
}

.table-of-contents-container {
  overflow-y: auto;
  height: 100%;
  flex-shrink: 0;
  transition: width 0.1s ease;
}

.resize-handle {
  width: 1px;
  background-color: transparent;
  cursor: col-resize;
  position: relative;
  flex-shrink: 0;
  transition: background-color 0.2s ease;
}

.resize-handle:hover {
  background-color: var(--color-border);
}

.resize-handle:active {
  background-color: var(--color-text-tertiary);
}

.resize-handle::before {
  content: '';
  position: absolute;
  top: 0;
  left: -4px;
  right: -4px;
  bottom: 0;
  background: transparent;
}

.resize-handle::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 1px;
  height: 20px;
  background: repeating-linear-gradient(
    to bottom,
    var(--color-text-tertiary) 0px,
    var(--color-text-tertiary) 2px,
    transparent 2px,
    transparent 4px
  );
  opacity: 0;
  transition: opacity 0.2s ease;
}

.resize-handle:hover::after {
  opacity: 1;
}

.content-container {
  flex: 1;
  min-width: 0;
  background-color: var(--color-bg-primary);
  overflow: hidden;
}

/* 骨架屏加载样式 (双栏) */
.book-loading-skeleton {
  display: flex;
  width: 100%;
  height: 100%;
  overflow: hidden;
  animation: fade-in 0.3s ease;
}

/* 左侧目录骨架 */
.skeleton-sidebar {
  height: 100%;
  background-color: var(--color-bg-primary);
  padding: 20px;
  display: flex;
  flex-direction: column;
  position: relative;
}

.skeleton-sidebar::after {
  content: '';
  position: absolute;
  top: 16px;
  bottom: 16px;
  right: 0;
  width: 1px;
  background-color: var(--color-border);
  pointer-events: none;
}

.skeleton-toc-header {
  height: 24px;
  width: 50%;
  background-color: var(--color-bg-active);
  border-radius: 4px;
  margin-bottom: 24px;
  position: relative;
  overflow: hidden;
}

.skeleton-toc-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.skeleton-toc-item {
  height: 16px;
  background-color: var(--color-bg-active);
  border-radius: 4px;
  position: relative;
  overflow: hidden;
}

/* 右侧内容骨架 */
.skeleton-main {
  flex: 1;
  height: 100%;
  overflow-y: auto;
  background-color: var(--color-bg-primary);
}

.skeleton-wrapper {
  max-width: 900px;
  margin: 0 auto;
  padding: 40px 60px;
}

.skeleton-header {
  margin-bottom: 40px;
  border-bottom: 1px solid var(--color-border);
  padding-bottom: 20px;
}

.skeleton-title {
  height: 48px;
  width: 60%;
  background-color: var(--color-bg-active);
  border-radius: 4px;
  margin-bottom: 16px;
  position: relative;
  overflow: hidden;
}

.skeleton-meta {
  height: 20px;
  width: 30%;
  background-color: var(--color-bg-active);
  border-radius: 4px;
  position: relative;
  overflow: hidden;
}

.skeleton-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.skeleton-line {
  height: 16px;
  background-color: var(--color-bg-active);
  border-radius: 4px;
  position: relative;
  overflow: hidden;
}

.skeleton-line.full { width: 100%; }
.skeleton-line.three-quarter { width: 75%; }
.skeleton-line.half { width: 50%; }

/* 骨架屏闪光动画 */
.skeleton-toc-header::after,
.skeleton-toc-item::after,
.skeleton-title::after,
.skeleton-meta::after,
.skeleton-line::after {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  transform: translateX(-100%);
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0,
    rgba(255, 255, 255, 0.2) 20%,
    rgba(255, 255, 255, 0.5) 60%,
    rgba(255, 255, 255, 0) 100%
  );
  animation: shimmer 1.5s infinite;
}

/* 暗色模式下的骨架屏微调 */
.dark-theme .skeleton-toc-header,
.dark-theme .skeleton-toc-item,
.dark-theme .skeleton-title,
.dark-theme .skeleton-meta,
.dark-theme .skeleton-line {
  background-color: #333;
}

.dark-theme .skeleton-toc-header::after,
.dark-theme .skeleton-toc-item::after,
.dark-theme .skeleton-title::after,
.dark-theme .skeleton-meta::after,
.dark-theme .skeleton-line::after {
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0,
    rgba(255, 255, 255, 0.05) 20%,
    rgba(255, 255, 255, 0.1) 60%,
    rgba(255, 255, 255, 0) 100%
  );
}

@keyframes shimmer {
  100% {
    transform: translateX(100%);
  }
}

@keyframes fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* 错误提示样式 */
.error-container {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

.error-message {
  color: var(--color-error);
  font-size: 16px;
  text-align: center;
}

/* ==================== 移动端样式 ==================== */

/* 移动端目录按钮 */
.mobile-toc-btn {
  position: fixed;
  bottom: 80px;
  left: 16px;
  z-index: 50;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  background-color: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
  transition: all 0.2s;
}

.mobile-toc-btn:hover {
  background-color: var(--color-bg-secondary);
}

.mobile-toc-btn:active {
  transform: scale(0.95);
}

/* 移动端目录遮罩层 */
.mobile-toc-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.4);
  z-index: 100;
}

/* 移动端目录抽屉 */
.mobile-toc-drawer {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  width: 80%;
  max-width: 320px;
  background-color: var(--color-bg-primary);
  z-index: 110;
  display: flex;
  flex-direction: column;
  box-shadow: 4px 0 16px rgba(0, 0, 0, 0.15);
}

.mobile-toc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.mobile-toc-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.mobile-toc-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: none;
  background: transparent;
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-text-secondary);
  transition: all 0.2s;
}

.mobile-toc-close:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.mobile-toc-content {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
}

/* 动画效果 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-left-enter-active {
  transition: transform 0.25s ease-out;
}

.slide-left-leave-active {
  transition: transform 0.2s ease-in;
}

.slide-left-enter-from {
  transform: translateX(-100%);
}

.slide-left-leave-to {
  transform: translateX(-100%);
}

/* 移动端布局调整 */
.book-detail-page.is-mobile .book-content {
  flex-direction: column;
}

.book-detail-page.is-mobile .content-container {
  flex: 1;
  height: 100%;
}

@media (max-width: 768px) {
  .table-of-contents-container {
    display: none;
  }

  .resize-handle {
    display: none;
  }

  .content-container {
    width: 100%;
  }

  /* 移动端首页样式调整 */
  .cover-banner {
    min-height: 200px;
    padding: 24px;
  }

  .cover-title {
    font-size: 24px;
  }

  .cover-stats {
    gap: 16px;
  }

  .book-intro-section {
    padding: 32px 20px;
  }

  .quick-actions {
    flex-direction: column;
  }

  .action-btn {
    width: 100%;
    justify-content: center;
  }

  .overview-content-wrapper {
    padding: 32px 20px;
  }
}

/* 按钮样式 */
.btn {
  display: flex;
  align-items: center;
  padding: 12px 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
}

.btn-icon {
  width: 16px;
  height: 16px;
  margin-right: 8px;
}

.btn-primary {
  background: linear-gradient(135deg, var(--color-primary) 0%, var(--color-primary) 100%);
  color: white;
}

.btn-primary:hover {
  background: linear-gradient(135deg, var(--color-primary) 0%, var(--color-primary) 100%);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(240, 128, 128, 0.3);
}

.btn-secondary {
  background-color: var(--color-bg-secondary);
  color: var(--color-text-primary);
  border: 1px solid var(--color-border);
}

.btn-secondary:hover {
  background-color: var(--color-bg-secondary);
  border-color: var(--color-text-tertiary);
}

/* 快速操作 */
.quick-actions {
  display: flex;
  gap: 12px;
  padding: 24px 32px;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
}

.action-btn.primary {
  background-color: var(--color-primary);
  color: #ffffff;
}

.action-btn.primary:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

.action-btn.secondary {
  background-color: var(--color-bg-secondary);
  color: var(--color-text-primary);
  border: 1px solid var(--color-border);
}

.action-btn.secondary:hover {
  background-color: var(--color-bg-tertiary);
}

.action-icon {
  width: 16px;
  height: 16px;
}

/* Overview 内容样式 */
.overview-content-wrapper {
  max-width: 900px;
  margin: 0 auto;
  padding: 60px 40px;
}

.home-header {
  display: flex;
  align-items: flex-start;
  margin-bottom: 60px;
  border-bottom: 1px solid var(--color-border);
  padding-bottom: 40px;
}

.book-info {
  display: flex;
  align-items: flex-start;
  width: 100%;
  gap: 40px;
}

.book-cover {
  width: 160px;
  height: 224px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--color-border);
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
  flex-shrink: 0;
  margin: 0;
}

.book-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.default-cover {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.cover-icon {
  width: 40px;
  height: 40px;
}

.book-details {
  flex: 1;
}

.overview-stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.overview-stat-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: var(--color-bg-secondary);
  border-radius: 8px;
}

.overview-stat-icon-wrapper {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg-tertiary);
  border-radius: 8px;
}

.overview-stat-icon {
  width: 20px;
  height: 20px;
  color: var(--color-text-secondary);
}

.overview-stat-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.overview-stat-label {
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.overview-stat-value {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
}

/* 目录树样式 */
.directory-tree {
  margin-top: 32px;
}

.tree-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: 24px;
}

.tree-container {
  background-color: transparent;
  padding: 0;
}

.tree-list {
  width: 100%;
}

/* 统一的列表项样式 */
.tree-item, .tree-child {
  cursor: pointer;
  display: flex;
  flex-direction: column;
  width: 100%;
  box-sizing: border-box;
  background-color: transparent !important; /* 移除背景色，保持干净的列表感 */
}

/* 统一所有item之间的间距 */
.tree-item + .tree-item,
.tree-child + .tree-child {
  margin-top: 12px;
}

/* 父级item和它的子级容器之间的间距 */
.tree-item > .tree-children {
  margin-top: 12px;
}

/* 第一个子级和容器之间不需要额外间距 */
.tree-children > .tree-child:first-child {
  margin-top: 0;
}

/* 只高亮当前hover的项,不影响子级 */
.tree-item:hover > .tree-item-content .tree-item-title,
.tree-child:hover > .tree-item-content .tree-item-title {
  color: var(--color-primary);
}

/* hover时添加背景色,增强交互反馈 */
.tree-item:hover > .tree-item-content,
.tree-child:hover > .tree-item-content {
  background-color: var(--color-bg-secondary);
  border-radius: 6px;
}

.tree-item-content {
  display: flex;
  align-items: baseline; /* 基线对齐，确保文字和虚线对齐 */
  width: 100%;
  position: relative;
  padding: 8px 0; /* 移到content上，保持点击区域 */
}

.tree-item-info {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  max-width: 70%; /* 防止标题过长挤压日期 */
}

.tree-item-index {
  font-size: 14px;
  color: var(--color-text-tertiary);
  margin-right: 8px;
  font-variant-numeric: tabular-nums;
  min-width: 20px;
}

.tree-item-title {
  font-size: 15px;
  color: var(--color-text-primary);
  white-space: nowrap;
  transition: color 0.2s;
}

/* 虚线连接符 */
.tree-item-spacer {
  flex: 1;
  border-bottom: 1px dashed var(--color-border);
  margin: 0 12px;
  position: relative;
  top: -5px; /* 微调虚线位置 */
  opacity: 0.3;
}

.tree-item-meta {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.tree-item-time {
  font-size: 14px;
  color: var(--color-text-tertiary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.tree-item-arrow {
  display: none; /* 移除箭头，参考图中没有箭头 */
}

/* 子项特定样式 */
.tree-child {
  /* 仅通过padding实现缩进，保持整体结构一致 */
}

/* 针对不同层级的缩进处理 */
.tree-item > .tree-item-content .tree-item-info {
  padding-left: 0;
}

.tree-child > .tree-item-content .tree-item-info {
  padding-left: 32px; /* 子级缩进标题部分 */
}

/* Overview Stats - Monochromatic/Grey Style */
.overview-stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  grid-template-rows: repeat(2, 1fr);
  gap: 16px;
  margin-top: 0;
  height: 224px;
  width: 100%;
}

@media (max-width: 900px) {
  .book-info {
    flex-direction: column;
    gap: 24px;
  }
  
  .book-cover {
    width: 160px; /* Keep consistent width or adjust if needed */
    height: 224px;
    margin: 0 auto; /* Center the cover on mobile */
  }

  .book-details {
    width: 100%;
  }
  
  .overview-stats-grid {
    height: auto; /* Allow auto height on mobile */
    grid-template-rows: auto; /* Reset fixed rows */
  }
}

.overview-stat-card {
  display: flex;
  align-items: center;
  padding: 20px 24px;
  background-color: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  transition: all 0.2s ease;
}

.overview-stat-card:hover {
  border-color: var(--color-text-secondary);
  background-color: var(--color-bg-secondary);
  transform: translateY(-1px);
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
}

.overview-stat-icon-wrapper {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background-color: var(--color-bg-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
  flex-shrink: 0;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
}

.overview-stat-icon {
  width: 24px;
  height: 24px;
  color: var(--color-text-secondary);
}

.overview-stat-info {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}

.overview-stat-label {
  font-size: 13px;
  color: var(--color-text-tertiary);
  margin-bottom: 4px;
  font-weight: 500;
}

.overview-stat-value {
  font-size: 24px;
  font-weight: 500;
  color: var(--color-text-primary);
  line-height: 1.2;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace; /* Try to match the screenshot's number font if possible, or just standard bold sans */
  font-variant-numeric: tabular-nums;
}
</style> 
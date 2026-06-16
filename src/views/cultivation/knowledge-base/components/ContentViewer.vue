<template>
  <div class="content-viewer">
    <!-- 未选择章节状态 -->
    <!-- 未选择章节状态 -->
    <div v-if="!currentSection" class="empty-state">
      <div class="empty-content emotional">
        <div class="empty-icon-circle bored">
           <Coffee class="empty-icon" :stroke-width="1.5" />
        </div>
        <h3 class="empty-title kaomoji">( >_< )</h3>
        <p class="empty-description">还没有选择文章哦...</p>
        <p v-if="!readonly" class="empty-sub-description">左边选一个，或者新建一个，别让我等太久~</p>
        <p v-else class="empty-sub-description">请从左侧目录选择要浏览的内容</p>
      </div>
    </div>
    
    <!-- 有选择章节时的布局 -->
    <template v-else>
      <div class="main-content">
        <!-- 顶部工具栏 -->
        <!-- [编辑模式] 显示保存状态、预览、保存、设置按钮 -->
        <!-- [只读模式] 隐藏这些功能 -->
        <div v-if="!readonly" class="top-toolbar">
          <div class="toolbar-left">
            <div class="chapter-info">
              <span v-if="!saveStatus.text.includes('保存中')" class="status-icon-wrapper" title="已保存">
                <CloudCheck class="status-icon" :size="16" />
              </span>
              <span v-else class="status-icon-wrapper" title="保存中...">
                <Cloud class="status-icon saving" :size="16" />
              </span>
            </div>
          </div>
          <div class="toolbar-right">
            <button
              class="tool-btn media-btn"
              :class="{ active: showSelfMediaModal }"
              title="自媒体"
              @click="showSelfMediaModal = true"
            >
              <Share2 class="btn-icon" />
            </button>
            <button
              class="tool-btn materials-btn"
              :class="{ active: showDocumentMaterials }"
              title="素材"
              @click="showDocumentMaterials = true"
            >
              <Flower class="btn-icon" />
            </button>
            <button
              class="tool-btn summary-btn"
              :class="{ active: showPropertiesPanel }"
              title="属性"
              @click="showPropertiesPanel = !showPropertiesPanel"
            >
              <FileBraces class="btn-icon" />
            </button>
            <button
              class="tool-btn cover-btn"
              :class="{ active: showCoverUploader }"
              title="添加封面"
              @click="toggleCoverUploader"
            >
              <PanelTop class="btn-icon" />
            </button>
            <div class="more-menu-wrapper" ref="moreMenuRef">
              <button
                class="toggle-sidebar-btn"
                :class="{ active: showMoreMenu }"
                @click="toggleMoreMenu"
                title="更多选项"
              >
                <MoreHorizontal class="btn-icon" />
              </button>
              <Transition name="dropdown">
                <div v-if="showMoreMenu" class="more-dropdown-menu">
                  <button class="menu-item" @click="handlePlatformShare">
                    <Aperture :size="16" class="menu-icon" />
                    <span>发布平台</span>
                  </button>
                  <button class="menu-item" @click="handleExport">
                    <Download :size="16" class="menu-icon" />
                    <span>导出文档</span>
                  </button>
                  <button
                    class="menu-item"
                    @click="handleUploadToCloud"
                    :disabled="isUploadingToCloud"
                  >
                    <UploadCloud :size="16" class="menu-icon" />
                    <span>{{ isUploadingToCloud ? '上传中...' : '上传图片到云端' }}</span>
                  </button>
                </div>
              </Transition>
            </div>
          </div>
        </div>
        
        <!-- 封面上传区域 (工具栏下方) -->
        <DocumentCoverUploader
          :visible="showCoverUploader"
          :cover="currentCover"
          :knowledge-base-id="knowledgeBaseId"
          :document-id="props.currentSection?.id"
          @update:cover="handleCoverUpdate"
          @close="showCoverUploader = false"
        />

        <!-- 主滚动容器：包含封面、编辑器和大纲 -->
        <div class="content-scroll-area" ref="scrollContainerRef" @scroll="handleScroll">
          
          <!-- 封面展示 (现在移出 DocumentEditor，位于滚动流的最上方) -->
          <div v-if="currentCover && !showCoverUploader" class="document-cover-banner full-width">
            <img :src="currentCover" alt="Cover" class="cover-img" @click="showCoverPreview = true" />
            
            <!-- 悬浮操作按钮 -->
            <div class="cover-actions-overlay">
              <button class="cover-action-btn" @click.stop="showCoverPreview = true" title="放大查看">
                <Maximize2 :size="16" />
              </button>
              
              <template v-if="!readonly">
                <button class="cover-action-btn" @click.stop="showCoverUploader = true" title="更换封面">
                  <Upload :size="16" />
                </button>
                <button class="cover-action-btn danger" @click.stop="handleRemoveCover" title="删除封面">
                  <Trash2 :size="16" />
                </button>
              </template>
            </div>
          </div>

          <!-- 属性面板 (封面下方，标题上方，默认隐藏，通过工具栏按钮切换) -->
          <Transition
            name="panel-expand"
            @after-enter="onPanelAfterEnter"
          >
            <div v-show="showPropertiesPanel" class="document-properties-panel">
              <!-- 标签 -->
              <div class="property-row">
                <div class="property-label">
                  <TagIcon :size="14" class="property-icon" />
                  <span>标签</span>
                </div>
                <div class="property-value">
                  <TagInput
                    v-model="documentTags"
                    @add="handleTagAdd"
                    @remove="handleTagRemove"
                    :module-types="['KNOWLEDGE_BASE', 'GLOBAL']"
                  />
                </div>
              </div>

              <!-- 文档状态 -->
              <div class="property-row" style="position: relative;">
                <div class="property-label">
                  <FileText :size="14" class="property-icon" />
                  <span>状态</span>
                </div>
                <div
                  class="property-value property-value-status"
                  @click.stop="showStatusDropdown = !showStatusDropdown"
                >
                  <span class="status-text">{{ getStatusLabel(documentStatus) }}</span>
                  <ChevronDown :size="12" class="status-chevron" :class="{ 'is-active': showStatusDropdown }" />

                  <!-- 下拉弹窗现在内嵌在触发器容器中，以便对齐 -->
                  <Transition name="dropdown">
                    <div v-if="showStatusDropdown" class="status-dropdown">
                        <div
                          v-for="opt in DOCUMENT_STATUS_OPTIONS"
                          :key="opt.value"
                          class="status-option"
                          :class="{ active: documentStatus === opt.value }"
                          @click.stop="handleStatusChange(opt.value)"
                        >
                        <span class="status-option-dot" :style="{ background: opt.color }"></span>
                        <span class="status-option-label">{{ opt.label }}</span>
                      </div>
                    </div>
                  </Transition>
                </div>
                <div v-if="showStatusDropdown" class="status-dropdown-mask" @click="showStatusDropdown = false"></div>
              </div>

              <!-- 字数统计 -->
              <div class="property-row">
                <div class="property-label">
                  <Type :size="14" class="property-icon" />
                  <span>字数</span>
                </div>
                <div class="property-value property-value-readonly">
                  {{ formatWordCount(documentWordCount) }}
                </div>
              </div>

              <!-- 创建时间 -->
              <div class="property-row">
                <div class="property-label">
                  <Clock :size="14" class="property-icon" />
                  <span>创建时间</span>
                </div>
                <div class="property-value property-value-readonly">
                  {{ formatDate(documentCreateTime) }}
                </div>
              </div>

              <!-- 更新时间 -->
              <div class="property-row">
                <div class="property-label">
                  <Calendar :size="14" class="property-icon" />
                  <span>更新时间</span>
                </div>
                <div class="property-value property-value-readonly">
                  {{ formatDate(documentUpdateTime) }}
                </div>
              </div>

              <!-- 摘要 -->
              <div class="property-row property-row--summary" style="border-bottom: none;">
                <div class="property-label">
                  <FileText :size="14" class="property-icon" />
                  <span>摘要</span>
                </div>
                <div class="property-value">
                  <textarea
                    ref="summaryTextareaRef"
                    v-model="documentSummary"
                    class="property-textarea"
                    placeholder="添加文档摘要..."
                    rows="2"
                    @input="handleSummaryInput"
                    @focus="isSummaryFocused = true"
                    @blur="isSummaryFocused = false"
                  ></textarea>
                </div>
              </div>
            </div>
          </Transition>

          <!-- 属性与文档分界线 -->
          <Transition name="divider-fade">
            <div v-show="showPropertiesPanel" class="properties-divider"></div>
          </Transition>

          <!-- 编辑器和侧边栏布局 (Flex Row) -->
          <div class="content-body-flex">
            
            <!-- 编辑器区域 (左侧) -->
            <div class="editor-area">
              <!-- 骨架屏加载状态 -->
              <div v-if="isLoadingData" class="content-loading-skeleton">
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
                    </div>
                 </div>
              </div>

              <!-- [编辑模式/只读模式] 根据 readonly 属性切换编辑器的可编辑性 -->
              <DocumentEditor
                v-show="!isLoadingData"
                ref="documentEditorRef"
                :document-id="props.currentSection?.id"
                :readOnly="readonly"
                :scrollable="false"
                @update:title="updateTitleFromEditor"
                @document-loaded="handleDocumentLoaded"
                @save-status="handleSaveStatus"
                @update:outline="handleOutlineUpdate"
                @active-heading-change="handleActiveHeadingChange"
                class="main-editor"
              >
                <!-- 移除 Header Slot (封面已移出) -->
                
                <!-- [只读模式] 评论互动区域 - 通过 footer slot 传入编辑器内部 (依然保留在编辑器流内) -->
                <template #footer v-if="readonly">
                  <div class="comment-area-wrapper">
                    <DocumentInteractionBar
                      :documentId="props.currentSection?.id"
                      :authorName="documentAuthor"
                      :publishTime="documentPublishTime"
                      :viewCount="documentViewCount"
                      @like="handleDocumentLike"
                      @favorite="handleDocumentFavorite"
                      @share="handleDocumentShare"
                    />
                    <DocumentCommentSection
                      ref="commentSectionRef"
                      :documentId="props.currentSection?.id"
                      @submit="handleCommentSubmit"
                      @like="handleCommentLike"
                    />
                  </div>
                </template>
              </DocumentEditor>
            </div>
            
            <!-- ============================================ -->
            <!-- 1. 独立的大纲组件 (Aligned Outline) -->
            <!-- ============================================ -->
            
            <!-- 大纲触发条 / 指示条 (始终位于最右侧边缘，绝对定位在 Flex 容器内或 Sticky) -->
            <!-- 注意：为了不随内容滚动而移出视野，我们将其放在 Sticky 容器内或独立处理 -->
            <!-- 这里我们将其放在 outline-sidebar-col 内部或作为兄弟元素 -->
            
            <!-- 方案： -->
            <!-- 如果 Pinned: 显示 Sidebar Col (占位), 隐藏 Strip? 或者 Strip 在 Sidebar 内? -->
            <!-- 如果 Unpinned: Sidebar Col 宽度为 0, 显示 Strip. Strip Hover -> Show Sidebar Absolute -->
            
            <!-- 右侧大纲栏容器 -->
            <div
              class="outline-sidebar-wrapper"
              :class="{ 'is-pinned': isOutlinePinned }"
              @mouseenter="showOutline"
              @mouseleave="handleOutlineLeave"
            >
               <!-- A. 触发条 (Mini Map) - 仅在未固定且未悬停时显示 -->
               <div
                 v-show="!isOutlinePinned && !isOutlineHovered"
                 class="outline-strip-trigger"
               >
                  <div v-if="outline && outline.length > 0" class="mini-map-container">
                    <div 
                      v-for="(item, index) in outline" 
                      :key="index"
                      class="mini-line"
                      :class="[
                         'level-' + item.level, 
                         { 'active': activeHeadingIndex === index }
                      ]"
                      :title="item.text"
                      @click.stop="scrollToHeading(item, index)"
                    ></div>
                  </div>
               </div>

               <!-- B. 大纲面板主体 -->
               <div
                 class="outline-panel-container"
                 :class="{
                    'is-visible': isOutlinePinned || isOutlineHovered,
                    'is-floating': !isOutlinePinned
                 }"
               >
                 <div class="outline-sticky-inner">
                    <div class="outline-header">
                       <span class="outline-header-title">大纲</span>
                       <button 
                         class="pin-btn" 
                         @click="toggleOutlinePin"
                         :title="isOutlinePinned ? '取消固定' : '固定侧边栏'"
                       >
                         <Pin v-if="!isOutlinePinned" class="pin-icon" />
                         <PinOff v-else class="pin-icon" />
                       </button>
                    </div>

                    <div class="outline-content">
                       <div v-if="outline && outline.length > 0" class="outline-list">
                         <div
                           v-for="(item, index) in outline"
                           :key="index"
                           class="outline-item"
                           :class="[
                             'outline-level-' + item.level,
                             { 'active': activeHeadingIndex === index }
                           ]"
                           @click="scrollToHeading(item, index)"
                         >
                           <div class="outline-item-inner">
                             {{ item.text }}
                           </div>
                         </div>
                       </div>
                       <div v-else class="outline-empty">
                          <p>暂无大纲</p>
                       </div>
                    </div>
                 </div>
               </div>
            </div>

          </div>
        </div>

          <!-- ============================================ -->
          <!-- 2. 设置侧边栏 - [编辑模式] 才显示 -->
          <!-- [只读模式] 完全隐藏 -->
          <!-- ============================================ -->
      </div>
    </template>
    
    <!-- 文档素材弹窗 -->
    <DocumentMaterialsModal
      :visible="showDocumentMaterials"
      :document-id="props.currentSection?.id || ''"
      :knowledge-base-id="knowledgeBaseId"
      @update:visible="showDocumentMaterials = $event"
    />

    <!-- 关联自媒体弹窗 -->
    <DocumentSelfMediaModal
      :visible="showSelfMediaModal"
      :document-id="props.currentSection?.id || ''"
      :document-title="props.currentSection?.title || '无标题文档'"
      @update:visible="showSelfMediaModal = $event"
    />

    <!-- 多平台导出弹窗 -->
    <PlatformExportModal
      v-model:visible="showExportModal"
      :html="currentDocumentHtml"
      :wechat-themes="customWechatThemes"
      :default-wechat-theme-id="defaultWechatThemeId"
      @wechat:add-theme="handleAddTheme"
      @wechat:save-theme="handleSaveTheme"
      @wechat:delete-theme="handleDeleteTheme"
      @wechat:rename-theme="handleRenameTheme"
      @wechat:copy="handleWechatCopyResult"
      @wechat:set-default-theme="handleSetDefaultTheme"
      @xiaohongshu:copy="handleXiaohongshuCopyResult"
    />

    <!-- 文档导出弹窗 -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showDocumentExportModal" class="export-modal-overlay" @click.self="showDocumentExportModal = false">
          <div class="export-modal">
            <div class="export-modal-header">
              <h3>导出文档</h3>
              <button @click="showDocumentExportModal = false" class="export-close-btn">
                <X :size="20" />
              </button>
            </div>
            <div class="export-modal-body">
              <p class="export-description">选择导出格式</p>
              <div class="export-options">
                <button class="export-option-btn" @click="exportAsFormat('text')">
                  <FileText :size="20" />
                  <span>纯文本</span>
                </button>
                <button class="export-option-btn" @click="exportAsFormat('markdown')">
                  <FileText :size="20" />
                  <span>Markdown</span>
                </button>
                <button class="export-option-btn" @click="exportAsFormat('json')">
                  <FileText :size="20" />
                  <span>JSON</span>
                </button>
                <button class="export-option-btn" @click="exportAsFormat('html')">
                  <FileText :size="20" />
                  <span>HTML</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- 封面全屏预览 -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showCoverPreview" class="cover-preview-overlay" @click="showCoverPreview = false">
          <img :src="currentCover" alt="Cover Preview" class="cover-preview-img" @click.stop />
          <button class="cover-preview-close" @click="showCoverPreview = false">
            <X :size="24" />
          </button>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed, onMounted, onUnmounted, nextTick } from 'vue';
import { X, Pin, PinOff, MoreHorizontal, Coffee, PanelTop, Upload, Trash2, Maximize2, Cloud, CloudCheck, FileText, UploadCloud, Info, Tag as TagIcon, Clock, Calendar, Type, Aperture, Download, FileBraces, Flower, ChevronDown, Share2 } from 'lucide-vue-next';
import DocumentEditor from './DocumentEditor.vue';
import VisibilitySettings from '@/core/components/visibility/VisibilitySettings.vue';
import DocumentInteractionBar from '@/core/components/document/DocumentInteractionBar.vue';
import DocumentCommentSection from '@/core/components/document/DocumentCommentSection.vue';
import PlatformExportModal from '@/core/components/platform-export/PlatformExportModal.vue';
import DocumentCoverUploader from './DocumentCoverUploader.vue';
import DocumentMaterialsModal from './DocumentMaterialsModal.vue';
import DocumentSelfMediaModal from './DocumentSelfMediaModal.vue';
import TagInput, { type Tag } from '@/core/components/common/TagInput.vue';
import { useUploadImagesToCloud } from './useUploadImagesToCloud';
import { successMessage, errorMessage } from '@/core/utils/messageUtils';
import { saveDocumentAPI } from '@/api/trajectory/document/documentApi'; // 用于独立保存封面
import { getRelationTagsAPI, addRelationTagAPI, removeRelationTagAPI } from '@/api/trajectory/tag/tagRelationApi';
import { ModuleType } from '@/core/enums/common/ModuleType';
import { DOCUMENT_STATUS_OPTIONS } from '@/api/trajectory/document/documentData';
import dayjs from 'dayjs';
import {
  getWechatThemeListAPI,
  createWechatThemeAPI,
  updateWechatThemeAPI,
  deleteWechatThemeAPI,
  setDefaultWechatThemeAPI
} from '@/api/trajectory/wechat/wechatThemeApi';
import type { WechatTheme } from '@/api/trajectory/wechat/wechatThemeData';

// 属性和事件
const props = defineProps({
  currentSection: {
    type: Object,
    default: null
  },
  // [只读模式] 用于知识库等只允许浏览的场景
  readonly: {
    type: Boolean,
    default: false
  },
  knowledgeBaseId: {
    type: String,
    required: true
  }
});

const emit = defineEmits(['update:title', 'update:status']);

// 编辑器引用
const documentEditorRef = ref(null);

// ============================================
// [只读模式] 评论区相关
// ============================================
const commentSectionRef = ref(null);
const documentAuthor = ref('');
const documentPublishTime = ref(null);
const documentViewCount = ref(0);

// 评论区事件处理
const handleDocumentLike = (liked) => {
  console.log('Document liked:', liked);
  // TODO: 调用 API 更新点赞状态
};

const handleDocumentFavorite = (favorited) => {
  console.log('Document favorited:', favorited);
  // TODO: 调用 API 更新收藏状态
};

const handleDocumentShare = () => {
  console.log('Share document');
  // TODO: 实现分享功能
};

const handleCommentSubmit = (content) => {
  console.log('Comment submitted:', content);
  // TODO: 调用 API 提交评论
};

const handleCommentLike = (liked) => {
  console.log('Comment liked:', liked);
};

// ============================================
// State: Outline Logic
// ============================================
const outline = ref([]);
const activeHeadingIndex = ref(-1); // 当前高亮的标题索引
const scrollContainerRef = ref(null); // 主滚动容器引用
let isManualScrolling = false; // 标记是否正在手动点击滚动

// Pinned & Hover State
const isOutlinePinned = ref(false); // 默认不固定 (用户要求)
const isOutlineHovered = ref(false);

const handleOutlineLeave = () => {
   isOutlineHovered.value = false;
};

const showOutline = () => {
   isOutlineHovered.value = true;
};

const toggleOutlinePin = () => {
   isOutlinePinned.value = !isOutlinePinned.value;
   localStorage.setItem('outline-pinned', isOutlinePinned.value);
};

// 监听 DocumentEditor 传来的激活标题变化 (由 IntersectionObserver 驱动)
const handleActiveHeadingChange = (index) => {
  // 如果正在手动滚动，忽略 IntersectionObserver 的更新
  if (isManualScrolling) return;
  activeHeadingIndex.value = index;
};

// 点击大纲项，跳转
const scrollToHeading = (item, index) => {
  if (index >= 0) {
    activeHeadingIndex.value = index; // 立即让UI高亮
    isManualScrolling = true; // 标记开始手动滚动

    if (documentEditorRef.value && item.id) {
      documentEditorRef.value.scrollToHeading(item.id);
    }

    // 滚动完成后恢复自动更新
    setTimeout(() => {
      isManualScrolling = false;
    }, 1000);
  }
};

// 处理主容器滚动
let lastScrollTime = 0;
const handleScroll = (e) => {
  // 如果正在手动滚动，忽略自动更新
  if (isManualScrolling) return;

  const now = Date.now();
  // Simple throttle (e.g. every 100ms) to avoid performance issues
  if (now - lastScrollTime < 100) return;
  lastScrollTime = now;

  const container = e.target;
  if (!outline.value || outline.value.length === 0) return;

  // 简单的“寻找最近标题”算法
  // 我们定义一个“阅读线”，比如容器顶部向下 100px-150px
  const readingLine = 150; 
  // 容器相对于视口的位置 (因为 getBoundingClientRect 是相对于视口的)
  const containerRect = container.getBoundingClientRect();
  
  // 寻找第一个在阅读线 *下方* 的标题，那么它 *上面* 的那个就是当前激活的
  // 或者：寻找所有在阅读线 *上方* 的标题中，最靠下的那个
  
  let currentActive = -1;
  
  for (let i = 0; i < outline.value.length; i++) {
    const item = outline.value[i];
    if (!item.id) continue;
    
    const element = document.getElementById(item.id);
    if (element) {
      const rect = element.getBoundingClientRect();
      // 计算元素相对于容器顶部的距离 (rect.top 是相对于视口, containerRect.top 也是)
      // relativeTop = rect.top - containerRect.top;
      // if relativeTop < readingLine => 说明标题已经滚到了阅读线上面 (或者刚到)
      
      // 我们想要找到最后一个 "rect.top <= containerRect.top + readingLine" 的元素
      // 即：已经滚过（或位于）阅读位置的最后一个标题
      if (rect.top <= containerRect.top + readingLine) {
        currentActive = i;
      } else {
        // 因为标题是按顺序排列的，一旦遇到一个在阅读线下面的，后面的肯定也在下面
        break;
      }
    }
  }
  
  if (currentActive !== -1 && currentActive !== activeHeadingIndex.value) {
    activeHeadingIndex.value = currentActive;
  }
};


// ============================================
// State: More Menu (Dropdown)
// ============================================
const showMoreMenu = ref(false);
const moreMenuRef = ref<HTMLElement | null>(null);
const showDocumentExportModal = ref(false);

const toggleMoreMenu = () => {
  showMoreMenu.value = !showMoreMenu.value;
};

// 点击外部关闭下拉菜单
const handleClickOutside = (event: MouseEvent) => {
  if (moreMenuRef.value && !moreMenuRef.value.contains(event.target as Node)) {
    showMoreMenu.value = false;
  }
};

// 平台分享
const handlePlatformShare = () => {
  showMoreMenu.value = false;
  openExportModal();
};

// 导出文档
const handleExport = () => {
  showMoreMenu.value = false;
  showDocumentExportModal.value = true;
};

// 上传图片到云端
const handleUploadToCloud = async () => {
  showMoreMenu.value = false;
  await uploadImagesToCloud();
};

// 导出为不同格式
const exportAsFormat = async (format: 'text' | 'markdown' | 'json' | 'html') => {
  if (!documentEditorRef.value || !props.currentSection) {
    errorMessage('无法获取文档内容');
    return;
  }

  try {
    let content = '';
    let filename = '';
    let mimeType = '';

    const title = props.currentSection.title || '无标题文档';
    const html = documentEditorRef.value.getHTML() || '';

    switch (format) {
      case 'text':
        // 纯文本：移除所有 HTML 标签
        content = html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
        filename = `${title}.txt`;
        mimeType = 'text/plain';
        break;

      case 'markdown':
        // Markdown：使用编辑器的 Markdown 导出功能
        content = documentEditorRef.value.getMarkdown?.() || html.replace(/<[^>]*>/g, '');
        filename = `${title}.md`;
        mimeType = 'text/markdown';
        break;

      case 'json':
        // JSON：导出文档的完整数据
        const jsonData = {
          id: props.currentSection.id,
          title: title,
          content: html,
          cover: currentCover.value,
          summary: documentSummary.value,
          tags: documentTags.value,
          wordCount: documentWordCount.value,
          createTime: documentCreateTime.value,
          updateTime: documentUpdateTime.value,
          exportTime: new Date().toISOString()
        };
        content = JSON.stringify(jsonData, null, 2);
        filename = `${title}.json`;
        mimeType = 'application/json';
        break;

      case 'html':
        // HTML：完整的 HTML 文档
        content = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; line-height: 1.6; color: #333; }
    h1, h2, h3 { margin-top: 24px; margin-bottom: 16px; font-weight: 600; }
    h1 { font-size: 2em; border-bottom: 1px solid #eee; padding-bottom: 8px; }
    h2 { font-size: 1.5em; }
    h3 { font-size: 1.25em; }
    p { margin: 12px 0; }
    code { background: #f6f8fa; padding: 2px 6px; border-radius: 3px; font-family: monospace; }
    pre { background: #f6f8fa; padding: 16px; border-radius: 6px; overflow-x: auto; }
    blockquote { border-left: 4px solid #ddd; margin: 16px 0; padding: 8px 16px; color: #666; }
    img { max-width: 100%; height: auto; border-radius: 8px; }
  </style>
</head>
<body>
  <h1>${title}</h1>
  ${html}
</body>
</html>`;
        filename = `${title}.html`;
        mimeType = 'text/html';
        break;
    }

    // 创建 Blob 并下载
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    successMessage(`已导出为 ${format.toUpperCase()}`);
    showDocumentExportModal.value = false;
  } catch (error) {
    console.error('导出失败:', error);
    errorMessage('导出失败');
  }
};

// 可见性设置
const visibilityRef = ref(null);

const handleVisibilitySaved = () => {
   console.log('✅ 文档可见性设置已保存');
};

// ============================================
// State: Document Data
// ============================================
const editableTitle = ref('');
const localContent = ref('');
const currentCover = ref(''); // 本地状态：封面
const documentStatus = ref(''); // 本地状态：状态
const documentSummary = ref(''); // 本地状态：摘要
const documentTags = ref<Tag[]>([]); // 本地状态：标签
const documentWordCount = ref<number>(0); // 本地状态：字数
const documentCreateTime = ref<Date | string>(''); // 本地状态：创建时间
const documentUpdateTime = ref<Date | string>(''); // 本地状态：更新时间
const showPropertiesPanel = ref(false); // 属性面板是否展示（默认隐藏）
const showDocumentMaterials = ref(false); // 文档素材弹窗
const isSummaryFocused = ref(false); // 摘要是否聚焦
const summaryTextareaRef = ref<HTMLTextAreaElement | null>(null);
let summarySaveTimer: ReturnType<typeof setTimeout> | null = null;
const saveStatus = ref({ text: '已保存', color: 'var(--color-lian-ti)' });

const isPublic = ref(false);
const tags = ref<Tag[]>([]);
const isLoadingData = ref(false);
const isDarkTheme = ref(false); // TODO: 使用全局主题状态

// 摘要编辑相关
const handleSummaryInput = () => {
  // 自适应高度
  if (summaryTextareaRef.value) {
    summaryTextareaRef.value.style.height = 'auto';
    summaryTextareaRef.value.style.height = summaryTextareaRef.value.scrollHeight + 'px';
  }
  // 防抖保存
  debouncedSaveSummary();
};

const debouncedSaveSummary = () => {
  if (summarySaveTimer) clearTimeout(summarySaveTimer);
  summarySaveTimer = setTimeout(async () => {
    await saveSummary();
  }, 1500);
};

const saveSummary = async () => {
  if (!props.currentSection?.id) return;
  try {
    const response = await saveDocumentAPI({
      id: props.currentSection.id,
      summary: documentSummary.value
    });
    if (response.code === 200) {
      console.log('[Summary] 摘要已保存');
    }
  } catch (err) {
    console.error('保存摘要失败:', err);
  }
};



// 标签相关处理
const handleTagAdd = async (tag: Tag) => {
  if (!props.currentSection?.id) return;

  try {
    await addRelationTagAPI(ModuleType.DOCUMENT.value, String(props.currentSection.id), tag.id);
    console.log('✅ 标签添加成功');
  } catch (error) {
    console.error('添加标签失败:', error);
    errorMessage('添加标签失败');
  }
};

const handleTagRemove = async (tag: Tag) => {
  if (!props.currentSection?.id) return;

  try {
    await removeRelationTagAPI(ModuleType.DOCUMENT.value, String(props.currentSection.id), tag.id);
    console.log('✅ 标签移除成功');
  } catch (error) {
    console.error('移除标签失败:', error);
    errorMessage('移除标签失败');
  }
};

// 加载文档标签
const loadDocumentTags = async () => {
  if (!props.currentSection?.id) return;

  try {
    const response = await getRelationTagsAPI(ModuleType.DOCUMENT.value, String(props.currentSection.id));
    if (response.code === 200 && response.data) {
      documentTags.value = response.data.map(tag => ({
        id: tag.id,
        name: tag.name,
        color: tag.color || '#22c55e'
      }));
    }
  } catch (error) {
    console.error('加载文档标签失败:', error);
  }
};

// 日期格式化
const formatDate = (date: string | null | undefined) => {
  if (!date) return '未知';
  const d = dayjs(date);
  if (!d.isValid()) return '未知';

  const now = dayjs();
  
  // 如果是今天，显示相对时间
  if (d.isSame(now, 'day')) {
    const diffHours = now.diff(d, 'hour');
    if (diffHours < 1) {
      const diffMinutes = now.diff(d, 'minute');
      return diffMinutes <= 1 ? '刚刚' : `${diffMinutes}分钟前`;
    }
    return `${diffHours}小时前`;
  }
  
  // 昨天
  if (d.isSame(now.subtract(1, 'day'), 'day')) {
    return '昨天';
  }

  // 其他时间直接显示日期
  return d.format('YYYY年M月D日');
};

// 获取状态标签
const getStatusLabel = (status: string | null | undefined) => {
  if (!status) return '进行中';
  const option = DOCUMENT_STATUS_OPTIONS.find(opt => opt.value === status);
  return option ? option.label : '进行中';
};

// 获取状态颜色
const getStatusColor = (status: string | null | undefined) => {
  const option = DOCUMENT_STATUS_OPTIONS.find(opt => opt.value === status);
  return option?.color || '#3b82f6';
};

// 状态下拉
const showStatusDropdown = ref(false);

const handleStatusChange = async (newStatus: string) => {
  showStatusDropdown.value = false;
  if (!props.currentSection?.id) return;
  
  // 所见即所得：先更新本地状态
  const oldStatus = documentStatus.value;
  documentStatus.value = newStatus;
  
  try {
    const response = await saveDocumentAPI({
      id: props.currentSection.id,
      documentStatus: newStatus
    });
    if (response.code === 200) {
      // 同步到 props 供父组件使用
      if (props.currentSection) {
        props.currentSection.documentStatus = newStatus;
        props.currentSection.document_status = newStatus; // 兼容后端蛇形命名
      }
      // 通知父级进行状态同步（如侧边栏图标更新）
      emit('update:status', newStatus);
    } else {
      // 失败则回滚
      documentStatus.value = oldStatus;
      errorMessage('状态保存失败');
    }
  } catch (err) {
    // 失败则回滚
    documentStatus.value = oldStatus;
    console.error('保存状态失败:', err);
    errorMessage('状态保存失败');
  }
};

// 格式化字数
const formatWordCount = (count: number | null | undefined) => {
  if (!count || count === 0) return '0 字';
  if (count >= 10000) {
    return `${(count / 10000).toFixed(1)} 万字`;
  }
  return `${count.toLocaleString()} 字`;
};

// 封面相关逻辑
const showCoverUploader = ref(false);
const showCoverPreview = ref(false);

const toggleCoverUploader = () => {
  showCoverUploader.value = !showCoverUploader.value;
};

// 上传图片到云端
const { isUploading: isUploadingToCloud, uploadImages } = useUploadImagesToCloud();

const uploadImagesToCloud = async () => {
  if (documentEditorRef.value) {
    await uploadImages(documentEditorRef.value);
  }
};

const handleCoverUpdate = async (url: string) => {
  currentCover.value = url;
  
  // 独立保存封面，不通过父组件，避免触发复杂的更新逻辑
  if (!props.currentSection?.id) return;
  
  try {
    const response = await saveDocumentAPI({
      id: props.currentSection.id,
      cover: url
    });
    
    if (response.code === 200) {
      successMessage('封面已保存');
      // 保存成功后关闭上传框，让用户看到新封面效果
      showCoverUploader.value = false;
    } else {
      errorMessage('封面保存失败');
    }
  } catch (err) {
    console.error('保存封面失败:', err);
    errorMessage('封面保存失败');
  }
};

// 删除封面
const handleRemoveCover = async () => {
  if (!props.currentSection?.id) return;
  
  try {
    const response = await saveDocumentAPI({
      id: props.currentSection.id,
      cover: '' // 清空封面
    });
    
    if (response.code === 200) {
      currentCover.value = '';
      successMessage('封面已删除');
    } else {
      errorMessage('删除封面失败');
    }
  } catch (err) {
    console.error('删除封面失败:', err);
    errorMessage('删除封面失败');
  }
};

const wordCount = computed(() => {
  if (!localContent.value) return 0;
  return localContent.value.replace(/<[^>]*>/g, '').length;
});

// ============================================
// Lifecycle & Watchers
// ============================================
onMounted(() => {
   const savedPin = localStorage.getItem('outline-pinned');
   if (savedPin === 'true') {
      isOutlinePinned.value = true;
   }
   // 添加点击外部关闭下拉菜单的事件监听
   document.addEventListener('click', handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
});

watch(() => props.currentSection, (newSection, oldSection) => {
  if (!newSection) {
    editableTitle.value = '';
    localContent.value = '';
    isLoadingData.value = false;
    return;
  }
  // 切换章节时，先显示加载骨架
  // 如果是首次加载(oldSection不存在)或者ID变化了，都应该显示loading
  if (!oldSection || newSection.id !== oldSection.id) {
     isLoadingData.value = true;
     // 关闭上传框和属性面板
     showCoverUploader.value = false;
     showPropertiesPanel.value = false;
  }

  editableTitle.value = '';
  localContent.value = '';
  currentCover.value = newSection.cover || ''; // 获取封面
  documentStatus.value = newSection.document_status || newSection.documentStatus || 'IN_PROGRESS'; // 获取状态 (处理不同命名)
  documentSummary.value = ''; // 重置摘要，等待 document-loaded 事件
  documentTags.value = []; // 重置标签
  documentWordCount.value = 0; // 重置字数
  documentCreateTime.value = ''; // 重置创建时间
  documentUpdateTime.value = ''; // 重置更新时间
}, { immediate: true });

// 展示属性面板时自动聚焦 + 自适应高度
watch(showPropertiesPanel, (visible) => {
  if (visible) {
    nextTick(() => {
      if (summaryTextareaRef.value) {
        summaryTextareaRef.value.style.height = 'auto';
        summaryTextareaRef.value.style.height = summaryTextareaRef.value.scrollHeight + 'px';
      }
    });
    // 只在标签未加载时才加载（避免重复请求）
    if (documentTags.value.length === 0) {
      loadDocumentTags();
    }
  }
});

// ============================================
// Methods
// ============================================
const updateTitle = () => {
  if (editableTitle.value !== props.currentSection?.title) {
    emit('update:title', editableTitle.value);
  }
};

const handleDocumentLoaded = (data) => {
  isLoadingData.value = false;
  if (data) {
     editableTitle.value = data.title || '';
     localContent.value = data.content || '';
     // 确保从 content 获取的数据也同步了 cover (如果有)
     if (data.cover !== undefined) currentCover.value = data.cover;
     // 同步摘要
     documentSummary.value = data.summary || '';
     // 同步字数、创建时间、更新时间
     documentWordCount.value = data.wordCount || data.word_count || 0;
     documentCreateTime.value = data.createTime || data.create_time || '';
     documentUpdateTime.value = data.updateTime || data.update_time || '';
     // 同步状态
     if (data.documentStatus || data.document_status) {
       documentStatus.value = data.documentStatus || data.document_status;
     }
     // 展开后自适应高度
     nextTick(() => {
       if (summaryTextareaRef.value && documentSummary.value) {
         summaryTextareaRef.value.style.height = 'auto';
         summaryTextareaRef.value.style.height = summaryTextareaRef.value.scrollHeight + 'px';
       }
     });

     // 预加载标签，避免展开属性面板时卡顿
     loadDocumentTags();

     console.log('Doc loaded:', data.title);
  }
};

const updateTitleFromEditor = (title) => {
   editableTitle.value = title;
   emit('update:title', title);
};

// 属性面板动画完成后的回调
const onPanelAfterEnter = () => {
  // 动画完成后调整 textarea 高度
  nextTick(() => {
    if (summaryTextareaRef.value && documentSummary.value) {
      summaryTextareaRef.value.style.height = 'auto';
      summaryTextareaRef.value.style.height = summaryTextareaRef.value.scrollHeight + 'px';
    }
  });
};

const handleSaveStatus = (s) => saveStatus.value = s;
const handleOutlineUpdate = (d) => outline.value = d || [];

const togglePublic = () => isPublic.value = !isPublic.value;
const toggleComments = () => allowComments.value = !allowComments.value;
const addTag = () => {
   if(newTag.value.trim()){
      tags.value.push(newTag.value.trim());
      newTag.value = '';
   }
};
const removeTag = (i) => tags.value.splice(i, 1);

// ============================================
// 微信公众号导出
// ============================================
const showExportModal = ref(false);
const showSelfMediaModal = ref(false);
const currentDocumentHtml = ref('');
const customWechatThemes = ref<WechatTheme[]>([]);
const isLoadingThemes = ref(false);

// 从后端加载自定义样式
const loadCustomThemes = async () => {
  try {
    isLoadingThemes.value = true;
    const res = await getWechatThemeListAPI();
    if (res.code === 200 && res.data) {
      customWechatThemes.value = res.data;
      // 找到默认样式
      const defaultTheme = res.data.find(t => t.isDefault);
      if (defaultTheme && defaultTheme.id) {
        defaultWechatThemeId.value = defaultTheme.id;
      }
    }
  } catch (e) {
    console.error('加载自定义样式失败:', e);
    customWechatThemes.value = [];
  } finally {
    isLoadingThemes.value = false;
  }
};

// 打开多平台导出弹窗
const openExportModal = async () => {
  if (documentEditorRef.value) {
    let html = documentEditorRef.value.getHTML() || '';
    
    // 如果有封面，添加到最前面，适配微信公众号样式
    if (currentCover.value) {
      const coverHtml = `<img src="${currentCover.value}" style="width: 100%; border-radius: 6px; margin-bottom: 24px; display: block;" alt="Cover" /><br/>`;
      html = coverHtml + html;
    }
    
    currentDocumentHtml.value = html;
  }
  // 先打开弹窗，样式在后台加载（失败不影响使用内置样式）
  showExportModal.value = true;
  loadCustomThemes(); // 不 await，后台加载
};

// 新增样式
const handleAddTheme = async () => {
  const defaultCss = `
.wechat-content { font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC", sans-serif; padding: 16px; background: #fff; color: #333; font-size: 16px; line-height: 1.8; }
h1 { color: #1a1a1a; font-size: 22px; font-weight: bold; margin: 24px 0 16px 0; }
h2 { color: #333; font-size: 18px; font-weight: bold; margin: 20px 0 12px 0; }
p { margin: 12px 0; }
strong { color: #1a1a1a; }
a { color: #576b95; text-decoration: none; }
blockquote { margin: 16px 0; padding: 12px 16px; border-left: 4px solid #ddd; background: #f7f7f7; color: #666; }
pre { background: #f6f8fa; padding: 16px; border-radius: 6px; overflow-x: auto; }
code { font-family: Consolas, Monaco, monospace; }
img { max-width: 100%; border-radius: 8px; }
`.trim();

  try {
    const res = await createWechatThemeAPI({
      name: `我的样式 ${customWechatThemes.value.length + 1}`,
      css: defaultCss,
      isDefault: false
    });
    if (res.code === 200 && res.data) {
      customWechatThemes.value.push(res.data);
    }
  } catch (e) {
    console.error('创建样式失败:', e);
    errorMessage('创建样式失败', { container: 'body', zIndex: 10000 });
  }
};

// 保存样式（更新已有样式）
const handleSaveTheme = async (theme: WechatTheme) => {
  try {
    const res = await updateWechatThemeAPI({
      id: theme.id,
      name: theme.name,
      css: theme.css,
      code: theme.code
    });
    if (res.code === 200 && res.data) {
      const index = customWechatThemes.value.findIndex(t => t.id === theme.id);
      if (index !== -1) {
        customWechatThemes.value[index] = res.data;
      }
      successMessage('样式保存成功', { container: 'body', zIndex: 10000 });
    }
  } catch (e) {
    console.error('保存样式失败:', e);
    errorMessage('保存样式失败', { container: 'body', zIndex: 10000 });
  }
};

// 删除样式
const handleDeleteTheme = async (themeId: string) => {
  try {
    const res = await deleteWechatThemeAPI(themeId);
    if (res.code === 200) {
      const index = customWechatThemes.value.findIndex(t => t.id === themeId);
      if (index !== -1) {
        customWechatThemes.value.splice(index, 1);
      }
      successMessage('样式已删除', { container: 'body', zIndex: 10000 });
    }
  } catch (e) {
    console.error('删除样式失败:', e);
    errorMessage('删除样式失败', { container: 'body', zIndex: 10000 });
  }
};

// 重命名样式
const handleRenameTheme = async (themeId: string, newName: string) => {
  try {
    const theme = customWechatThemes.value.find(t => t.id === themeId);
    if (theme) {
      const res = await updateWechatThemeAPI({
        id: themeId,
        name: newName
      });
      if (res.code === 200 && res.data) {
        const index = customWechatThemes.value.findIndex(t => t.id === themeId);
        if (index !== -1) {
          customWechatThemes.value[index] = res.data;
        }
      }
    }
  } catch (e) {
    console.error('重命名样式失败:', e);
  }
};

// 设为默认样式
const defaultWechatThemeId = ref('original');

const handleSetDefaultTheme = async (themeId: string) => {
  try {
    const res = await setDefaultWechatThemeAPI(themeId);
    if (res.code === 200) {
      defaultWechatThemeId.value = themeId;
      successMessage('已设为默认样式', { container: 'body', zIndex: 10000 });
    }
  } catch (e) {
    console.error('设置默认样式失败:', e);
    errorMessage('设置默认样式失败', { container: 'body', zIndex: 10000 });
  }
};

// 处理微信复制结果
const handleWechatCopyResult = (result: { success: boolean; message?: string }) => {
  if (result.success) {
    successMessage('微信导出成功', { container: 'body', zIndex: 10000 });
  } else {
    errorMessage('微信导出失败: ' + (result.message || ''), { container: 'body', zIndex: 10000 });
  }
};

// 处理小红书复制结果
const handleXiaohongshuCopyResult = (result: { success: boolean; message?: string }) => {
  if (result.success) {
    successMessage('小红书导出成功', { container: 'body', zIndex: 10000 });
  } else {
    errorMessage('小红书导出失败: ' + (result.message || ''), { container: 'body', zIndex: 10000 });
  }
};

// 组件挂载时加载自定义样式
onMounted(() => {
  loadCustomThemes();
});

// 直接设置编辑器内容（用于替换功能）
const setContent = (contentJson: any) => {
  if (documentEditorRef.value?.replaceContent) {
    // 使用 replaceContent 方法，会触发标题更新、大纲刷新、自动保存
    documentEditorRef.value.replaceContent(contentJson);
  }
};

// 保存文档方法（供父组件调用）
const saveDocument = async () => {
  if (documentEditorRef.value?.performSave) {
    await documentEditorRef.value.performSave();
  }
};

// 暴露给父组件的方法
defineExpose({
  setContent,
  saveDocument
});

</script>

<style scoped>
.content-viewer {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  background-color: var(--color-bg-primary);
  position: relative;
  overflow: hidden;
}

.empty-state {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--color-bg-primary);
}

.empty-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 300px;
  text-align: center;
}

.empty-icon-circle {
  width: 80px;
  height: 80px;
  background-color: var(--color-bg-secondary);
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px; /* 减小间距 */
  transition: transform 0.3s ease, background-color 0.3s ease;
}

/* 添加浮动动画 */
@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}

.empty-content.emotional .empty-icon-circle.bored {
  background-color: transparent;
  animation: float 3s ease-in-out infinite; /* 应用浮动动画 */
}

/* 移除之前的 hover transform，避免冲突或叠加，或者保留但调整 */
.empty-state:hover .empty-icon-circle {
  background-color: var(--color-bg-tertiary);
}

.empty-icon { 
  width: 40px; 
  height: 40px; 
  color: var(--color-text-secondary);
  opacity: 0.8; 
}

.empty-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: 12px;
}

.empty-description {
  font-size: 1rem;
  color: var(--color-text-secondary);
  line-height: 1.6;
  margin-bottom: 4px;
}

.empty-content.emotional .empty-icon-circle.bored {
  background-color: transparent;
}

.empty-content.emotional .empty-icon {
  width: 64px;
  height: 64px;
  color: var(--color-lian-ji);
  opacity: 0.7;
}

.empty-sub-description {
  font-size: 0.85rem;
  color: var(--color-text-tertiary);
}

.empty-title.kaomoji {
  font-size: 2rem;
  font-family: "Arial", sans-serif;
  margin: 16px 0;
  color: var(--color-text-primary);
  font-weight: normal;
}

/* Layout */
.main-content {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.top-toolbar {
  height: 56px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1.5rem;
  /* border-bottom: 1px solid var(--color-border); */
  background: var(--color-bg-primary);
}

.toolbar-left, .toolbar-right { display: flex; align-items: center; gap: 1rem; }
.chapter-info { display: flex; align-items: center; gap: 0.8rem; }
.chapter-title { font-weight: 600; }

.status-icon-wrapper {
  display: inline-flex;
  align-items: center;
  cursor: pointer;
}

.status-icon {
  color: var(--color-text-secondary);
  flex-shrink: 0;
}

.status-icon.saving {
  opacity: 0.6;
}

.tool-btn, .toggle-sidebar-btn {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.4rem 0.6rem;
  border: 1px solid transparent;
  background: transparent;
  border-radius: 4px;
  font-size: 0.85rem;
  color: var(--color-text-secondary);
  cursor: pointer;
}
.tool-btn:hover, .toggle-sidebar-btn:hover { background: var(--color-bg-secondary); }
.toggle-sidebar-btn.active { background: var(--color-bg-secondary); color: var(--color-primary); }
.btn-icon { width: 1rem; height: 1rem; }

/* 更多菜单容器 */
.more-menu-wrapper {
  position: relative;
}

/* 下拉菜单 */
.more-dropdown-menu {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  min-width: 180px;
  background: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  padding: 4px;
  z-index: 1000;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px 12px;
  border: none;
  background: transparent;
  border-radius: 4px;
  font-size: 0.875rem;
  color: var(--color-text-primary);
  cursor: pointer;
  transition: background-color 0.2s;
  text-align: left;
}

.menu-item:hover:not(:disabled) {
  background: var(--color-bg-secondary);
}

.menu-item:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.menu-icon {
  flex-shrink: 0;
  color: var(--color-text-secondary);
}

/* 下拉菜单动画 */
.dropdown-enter-active,
.dropdown-leave-active {
  transition: opacity 0.2s, transform 0.2s;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

/* ============================================ */
/* New Unified Layout Styles */
/* ============================================ */

/* Old styles overrides/replacements */
.editor-layout {
  display: none !important; /* Deprecated class */
}

/* 主滚动容器 */
.content-scroll-area {
  flex: 1;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  position: relative;
  display: flex;
  flex-direction: column;
}

/* 封面 Full Width */
.document-cover-banner.full-width {
  width: 100%;
  position: relative;
  /* 封面高度自适应，但通常我们希望它有点限制或者保持比例 */
  min-height: 200px;
  max-height: 400px;
  overflow: hidden;
  flex-shrink: 0;
}

.cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  /* 我们可以给它设个固定高度或者让它自然撑开，这里设个默认高度范围更安全 */
  height: 300px; 
}

/* 封面操作按钮 */
.cover-actions-overlay {
  position: absolute;
  bottom: 20px;
  right: 20px;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  padding: 6px;
  border-radius: 6px;
  display: flex;
  gap: 8px;
  opacity: 0;
  transition: opacity 0.2s;
}

.document-cover-banner:hover .cover-actions-overlay {
  opacity: 1;
}

/* 正文 Flex 布局 */
.content-body-flex {
  display: flex;
  flex: 1;
  width: 100%;
  /* max-width: 1400px;  <-- Remove this to allow full width for outline */
  /* margin: 0 auto;     <-- Remove this */
  position: relative;
  /* padding-top: 32px;  <-- Remove top padding from flex container to allow valid sticky calculation */
}

/* 左侧编辑器区域 */
.editor-area {
  flex: 1;
  /* Make sure editor content is centered but the area fills the space */
  display: flex;
  justify-content: center; /* Center the inner editor */
  min-width: 0; /* Prevent flex overflow */
}

/* The actual editor component needs a max-width to look good */
.main-editor {
  width: 100%;
  max-width: 850px; /* Or whatever standard width is preferred */
  margin: 0 auto; /* Ensure it stays centered */
}


/* 移动端适配 */
@media (max-width: 768px) {
  .editor-area {
    padding-left: 20px;
    padding-right: 20px;
  }
}

/* 右侧大纲栏容器 (Sticky Wrapper) */
.outline-sidebar-wrapper {
  position: sticky; /* 关键：改为 Sticky */
  top: 0; /* 距离视口顶部 0 (或者留点间距) */
  align-self: flex-start; /* 关键：防止被 Flex 拉伸高度，只占据自身内容高度 */
  
  display: flex;
  flex-direction: column;
  height: auto;
  max-height: 100vh; /* 限制最大高度为视口高度 */
  
  /* 默认占用宽度为0 (悬浮模式) */
  width: 24px; 
  flex-shrink: 0;
  transition: width 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  z-index: 50;
  /* 允许浮动面板溢出 */
  overflow: visible; 
}

/* 移动端适配 */
@media (max-width: 1100px) {
  .outline-sidebar-wrapper.is-pinned {
    /* 可以在这里选择强制覆盖样式 */
  }
}

/* 固定模式：占用真实宽度 */
.outline-sidebar-wrapper.is-pinned {
  width: 260px;
}

/* 
  Trigger Strip (Mini Map)
  - 位于 wrapper 内，作为普通流元素 (因为 wrapper 已经是 sticky 了)
*/
.outline-strip-trigger {
  position: relative;
  width: 100%;

  display: flex;
  justify-content: center;
  padding-top: 16px;
  padding-bottom: 20px;
  z-index: 51;
}

/* Mini Map Lines */
.mini-map-container {
  display: flex;
  flex-direction: column;
  gap: 8px; /* 稍微缩减间距，让线条更紧凑一些 */
  align-items: flex-end; /* 右对齐 */
  width: 100%;
  padding-right: 6px; /* 增加一点右边距 */
}

.mini-line {
  height: 3px;
  background-color: #999999; /* Explicit darker grey for better visibility */
  border-radius: 3px;
  transition: all 0.2s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  cursor: pointer;
  opacity: 0.6; /* Slightly opaque to blend but distinct */
}

.mini-line:hover {
  background-color: var(--color-text-secondary);
  width: 24px !important;
  opacity: 1;
}

.mini-line.active {
  background-color: #000000; /* Revert to Black as requested */
  opacity: 1;
  width: 24px !important;
  box-shadow: none; /* Remove glow if user wants simple black */
}

/* 针对不同层级，增加基础长度 */
.level-1 { width: 20px; margin-right: 0; }
.level-2 { width: 16px; margin-right: 2px; }
.level-3 { width: 12px; margin-right: 4px; }
.level-4 { width: 8px; margin-right: 6px; }


/* 
  Outline Panel Container (The Box)
*/
.outline-panel-container {
  /* 基础样式 */
  background: var(--color-bg-primary);

  /*
     注意：Pinned 模式下，它应该撑满 Wrapper 的高度 (但 Wrapper 是 auto height?)
     实际上，Pinned 模式下，Panel 是 Wrapper 的主要内容。Wrapper 高度 = Panel 高度。
     Panel 内部会有 max-height: 100vh - offset.
  */
  display: flex;
  flex-direction: column;

  /* 默认隐藏 (Floating State) */
  position: absolute;
  top: 0;
  right: 16px; /* 与右边保持距离 */
  width: 260px;
  opacity: 0;
  pointer-events: none;
  transform: translateX(20px);
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  box-shadow: -4px 0 16px rgba(0,0,0,0.05);
  border-radius: 12px; /* 添加圆角 */

  /*
     Floating Panel 也需要限制高度，否则无法滚动
     Wrapper 虽然 sticky, 但 overflow visible.
     Panel 自身必须负责滚动.
  */
  max-height: 100vh;
}

/* 浮动模式下可见 */
.outline-panel-container.is-floating.is-visible {
  opacity: 1;
  pointer-events: auto;
  transform: translateX(0);
  border: 1px solid var(--color-border); /* 悬浮时显示边框 */
}

/* 固定模式下 */
.outline-panel-container:not(.is-floating) {
  position: relative;
  width: 100%;
  opacity: 1;
  pointer-events: auto;
  transform: none;
  box-shadow: none;
  border-left: none;
  max-height: 100vh; /* 同样限制高度 */
  border-radius: 12px; /* 固定模式下也保持圆角 */
}

/* Sticky Inner (Real content wrapper) */
/* 现在 wrapper 已经 sticky 了，这里主要负责内部滚动 */
.outline-sticky-inner {
  /* position: sticky;  <-- 移除 */
  /* top: 32px;  <-- 移除 */
  
  /* 
     计算最大高度，减去 Top Toolbar 的高度 和 Padding 
     Wrapper Top 0.
     如果 Top Toolbar 是 56px, 视口剩余区域...
     其实简单点：wrapper sticky top 0, max-height 100vh.
     inner height 100% of wrapper?
  */
  max-height: calc(100vh - 40px); /* 留点余地 */
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  padding-right: 16px; 
  padding-left: 16px;
  padding-top: 16px; /* 顶部间距 */
}


/* 大纲内部样式复用 (保持之前设计) */
.outline-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 12px;
  margin-bottom: 8px;
  border-bottom: 1px solid var(--color-border);
  font-weight: 600;
  color: var(--color-text-tertiary);
  font-size: 0.85rem;
  margin-top: 0; /* Reset */
  padding-top: 4px; 
}
.outline-header-title { font-size: 0.85rem; }

.pin-btn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  color: var(--color-text-tertiary);
  display: flex;
  align-items: center;
  justify-content: center;
}
.pin-btn:hover { background: var(--color-bg-secondary); color: var(--color-text-primary); }
.pin-icon { width: 0.9rem; height: 0.9rem; }


.outline-content {
  flex: 1;
}

.outline-item {
  padding: 6px 12px;
  margin-bottom: 2px;
  border-radius: 4px;
  cursor: pointer;
  color: var(--color-text-secondary);
  font-size: 0.9rem;
  transition: all 0.2s;
  line-height: 1.5;
}

.outline-item:hover {
  background-color: var(--color-bg-secondary);
  color: var(--color-text-primary);
}

.outline-item.active {
  background-color: var(--color-bg-secondary);
  color: var(--color-primary);
  font-weight: 500;
}

.outline-item-inner {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 缩进层级 */
.outline-level-1 { padding-left: 0; font-weight: 500;} 
.outline-level-2 { padding-left: 12px; font-size: 0.85rem; }
.outline-level-3 { padding-left: 24px; font-size: 0.85rem; }
.outline-level-4 { padding-left: 36px; }

/* 
  隐藏旧的 outline-sidebar-col 样式
  (因为我们刚刚重写了 outline-sidebar-wrapper 来替代它)
  如果之前有残留，在这里覆盖掉或确保不冲突
*/
.outline-sidebar-col {
  display: none !important; 
}

.outline-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100px;
  color: var(--color-text-tertiary);
  font-size: 0.85rem;
}



/* 骨架屏样式 (与 BookDetailPage 保持一致) */
.content-loading-skeleton {
  width: 100%;
  height: 100%;
  overflow-y: auto;
  background-color: var(--color-bg-primary);
  animation: fade-in 0.3s ease;
}

.skeleton-wrapper {
  max-width: 900px; /* 与编辑器宽度一致 */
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
.dark-theme .skeleton-title,
.dark-theme .skeleton-meta,
.dark-theme .skeleton-line {
  background-color: #333;
}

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

/* ============================================
   微信公众号导出样式
   ============================================ */
.wechat-export-group {
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--color-border);
}

.wechat-export-group label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.wechat-export-group .label-icon {
  width: 1rem;
  height: 1rem;
  color: var(--color-text-secondary);
}

.wechat-theme-select {
  margin: 0.75rem 0;
}

.form-select {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
  font-size: 0.875rem;
  cursor: pointer;
  transition: border-color 0.2s;
}

.form-select:hover {
  border-color: var(--color-text-tertiary);
}

.form-select:focus {
  outline: none;
  border-color: var(--color-primary);
}

.wechat-copy-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.625rem 1rem;
  background: var(--color-lian-ti);
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s, opacity 0.2s;
}

.wechat-copy-btn:hover:not(:disabled) {
  background: var(--color-lian-ji);
}

.wechat-copy-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.wechat-copy-btn .btn-icon {
  width: 1rem;
  height: 1rem;
}

.wechat-hint {
  margin-top: 0.5rem;
  font-size: 0.75rem;
  color: var(--color-text-tertiary);
  text-align: center;
}

/* Document Cover Styles */
.document-cover-banner {
  width: 100%;
  position: relative;
  margin-bottom: 1rem;
  /* Ensure it touches the edges if the parent has no padding, 
     but DocumentEditor might behave differently. 
     If we want it full width of the viewport/container:
  */
}

.cover-img {
  width: 100%;
  height: auto;
  max-height: 240px;
  object-fit: cover;
  display: block;
  border-radius: 0; /* Direct user request: straight corners */
}

/* 封面操作按钮悬浮层 */
.cover-actions-overlay {
  position: absolute;
  top: 12px;
  right: 12px;
  left: auto;
  bottom: auto;
  background: transparent;
  display: flex;
  align-items: center;
  gap: 8px;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.document-cover-banner:hover .cover-actions-overlay {
  opacity: 1;
}

.cover-action-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border-radius: 6px;
  border: none;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.15s;
  backdrop-filter: blur(4px);
}

.cover-action-btn:hover {
  background: rgba(0, 0, 0, 0.8);
}

.cover-action-btn.danger {
  background: rgba(220, 38, 38, 0.8);
}

.cover-action-btn.danger:hover {
  background: rgba(185, 28, 28, 0.9);
}

/* 封面全屏预览 */
.cover-preview-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  cursor: pointer;
}

.cover-preview-img {
  max-width: 90vw;
  max-height: 90vh;
  object-fit: contain;
  border-radius: 4px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  cursor: default;
}

.cover-preview-close {
  position: absolute;
  top: 20px;
  right: 20px;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.2s;
}

.cover-preview-close:hover {
  background: rgba(255, 255, 255, 0.25);
}

/* 文档导出弹窗 */
.export-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.export-modal {
  background: var(--color-bg-primary);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  width: 90%;
  max-width: 480px;
  overflow: hidden;
}

.export-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid var(--color-border);
}

.export-modal-header h3 {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--color-text-primary);
}

.export-close-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  border-radius: 6px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: background-color 0.2s;
}

.export-close-btn:hover {
  background: var(--color-bg-secondary);
}

.export-modal-body {
  padding: 24px;
}

.export-description {
  margin: 0 0 16px 0;
  font-size: 0.875rem;
  color: var(--color-text-secondary);
}

.export-options {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.export-option-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 20px;
  border: 1px solid var(--color-border);
  background: var(--color-bg-primary);
  border-radius: 8px;
  color: var(--color-text-primary);
  cursor: pointer;
  transition: all 0.2s;
}

.export-option-btn:hover {
  border-color: var(--color-primary);
  background: var(--color-bg-secondary);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.export-option-btn span {
  font-size: 0.875rem;
  font-weight: 500;
}


/* 淡入淡出动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* ============================================
   属性面板样式
   ============================================ */
.document-properties-panel {
  max-width: 850px;
  width: 100%;
  margin: 0 auto;
  padding: 16px 60px;
  box-sizing: border-box;
  background: transparent;
  border-radius: 8px;
  transform-origin: top center;
  will-change: transform, opacity;
}

/* 属性面板展开/收起动画 - 使用 GPU 加速 */
.panel-expand-enter-active {
  transition: opacity 0.25s ease-out, transform 0.25s ease-out;
}

.panel-expand-leave-active {
  transition: none;
}

.panel-expand-enter-from {
  opacity: 0;
  transform: translateY(-8px) scaleY(0.95);
}

.panel-expand-enter-to {
  opacity: 1;
  transform: translateY(0) scaleY(1);
}

/* 分割线淡入淡出动画 */
.divider-fade-enter-active {
  transition: opacity 0.2s ease;
}

.divider-fade-leave-active {
  transition: none;
}

.divider-fade-enter-from {
  opacity: 0;
}

.property-row {
  display: flex;
  align-items: stretch;
  min-height: 40px;
  gap: 16px;
  padding: 0;
  border-bottom: 1px solid var(--color-border-light);
}

.property-row--summary {
  align-items: flex-start;
}

.property-row:last-child {
  border-bottom: none;
}

.property-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--color-text-primary);
  width: 100px;
  min-width: 100px;
  flex-shrink: 0;
}

.property-icon {
  opacity: 0.7;
  flex-shrink: 0;
}

.property-value {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  padding: 4px 0;
}

.property-row--summary .property-label {
  padding-top: 12px;
}

.property-row--summary .property-value {
  padding: 4px 0;
}

.property-textarea {
  width: 100%;
  border: 1px solid transparent; /* 预留边框，防止抖动 */
  border-radius: 6px; /* 圆角 */
  outline: none;
  resize: vertical;
  background: transparent; /* 背景透明以融合外部，如果是输入区域可能有自己的背景可以保持 var(--color-bg-primary) 根据实际视觉决定，目前改为透明 */
  color: var(--color-text-secondary);
  font-size: 0.9rem;
  line-height: 1.6;
  font-family: inherit;
  padding: 8px 12px; /* 增加内边距避免挨着边框太紧 */
  min-height: 48px; /* 稍微提升一下最小高度容纳 padding */
  transition: all 0.2s ease;
}

.property-textarea::placeholder {
  color: var(--color-text-tertiary);
  opacity: 0.6;
}

.property-textarea:focus {
  color: var(--color-text-primary);
  border-color: var(--color-primary); /* 聚焦时显示主色边框 */
  background: var(--color-bg-primary); /* 聚焦时给个稍微实一点的底色（可选） */
}

/* 属性与文档分界线 */
.properties-divider {
  max-width: 850px;
  width: 100%;
  margin: 16px auto;
  box-sizing: border-box;
  height: 1px;
  background: linear-gradient(to right, transparent 60px, var(--color-border) 60px, var(--color-border) calc(100% - 60px), transparent calc(100% - 60px));
  flex-shrink: 0;
}

.property-value-readonly {
  color: var(--color-text-primary);
  font-size: 0.9rem;
  line-height: 1.6;
}

.property-value-status {
  position: relative; /* 添加相对定位，使下拉框基于此容器对齐 */
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  padding: 0; /* 移除内边距，使其与上下行对齐 */
  background: transparent; /* 移除背景色，使其与上下行一致 */
  border: none; /* 移除边框 */
  transition: all 0.2s ease;
  user-select: none;
  width: fit-content;

  &:hover {
    color: var(--color-primary); /* 使用颜色变化代替透明度，避免影响内部弹窗 */
  }
}

.status-text {
  font-size: 0.9rem; /* 与 property-value-readonly 一致 */
  font-weight: 400; /* 与上下行文字粗细一致 */
  color: var(--color-text-primary); /* 统一字体颜色 */
  line-height: 1.6;
}

.status-chevron {
  color: var(--color-text-tertiary);
  transition: transform 0.2s ease;
  margin-top: 1px;
  
  &.is-active {
    transform: rotate(180deg);
  }
}

.status-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  background: var(--color-bg-primary); /* 使用标准背景变量，不透明 */
  border: 1px solid var(--color-border);
  border-radius: 12px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
  z-index: 1000;
  min-width: 140px;
  padding: 6px;
  transform-origin: top left;
}

/* 适配深色模式，保持不透明 */
.dark-theme .status-dropdown {
  background: var(--color-bg-primary);
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
}

.status-option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  font-size: 0.875rem;
  cursor: pointer;
  color: var(--color-text-primary);
  border-radius: 8px;
  transition: all 0.15s ease;
  margin-bottom: 2px;

  &:last-child {
    margin-bottom: 0;
  }

  &:hover {
    background: var(--color-bg-secondary);
  }

  &.active {
    background: var(--color-bg-active);
    color: var(--color-primary);
    font-weight: 600;
    
    .status-option-label::after {
      content: '✓';
      margin-left: auto;
      font-size: 10px;
      opacity: 0.8;
    }
  }
}

.status-option-label {
  display: flex;
  align-items: center;
  flex: 1;
}

.status-option-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

/* 展开收起动画由 JS hooks 控制，无需 CSS 动画类 */

/* 移动端适配 */
@media (max-width: 768px) {
  .document-properties-panel {
    padding: 12px 16px;
  }

  .property-row {
    flex-direction: column;
    gap: 8px;
  }

  .property-label {
    min-width: auto;
    padding-top: 0;
  }
}

</style>
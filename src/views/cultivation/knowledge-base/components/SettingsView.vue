<template>
  <div class="home-overview" ref="homeCardRef">
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-skeleton">
      <div class="skeleton-banner"></div>
      <div class="skeleton-content">
        <div class="skeleton-line"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line"></div>
      </div>
    </div>

    <!-- 内容 -->
    <template v-else-if="knowledgeBase">
      <!-- 封面横幅区域 -->
      <div
        class="cover-banner"
        :class="{ 'has-cover-image': knowledgeBase.cover }"
        :style="{
          backgroundImage: `url(${knowledgeBase.cover || '/knowledge_base_default_cover.png'})`
        }"
      >
        <div class="cover-overlay"></div>

        <!-- 封面操作按钮 -->
        <div class="cover-actions-top">
          <button class="cover-action-btn-light" @click="generateShareImage" title="生成分享图片">
            <Download :size="14" />
          </button>
          <button class="cover-action-btn-light" @click="showBookSettingsModal = true" title="知识库设置">
            <Settings :size="14" />
          </button>
        </div>

        <div class="cover-content">
          <h1 class="cover-title">{{ knowledgeBase.name || '无标题' }}</h1>
          <div class="cover-stats">
            <span class="stat-item">
              <BookOpen class="stat-icon" />
              {{ stats.topLevelChapterCount }} 章节
            </span>
            <span class="stat-item">
              <FileText class="stat-icon" />
              {{ stats.chapterCount }} 文档
            </span>
            <span class="stat-item">
              <Type class="stat-icon" />
              {{ formatWordCount(stats.wordCount) }} 字
            </span>
            <span class="stat-item">
              <Clock class="stat-icon" />
              更新于 {{ formatDate(stats.updateTime) }}
            </span>
          </div>
        </div>
      </div>

      <!-- 知识库介绍区域 -->
      <div class="book-intro-section">
        <div class="intro-header">
          <h2 class="intro-title">关于本知识库</h2>
        </div>

        <!-- 标签管理 -->
        <div class="intro-tags" ref="tagContainerRef" @dblclick="startEditTags" title="双击空白编辑标签">
          <div v-if="!isEditingTags" class="tag-display-list">
            <TagChip
              v-for="tag in localTags"
              :key="tag.id"
              :tag="tag"
            />
            <div v-if="localTags.length === 0" class="empty-tags-placeholder">双击添加标签...</div>
          </div>
          <div v-else class="tag-edit-wrapper">
            <TagInput
              :model-value="localTags"
              @update:model-value="localTags = $event"
              @add="handleTagAdd"
              @remove="handleTagRemove"
              :module-types="['KNOWLEDGE_BASE', 'GLOBAL']"
            />
          </div>
        </div>

        <!-- 知识库说明（可编辑） -->
        <div class="intro-content">
          <!-- 编辑模式 -->
          <div v-if="isEditingDescription" class="description-editor">
            <textarea
              v-model="editingDescription"
              class="description-textarea"
              placeholder="添加知识库说明..."
              rows="3"
            ></textarea>
            <div class="description-actions">
              <button class="desc-action-btn cancel" @click="cancelEditDescription">
                <X :size="16" />
              </button>
              <button class="desc-action-btn submit" @click="saveDescription">
                <ArrowUp :size="16" />
              </button>
            </div>
          </div>
          <!-- 显示模式 -->
          <div v-else class="description-display" @dblclick="startEditDescription" title="双击编辑">
            <p v-if="knowledgeBase.description" class="intro-text">
              {{ knowledgeBase.description }}
            </p>
            <p v-else class="intro-placeholder">
              双击添加知识库说明...
            </p>
          </div>
        </div>
      </div>

      <!-- 目录结构 -->
      <div class="directory-section">
        <div class="section-header">
          <h2 class="section-title">目录结构</h2>
        </div>
        <div class="directory-list">
          <template v-for="(chapter, index) in documentTree" :key="chapter.id">
            <div class="directory-item" @click="handleSelectChapter(chapter)">
              <div class="directory-item-content">
                <div class="directory-item-info">
                  <span class="directory-item-index">{{ index + 1 }}.</span>
                  <span class="directory-item-title">{{ chapter.title || '无标题' }}</span>
                </div>
                <div class="directory-item-spacer"></div>
                <div class="directory-item-meta">
                  <span class="directory-item-time">{{ formatDateTime(chapter.updateTime) }}</span>
                </div>
              </div>

              <!-- 子章节 -->
              <div v-if="chapter.children && chapter.children.length > 0" class="directory-children">
                <template v-for="(child, childIndex) in chapter.children" :key="child.id">
                  <div class="directory-item directory-child" @click.stop="handleSelectChapter(child)">
                    <div class="directory-item-content">
                      <div class="directory-item-info">
                        <span class="directory-item-index">{{ index + 1 }}.{{ childIndex + 1 }}</span>
                        <span class="directory-item-title">{{ child.title || '无标题' }}</span>
                      </div>
                      <div class="directory-item-spacer"></div>
                      <div class="directory-item-meta">
                        <span class="directory-item-time">{{ formatDateTime(child.updateTime) }}</span>
                      </div>
                    </div>
                  </div>
                </template>
              </div>
            </div>
          </template>
          <div v-if="!documentTree?.length" class="directory-empty">
            暂无文档，点击下方按钮开始写作
          </div>
        </div>
      </div>

      <!-- 快速操作 -->
      <div class="quick-actions">
        <button class="action-btn primary" @click="startWriting">
          <PenTool class="action-icon" />
          <span>开始写作</span>
        </button>
        <button class="action-btn secondary" @click="showBookSettingsModal = true">
          <Settings class="action-icon" />
          <span>知识库设置</span>
        </button>
      </div>
    </template>

    <!-- 知识库设置弹窗 -->
    <BookSettingsModal
      :visible="showBookSettingsModal"
      :knowledge-base="knowledgeBase"
      @close="showBookSettingsModal = false"
      @saved="handleBookSettingsSaved"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue';
import { X, BookOpen, FileText, Type, Clock, Settings, PenTool, Download, ArrowUp } from 'lucide-vue-next';
import TagInput from '@/core/components/common/TagInput.vue';
import TagChip from '@/core/components/common/TagChip.vue';
import BookSettingsModal from '@/core/components/book/BookSettingsModal.vue';
import html2canvas from 'html2canvas';
import { downloadImageBase64 } from '@/core/services/image-sign-service';
import { successMessage, errorMessage, infoMessage } from '@/core/utils/messageUtils';
import { ModuleType } from '@/core/enums/common/ModuleType';

// Composables
import { useKnowledgeBase } from '../composables/useKnowledgeBase';
import { useDocumentTree } from '../composables/useDocumentTree';
import { useKnowledgeBaseStats } from '../composables/useKnowledgeBaseStats';

// API
import { getRelationTagsAPI, addRelationTagAPI, removeRelationTagAPI } from '@/api/trajectory/tag/tagRelationApi';
import { saveKnowledgeBaseAPI } from '@/api/trajectory/knowledge-base/knowledgeBaseApi';

const props = defineProps({
  knowledgeBaseId: {
    type: String,
    required: true
  }
});

const emit = defineEmits(['select-document']);

// ============ 数据加载 ============
const knowledgeBaseIdRef = computed(() => props.knowledgeBaseId);

// 知识库数据
const {
  knowledgeBase,
  loading: kbLoading,
  fetchKnowledgeBase,
} = useKnowledgeBase(knowledgeBaseIdRef);

// 文档树
const {
  tree: documentTree,
  loading: docsLoading,
  fetchDocuments,
} = useDocumentTree(knowledgeBaseIdRef);

// 统计信息
const {
  stats,
  formatWordCount,
  formatDate,
  formatDateTime,
} = useKnowledgeBaseStats(computed(() => documentTree.value));

const loading = computed(() => kbLoading.value || docsLoading.value);

// ============ 标签管理 ============
const localTags = ref([]);
const isEditingTags = ref(false);
const tagContainerRef = ref(null);

const loadTags = async () => {
  if (!props.knowledgeBaseId) return;
  try {
    const response = await getRelationTagsAPI(ModuleType.KNOWLEDGE_BASE.value, String(props.knowledgeBaseId));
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

const handleClickOutsideTags = (event) => {
  if (tagContainerRef.value && !tagContainerRef.value.contains(event.target)) {
    stopEditTags();
  }
};

const startEditTags = () => {
  if (isEditingTags.value) return;
  isEditingTags.value = true;
  setTimeout(() => {
    window.addEventListener('click', handleClickOutsideTags);
  }, 0);
};

const stopEditTags = () => {
  isEditingTags.value = false;
  window.removeEventListener('click', handleClickOutsideTags);
};

const handleTagAdd = async (tag) => {
  if (!props.knowledgeBaseId) return;
  try {
    await addRelationTagAPI(ModuleType.KNOWLEDGE_BASE.value, String(props.knowledgeBaseId), tag.id);
    console.log('✅ 标签添加成功');
  } catch (error) {
    console.error('添加标签失败:', error);
  }
};

const handleTagRemove = async (tag) => {
  if (!props.knowledgeBaseId) return;
  try {
    await removeRelationTagAPI(ModuleType.KNOWLEDGE_BASE.value, String(props.knowledgeBaseId), tag.id);
    console.log('✅ 标签移除成功');
  } catch (error) {
    console.error('移除标签失败:', error);
  }
};

// ============ 描述编辑 ============
const isEditingDescription = ref(false);
const editingDescription = ref('');

const startEditDescription = () => {
  editingDescription.value = knowledgeBase.value?.description || '';
  isEditingDescription.value = true;
};

const cancelEditDescription = () => {
  isEditingDescription.value = false;
  editingDescription.value = '';
};

const saveDescription = async () => {
  if (!props.knowledgeBaseId) return;
  try {
    await saveKnowledgeBaseAPI({
      id: props.knowledgeBaseId,
      description: editingDescription.value
    });
    knowledgeBase.value.description = editingDescription.value;
    isEditingDescription.value = false;
    successMessage('保存成功');
  } catch (error) {
    console.error('保存描述失败:', error);
    errorMessage('保存失败');
  }
};

// ============ 弹窗管理 ============
const showBookSettingsModal = ref(false);

const handleBookSettingsSaved = () => {
  showBookSettingsModal.value = false;
  fetchKnowledgeBase();
};

// ============ 文档选择 ============
const handleSelectChapter = (chapter) => {
  emit('select-document', chapter.id);
};

const startWriting = () => {
  // 创建新文档的逻辑由父组件处理
  emit('start-writing');
};

// ============ 生成分享图片 ============
const homeCardRef = ref(null);

const imgUrlToBase64 = async (url) => {
  try {
    const base64 = await downloadImageBase64(url);
    if (base64) return base64;
  } catch (error) {
    console.warn('Rust fetch 失败，降级使用 Canvas 方案:', error);
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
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

const generateShareImage = async () => {
  if (!homeCardRef.value) {
    errorMessage('卡片引用不存在');
    return;
  }

  try {
    infoMessage('正在生成图片...');

    let coverImage = knowledgeBase.value?.cover;
    if (coverImage && (coverImage.startsWith('http') || coverImage.startsWith('https'))) {
      try {
        const base64 = await imgUrlToBase64(coverImage);
        coverImage = base64;
      } catch (e) {
        console.warn('封面图转Base64失败，可能存在CORS限制:', e);
      }
    }

    await new Promise(resolve => setTimeout(resolve, 300));

    const bodyStyle = getComputedStyle(document.body);
    let currentBgColor = bodyStyle.getPropertyValue('--color-bg-primary').trim();

    if (!currentBgColor) {
      currentBgColor = bodyStyle.backgroundColor;
    }

    if (!currentBgColor || currentBgColor === 'rgba(0, 0, 0, 0)' || currentBgColor === 'transparent') {
      currentBgColor = '#ffffff';
    }

    const canvas = await html2canvas(homeCardRef.value, {
      useCORS: true,
      scale: 2,
      backgroundColor: currentBgColor,
      logging: false,
      onclone: (clonedDoc) => {
        const element = clonedDoc.querySelector('.home-overview');
        if (element) {
          element.style.height = 'auto';
          element.style.minHeight = 'auto';
          element.style.overflow = 'visible';
        }

        if (coverImage && coverImage.startsWith('data:')) {
          const banner = clonedDoc.querySelector('.cover-banner');
          if (banner) {
            banner.style.backgroundImage = `url(${coverImage})`;
          }
        }

        const topActions = clonedDoc.querySelector('.cover-actions-top');
        if (topActions) topActions.style.display = 'none';

        const quickActions = clonedDoc.querySelector('.quick-actions');
        if (quickActions) quickActions.style.display = 'none';
      }
    });

    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `${knowledgeBase.value?.name || '未命名'}知识库.png`;
    link.href = dataUrl;
    link.click();

    successMessage('图片已生成并开始下载');
  } catch (error) {
    console.error('生成图片失败:', error);
    errorMessage('生成图片失败，请重试');
  }
};

// ============ 初始化 ============
const init = async () => {
  await Promise.all([
    fetchKnowledgeBase(),
    fetchDocuments(),
    loadTags(),
  ]);
};

watch(() => props.knowledgeBaseId, (newId) => {
  if (newId) {
    init();
  }
}, { immediate: true });

onUnmounted(() => {
  window.removeEventListener('click', handleClickOutsideTags);
});

// ============ 暴露给父组件 ============
defineExpose({
  homeCardRef
});
</script>

<style scoped>
/* 加载骨架屏 */
.loading-skeleton {
  width: 100%;
  height: 100%;
  overflow-y: auto;
}

.skeleton-banner {
  width: 100%;
  height: 280px;
  background: linear-gradient(90deg, var(--color-bg-secondary) 25%, var(--color-bg-tertiary) 50%, var(--color-bg-secondary) 75%);
  background-size: 200% 100%;
  animation: loading 1.5s infinite;
}

.skeleton-content {
  padding: 32px;
}

.skeleton-line {
  height: 20px;
  margin-bottom: 16px;
  background: linear-gradient(90deg, var(--color-bg-secondary) 25%, var(--color-bg-tertiary) 50%, var(--color-bg-secondary) 75%);
  background-size: 200% 100%;
  animation: loading 1.5s infinite;
  border-radius: 4px;
}

@keyframes loading {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

/* 样式保持与原来一致 */
.home-overview {
  width: 100%;
  height: 100%;
  overflow-y: auto;
  background-color: var(--color-bg-primary);
}

/* 封面横幅 */
.cover-banner {
  position: relative;
  width: 100%;
  height: 280px;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  background-color: var(--color-bg-secondary);
  overflow: hidden;
}

.cover-banner:hover .cover-actions-top {
  opacity: 1;
}

.cover-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0.1) 0%,
    rgba(0, 0, 0, 0.4) 100%
  );
}

.cover-actions-top {
  position: absolute;
  top: 16px;
  right: 16px;
  display: flex;
  gap: 8px;
  opacity: 0;
  transition: opacity 0.2s;
  z-index: 2;
}

.cover-action-btn-light {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: rgba(255, 255, 255, 0.9);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-text-secondary, #6b7280);
  transition: all 0.2s;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.cover-action-btn-light:hover {
  background: white;
  color: var(--color-primary, #f08080);
  transform: scale(1.05);
}

.cover-content {
  position: absolute;
  bottom: 24px;
  left: 32px;
  right: 32px;
  z-index: 1;
  color: white;
}

.cover-title {
  font-size: 32px;
  font-weight: 700;
  margin: 0 0 16px 0;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.cover-stats {
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.95);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
}

.stat-icon {
  width: 16px;
  height: 16px;
}

/* 介绍区域 */
.book-intro-section {
  padding: 24px 32px 8px 32px; /* 底部减小 padding */
}

.intro-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 20px;
}

.intro-title {
  font-size: 20px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.intro-tags {
  display: flex;
  margin-bottom: 10px; /* 微调间距 */
}

.tag-display-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

/* 首页特定的标签样式加大 */
.intro-tags :deep(.tag-item),
.intro-tags :deep(.tag-chip) {
  font-size: 14px !important;
  padding: 6px 14px !important;
  border-radius: 6px !important;
}

.intro-tags :deep(.tag-remove-btn) {
  height: 16px !important;
}

.intro-tags :deep(.tag-item:hover .tag-remove-btn) {
  width: 16px !important;
}

.intro-tags :deep(.tag-add-btn) {
  width: 28px !important;
  height: 28px !important;
}

.intro-tags :deep(.inline-input) {
  font-size: 14px !important;
}

.tag-edit-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}

.finish-tag-edit-btn {
  display: none;
}

.finish-tag-edit-btn:hover {
  display: none;
}

.empty-tags-placeholder {
  font-size: 14px;
  color: var(--color-text-tertiary);
  font-style: italic;
  padding: 4px 0;
  cursor: text;
}

.intro-content {
  margin-top: 0; /* 移除上边距 */
}

.intro-text {
  font-size: 14px;
  color: var(--color-text-primary);
  line-height: 1.6;
  margin: 0;
  white-space: pre-wrap; /* 保留换行 */
  word-break: break-word;
}

.intro-placeholder {
  font-size: 14px;
  color: var(--color-text-tertiary);
  line-height: 1.6;
  margin: 0;
  font-style: italic;
}

.description-display {
  cursor: default; /* 改为默认光标,因为现在是双击编辑 */
  padding: 12px 16px;
  margin: 0 -16px; /* 抵消 padding,保持左对齐 */
  border-radius: 8px;
  transition: background-color 0.15s;
}

.description-display:hover {
  background-color: var(--color-bg-hover, rgba(0, 0, 0, 0.03));
}

.description-editor {
  position: relative;
  border: 2px solid var(--color-primary, #3b82f6);
  border-radius: 12px;
  overflow: hidden;
  background: var(--color-bg-primary, #ffffff);
}

.description-textarea {
  width: 100%;
  min-height: 80px;
  padding: 16px;
  padding-bottom: 48px;
  border: none;
  outline: none;
  font-size: 14px;
  line-height: 1.6;
  resize: vertical;
  background: transparent;
  color: var(--color-text-primary, #1f2937);

  &::placeholder {
    color: var(--color-text-tertiary, #9ca3af);
  }
}

.description-actions {
  position: absolute;
  bottom: 12px;
  right: 12px;
  display: flex;
  gap: 8px;
}

.desc-action-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;

  &.cancel {
    background: var(--color-bg-secondary, #f3f4f6);
    color: var(--color-text-tertiary, #9ca3af);

    &:hover {
      background: var(--color-bg-tertiary, #e5e7eb);
      color: var(--color-text-secondary, #6b7280);
    }
  }

  &.submit {
    background: var(--color-primary, #3b82f6);
    color: white;

    &:hover {
      opacity: 0.9;
      transform: scale(1.05);
    }
  }
}

/* 目录结构 */
.directory-section {
  padding: 8px 32px 24px 32px; /* 顶部减小 padding */
}

.section-header {
  margin-bottom: 16px;
}

.section-title {
  font-size: 20px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.directory-list {
  /* 无边框，浑然一体 */
}

.directory-item {
  cursor: pointer;
}

.directory-item:hover > .directory-item-content .directory-item-title {
  color: var(--color-primary, #f08080);
}

.directory-item-content {
  display: flex;
  align-items: center;
  padding: 14px 0;
  gap: 12px;
}

.directory-item:last-child > .directory-item-content {
}

.directory-item-info {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.directory-item-index {
  font-size: 14px;
  color: var(--color-text-tertiary);
  font-weight: 400;
  flex-shrink: 0;
  min-width: 24px;
}

.directory-item-title {
  font-size: 14px;
  color: var(--color-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 0.15s;
}

.directory-item-spacer {
  flex: 1;
  min-width: 20px;
}

.directory-item-meta {
  flex-shrink: 0;
}

.directory-item-time {
  font-size: 14px;
  color: var(--color-text-tertiary, #9ca3af);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.directory-children {
  padding-left: 24px;
}

.directory-child .directory-item-content {
  padding-left: 0;
}

.directory-child .directory-item-index {
  min-width: 32px;
}

.directory-empty {
  padding: 24px;
  text-align: center;
  color: var(--color-text-tertiary);
  font-size: 14px;
}

.directory-empty {
  padding: 40px 20px;
  text-align: center;
  color: var(--color-text-tertiary);
  font-size: 14px;
}

/* 快速操作 */
.quick-actions {
  display: flex;
  gap: 12px;
  padding: 0 32px 32px;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.action-btn.primary {
  background: var(--color-primary);
  color: white;
}

.action-btn.secondary {
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
}

.action-btn:hover {
  opacity: 0.9;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.action-icon {
  width: 16px;
  height: 16px;
}
</style>

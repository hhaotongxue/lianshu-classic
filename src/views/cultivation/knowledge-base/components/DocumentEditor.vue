<template>
  <div class="document-editor">
    <!-- 加载状态 -->
    <!-- 加载状态 (骨架屏) -->
    <div v-if="loading" class="content-loading-skeleton">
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

    <!-- 编辑器容器 -->
    <div v-else class="editor-wrapper">
      <!-- 头部插槽 (例如封面) -->
      <slot name="header"></slot>

      <LianshuEditor
        ref="editorRef"
        v-model="documentContentJson"
        :title="documentTitle"
        :editable="!props.readOnly"
        :theme="currentTheme"
        :placeholder="'请输入内容... 按/唤醒样式，按空格唤醒AI'"
        :image="imageConfig"
        :video="videoConfig"
        :attachment="attachmentConfig"
        :on-a-i-request="handleAIRequest"
        :on-ai-image-generate="handleAIImageGenerate"
        :mention-config="mentionConfig"
        :backlinks="backlinks"
        :template-config="templateConfig"
        @update:modelValue="handleContentChange"
        @update:title="handleTitleChange"
        @mention-click="handleMentionClick"
        @mention-hover="handleMentionHover"
        @mention-hover-end="handleMentionHoverEnd"
        @backlink-click="handleBacklinkClick"
      >
        <!-- 将 footer slot 传递给 LianshuEditor -->
        <template #footer>
          <slot name="footer"></slot>
        </template>
      </LianshuEditor>
    </div>

    <!-- 闪念预览弹窗 -->
    <FlashPreviewModal
      :visible="flashPreviewVisible"
      :flash-id="flashPreviewId"
      @close="flashPreviewVisible = false"
    />

    <!-- Mention Hover 预览卡片 -->
    <MentionHoverPreview
      ref="hoverPreviewRef"
      :visible="hoverPreviewVisible"
      :data="hoverPreviewData"
      @hide="hoverPreviewVisible = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onBeforeUnmount, nextTick, computed, inject, type Ref } from 'vue';
import { LianshuEditor } from 'lianshu-editor';
import 'lianshu-editor/style.css';
import { getDocumentByIdAPI, saveDocumentAPI } from '@/api/trajectory/document/documentApi.ts';
import type { Document } from '@/api/trajectory/document/documentData.ts';

import FlashPreviewModal from './FlashPreviewModal.vue';
import MentionHoverPreview from './MentionHoverPreview.vue';
import { useMention } from './useMention';
import { useTemplateConfig } from './useTemplateConfig';
import { useBacklinks } from './useBacklinks';
import { useDocumentUpload } from './useDocumentUpload';
import { useAIRequest } from './useAIRequest';
import { useHeadingObserver } from './useHeadingObserver';
import { upsertDocumentBacklinks } from '@/core/data/db/document-backlink-repository';

const props = defineProps({
  documentId: {
    type: String,
    default: ''
  },
  readOnly: {
    type: Boolean,
    default: true
  },
  // 是否开启内部滚动 (默认开启，如果由外部容器接管滚动则设为 false)
  scrollable: {
    type: Boolean,
    default: true
  }
});

const emit = defineEmits(['update:title', 'document-loaded', 'save-status', 'update:outline', 'active-heading-change']);

// @ 提及功能
const {
  mentionConfig,
  handleMentionClick,
  flashPreviewVisible,
  flashPreviewId,
  hoverPreviewRef,
  hoverPreviewVisible,
  hoverPreviewData,
  handleMentionHover,
  handleMentionHoverEnd,
} = useMention();

const loading = ref(false);
const documentData = ref<Document | null>(null);
const documentContentJson = ref<any>({
  type: 'doc',
  content: [{ type: 'paragraph' }]
});
const documentTitle = ref('');
const isChanging = ref(false);

// 编辑器引用
const editorRef = ref<InstanceType<typeof LianshuEditor> | null>(null);

// Composables
const { templateConfig } = useTemplateConfig();
const { backlinks, loadBacklinks, handleBacklinkClick } = useBacklinks();
const { imageConfig, videoConfig, attachmentConfig } = useDocumentUpload(
  computed(() => props.readOnly),
  documentData
);
const { handleAIRequest, handleAIImageGenerate } = useAIRequest();
const {
  updateOutline,
  initIntersectionObserver,
  scrollToHeading,
  cleanupObserver
} = useHeadingObserver(editorRef, computed(() => props.scrollable), emit);

// 注入全局主题状态
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));
const currentTheme = computed(() => isDarkTheme.value ? 'dark' : 'light');

// Expose methods to parent
defineExpose({
  scrollToHeading: (id: string) => {
    scrollToHeading(id);
  },
  getHTML: () => {
    if (editorRef.value?.editor) {
      return editorRef.value.editor.getHTML();
    }
    return '';
  },
  getJSON: () => {
    if (editorRef.value?.editor) {
      return editorRef.value.editor.getJSON();
    }
    return null;
  },
  saveDocument: async () => {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    return await performSave();
  },
  copyToWechat: (options?: { themeId?: string; customCss?: string }) => {
    if (editorRef.value) {
      return editorRef.value.copyToWechat(options);
    }
    return Promise.resolve({ success: false, message: '编辑器未初始化' });
  },
  getWechatThemes: () => {
    if (editorRef.value) {
      return editorRef.value.getWechatThemes();
    }
    return [];
  },
  replaceContent: (contentJson: any) => {
    if (editorRef.value?.editor) {
      editorRef.value.editor.commands.setContent(contentJson);
      // 标题现在通过 v-model:title 管理，不再从 contentJson 中提取
      nextTick(() => {
        updateOutline();
      });
      debouncedAutoSave();
    }
  },
  editor: computed(() => editorRef.value?.editor || null)
});

// 3秒防抖保存机制
let saveTimer: any = null;
let isLoadingContent = false; // 加载期间不触发自动保存

const debouncedAutoSave = () => {
  if (isLoadingContent) return;
  if (saveTimer) {
    clearTimeout(saveTimer);
  }
  emit('save-status', { text: '保存中...', color: 'var(--color-lian-ji)' });
  saveTimer = setTimeout(async () => {
    await performSave();
  }, 3000);
};

// 执行保存操作
const performSave = async () => {
  if (!documentData.value || !editorRef.value) return;

  emit('save-status', { text: '保存中...', color: 'var(--color-lian-ji)' });

  try {
    const editor = editorRef.value.editor;
    if (!editor) return;

    const currentContentJson = editor.getJSON();
    const plainText = editor.getText();
    const wordCount = plainText ? plainText.length : 0;

    let contentMd = '';
    try {
      // 直接使用 editor.getMarkdown()（推荐方式）
      if (typeof editor.getMarkdown === 'function') {
        contentMd = editor.getMarkdown();
        console.log('✅ 获取到 Markdown 内容，长度:', contentMd.length);
      } else {
        console.warn('⚠️ 编辑器不支持 getMarkdown 方法');
      }
    } catch (error) {
      console.warn('❌ 获取 Markdown 格式失败:', error);
    }

    const saveData = {
      id: documentData.value.id,
      userId: documentData.value.userId,
      cultivateType: documentData.value.cultivateType,
      knowledgeBaseId: documentData.value.knowledgeBaseId,
      parentId: documentData.value.parentId,
      sort: documentData.value.sort,
      title: documentTitle.value,
      content: plainText,
      contentJson: currentContentJson,
      contentMd: contentMd,
      wordCount: wordCount
    };

    const response = await saveDocumentAPI(saveData);

    if (response.code === 200 || response.code === 0) {
      emit('save-status', { text: '已保存', color: 'var(--color-lian-ti)' });

      documentData.value.title = documentTitle.value;
      documentData.value.contentJson = currentContentJson;
      documentData.value.wordCount = wordCount;
      isChanging.value = false;

      try {
        const targetIds = extractDocumentMentions(currentContentJson);
        await upsertDocumentBacklinks(
          documentData.value.id,
          documentTitle.value,
          targetIds
        );
      } catch (e) {
        console.error('更新反向链接失败', e);
      }
    } else {
      emit('save-status', { text: '保存失败', color: 'var(--color-error)' });
    }
  } catch (error) {
    console.error('保存失败:', error);
    emit('save-status', { text: '保存失败', color: 'var(--color-error)' });
  }
};

// 工具：从 ProseMirror JSON 树中提取所有 type = 'document' 的 mention ID
function extractDocumentMentions(json: any): string[] {
  const ids: string[] = [];
  function traverse(node: any) {
    if (!node) return;
    if (node.type === 'mention' && node.attrs?.type === 'document' && node.attrs?.id) {
      ids.push(node.attrs.id);
    }
    if (node.content && Array.isArray(node.content)) {
      node.content.forEach(traverse);
    }
  }
  traverse(json);
  return ids;
}

// 处理内容变化
const handleContentChange = (newContent: string) => {
  if (isChanging.value) return;
  isChanging.value = true;

  debouncedAutoSave();
  updateOutline();

  nextTick(() => {
    isChanging.value = false;
    setTimeout(() => {
      initIntersectionObserver();
    }, 300);
  });
};

// 处理标题变化
const handleTitleChange = (newTitle: string) => {
  documentTitle.value = newTitle;
  emit('update:title', newTitle);
  debouncedAutoSave();
};


// 获取文章详情
const fetchDocumentData = async () => {
  if (!props.documentId) return;

  loading.value = true;
  try {
    const response = await getDocumentByIdAPI(props.documentId);

    if (response.code === 200 || response.code === 0) {
      documentData.value = response.data;
      documentTitle.value = response.data.title || '';

      emit('save-status', { text: '已保存', color: 'var(--color-lian-ti)' });
      emit('document-loaded', response.data);

      // 先关闭 loading，让编辑器渲染出来
      loading.value = false;

      // 标记加载中，防止 setMarkdown 触发的变更事件导致自动保存
      isLoadingContent = true;

      nextTick(async () => {
        if (editorRef.value) {
          // 直接从 DB 获取的 contentMd 加载到编辑器
          const markdown = response.data.contentMd || '';
          
          if (typeof editorRef.value.setMarkdown === 'function') {
            // 大文档分块加载
            const isLargeDocument = markdown.length > 50000 || markdown.split('\n').length > 500;
            
            if (isLargeDocument) {
              const lines = markdown.split('\n');
              const previewLines = Math.min(300, lines.length);
              const preview = lines.slice(0, previewLines).join('\n');
              
              editorRef.value.setMarkdown(preview);
              console.log(`⚡ 快速预览前 ${previewLines} 行（文档较大，完整加载中...）`);
              
              if (typeof requestIdleCallback !== 'undefined') {
                requestIdleCallback(() => {
                  editorRef.value?.setMarkdown(markdown);
                  console.log('✅ 完整文档加载完成');
                }, { timeout: 200 });
              } else {
                setTimeout(() => {
                  editorRef.value?.setMarkdown(markdown);
                  console.log('✅ 完整文档加载完成');
                }, 100);
              }
            } else {
              editorRef.value.setMarkdown(markdown);
              console.log('✅ 从数据库加载文档（Markdown）');
            }
          }
        }

        // 等编辑器渲染完毕后解除标记
        setTimeout(() => {
          isLoadingContent = false;
        }, 500);

        updateOutline();
        setTimeout(() => {
          initIntersectionObserver();
        }, 500);
      });

      await loadBacklinks(props.documentId);

    } else {
      console.warn('获取文档详情失败:', response?.msg);
    }
  } catch (error) {
    console.error('获取文档严重错误:', error);
  } finally {
    loading.value = false;
  }
};

// 监听 documentId 变化
watch(() => props.documentId, async (newDocumentId, oldDocumentId) => {
  if (newDocumentId && newDocumentId !== oldDocumentId) {
    if (saveTimer) {
      console.log(`[DocumentEditor] 切换文档 (${oldDocumentId} -> ${newDocumentId})，检测到未保存内容，立即保存...`);
      clearTimeout(saveTimer);
      saveTimer = null;
      await performSave();
    }

    cleanupObserver();

    documentTitle.value = '';
    documentData.value = null;
    documentContentJson.value = {
      type: 'doc',
      content: [{ type: 'paragraph' }]
    };

    fetchDocumentData();
  }
}, { immediate: true });

// 组件卸载时清理
onBeforeUnmount(async () => {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
    await performSave();
  }
  cleanupObserver();
});
</script>

<style scoped>
.document-editor {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}

/* 骨架屏样式 */
.content-loading-skeleton {
  width: 100%;
  height: 100%;
  overflow-y: auto;
  background-color: var(--color-bg-primary);
  animation: fade-in 0.3s ease;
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
  background-color: var(--color-bg-secondary);
  border-radius: 4px;
  margin-bottom: 16px;
  position: relative;
  overflow: hidden;
}

.skeleton-meta {
  height: 20px;
  width: 30%;
  background-color: var(--color-bg-secondary);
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
  background-color: var(--color-bg-secondary);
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

/* 移动端：减少编辑器内容区域的左边距 */
@media (max-width: 768px) {
  .editor-wrapper :deep(.tiptap),
  .editor-wrapper :deep(.ProseMirror) {
    padding-left: 16px !important;
    padding-right: 16px !important;
  }
}
</style>

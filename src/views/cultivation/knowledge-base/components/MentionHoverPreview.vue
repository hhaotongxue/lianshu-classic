<template>
  <Teleport to="body">
    <div
      v-if="visible && previewData"
      class="mention-hover-preview"
      :style="positionStyle"
      @mouseenter="handlePreviewEnter"
      @mouseleave="handlePreviewLeave"
    >
      <!-- 头部：图标 + 标题 -->
      <div class="hover-preview-header">
        <component :is="typeIcon" :size="15" class="hover-preview-type-icon" />
        <span class="hover-preview-title">{{ previewData.title }}</span>
      </div>
      <!-- 内容预览 -->
      <div v-if="previewData.content" class="hover-preview-content">
        {{ previewData.content }}
      </div>
      <!-- 元信息 -->
      <div v-if="previewData.meta" class="hover-preview-meta">
        {{ previewData.meta }}
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, shallowRef } from 'vue';
import { FileText, Lightbulb, BookOpen } from 'lucide-vue-next';
import { queryDocumentById } from '@/core/data/db/document-repository';
import { getFlashByIdAPI } from '@/api/trajectory/flash/flashApi';
import { getKnowledgeBaseByIdAPI } from '@/api/trajectory/knowledge-base/knowledgeBaseApi';

export interface HoverData {
  type: string;
  id: string;
  label: string;
  rect: { top: number; bottom: number; left: number; right: number; width: number; height: number };
}

interface PreviewContent {
  title: string;
  content?: string;
  meta?: string;
}

const props = defineProps<{
  visible: boolean;
  data: HoverData | null;
}>();

const emit = defineEmits<{
  hide: [];
}>();

const previewData = ref<PreviewContent | null>(null);
const isMouseInPreview = ref(false);

const typeIcon = computed(() => {
  switch (props.data?.type) {
    case 'document': return FileText;
    case 'flash': return Lightbulb;
    case 'knowledgeBase': return BookOpen;
    default: return FileText;
  }
});

// 计算浮窗位置 — 在目标元素下方居左
const positionStyle = computed(() => {
  if (!props.data?.rect) return {};
  const { bottom, left } = props.data.rect;
  return {
    top: `${bottom + 6}px`,
    left: `${left}px`,
  };
});

const handlePreviewEnter = () => {
  isMouseInPreview.value = true;
};

const handlePreviewLeave = () => {
  isMouseInPreview.value = false;
  emit('hide');
};

// 暴露给父组件使用
defineExpose({ isMouseInPreview });

// 数据加载
watch(
  () => ({ visible: props.visible, data: props.data }),
  async ({ visible, data }) => {
    if (!visible || !data) {
      previewData.value = null;
      return;
    }

    // 先用 label 快速显示
    previewData.value = { title: data.label };

    try {
      switch (data.type) {
        case 'document': {
          const doc = await queryDocumentById(data.id);
          if (doc) {
            previewData.value = {
              title: doc.title || '无标题',
              content: doc.summary || doc.content?.replace(/<[^>]*>/g, '').substring(0, 120) || undefined,
              meta: doc.update_time ? `更新于 ${new Date(doc.update_time).toLocaleDateString('zh-CN')}` : undefined,
            };
          }
          break;
        }
        case 'flash': {
          const res = await getFlashByIdAPI(data.id);
          if (res.code === 200 && res.data) {
            const f = res.data;
            const plainText = f.content?.replace(/<[^>]*>/g, '').substring(0, 120);
            previewData.value = {
              title: f.title || plainText?.substring(0, 30) || '无标题闪念',
              content: plainText || undefined,
              meta: f.createTime ? new Date(f.createTime).toLocaleDateString('zh-CN') : undefined,
            };
          }
          break;
        }
        case 'knowledgeBase': {
          const res = await getKnowledgeBaseByIdAPI(data.id);
          if (res.code === 200 && res.data) {
            previewData.value = {
              title: res.data.name || '未命名知识库',
              content: res.data.description || undefined,
            };
          }
          break;
        }
      }
    } catch (e) {
      console.error('[HoverPreview] 加载失败:', e);
    }
  },
  { immediate: true }
);
</script>

<style scoped>
.mention-hover-preview {
  position: fixed;
  z-index: 2100;
  background: var(--color-bg-card, #fff);
  border: 1px solid var(--color-border, #e5e5e3);
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12), 0 0 0 1px rgba(0, 0, 0, 0.03);
  padding: 12px 14px;
  max-width: 320px;
  min-width: 200px;
  animation: hoverFadeIn 0.15s ease;
  pointer-events: auto;
}

@keyframes hoverFadeIn {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}

.hover-preview-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}

.hover-preview-type-icon {
  flex-shrink: 0;
  opacity: 0.6;
}

.hover-preview-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-primary, #37352f);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hover-preview-content {
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-text-secondary, #787774);
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
  word-break: break-word;
}

.hover-preview-meta {
  font-size: 12px;
  color: var(--color-text-tertiary, #b4b4b0);
  margin-top: 6px;
}
</style>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { Copy, Download, Save, Loader2, Replace, Plus } from 'lucide-vue-next';
import { ElMessage } from 'element-plus';
import { saveDocumentAPI } from '@/api/trajectory/document/documentApi';
import { generateUUIDv7 } from '@/core/utils/uuid';
import type { Document } from '@/api/trajectory/document/documentData';
import DocumentOrganizeEditor from './DocumentOrganizeEditor.vue';

interface Props {
  document: Document & { chapters?: Document[] };
}

interface Emits {
  (e: 'save', documentId: string): void;
  (e: 'replace', content: string): void;
  (e: 'append', content: string): void;
  (e: 'stream-start'): void;
  (e: 'stream-end', content: string): void;
  (e: 'stream-error', error: Error): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 编辑器引用
const editorRef = ref<InstanceType<typeof DocumentOrganizeEditor> | null>(null);

// 保存状态
const isSaving = ref(false);
const newDocTitle = ref('');

// 是否显示保存表单
const showSaveForm = ref(false);

// 是否正在流式输出
const isStreaming = ref(false);

// 当前内容
const currentContent = ref('');

// 是否有内容（检查编辑器实际内容）
const hasContent = computed(() => {
  const editorContent = editorRef.value?.getContent?.() || '';
  return editorContent.trim().length > 0 || currentContent.value.trim().length > 0;
});

/**
 * 触发 AI 整理
 */
const triggerOrganize = async (prompt: string, systemPrompt: string) => {
  if (!editorRef.value) {
    console.error('编辑器未就绪');
    return;
  }
  
  isStreaming.value = true;
  currentContent.value = '';
  await editorRef.value.triggerAIOrganize(prompt, systemPrompt);
};

// 处理流式开始
const handleStreamStart = () => {
  isStreaming.value = true;
  emit('stream-start');
};

// 处理流式结束
const handleStreamEnd = (content: string) => {
  isStreaming.value = false;
  currentContent.value = content;
  emit('stream-end', content);
};

// 处理流式错误
const handleStreamError = (error: Error) => {
  isStreaming.value = false;
  ElMessage.error('整理失败: ' + error.message);
  emit('stream-error', error);
};

// 复制到剪贴板
const copyToClipboard = async () => {
  const content = editorRef.value?.getContent() || currentContent.value;
  if (!content) {
    ElMessage.warning('暂无内容可复制');
    return;
  }

  try {
    await navigator.clipboard.writeText(content);
    ElMessage.success('已复制到剪贴板');
  } catch (error) {
    console.error('复制失败:', error);
    ElMessage.error('复制失败');
  }
};

// 下载为 Markdown 文件
const downloadAsMarkdown = () => {
  const content = editorRef.value?.getContent() || currentContent.value;
  if (!content) {
    ElMessage.warning('暂无内容可下载');
    return;
  }

  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${props.document?.title || '文档整理结果'}_${Date.now()}.md`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  ElMessage.success('下载成功');
};

// 显示保存表单
const showSaveDialog = () => {
  newDocTitle.value = `${props.document?.title || '文档'} - 整理结果`;
  showSaveForm.value = true;
};

// 保存为新文档
const saveAsNewDocument = async () => {
  if (!newDocTitle.value.trim()) {
    ElMessage.warning('请输入文档标题');
    return;
  }

  const content = editorRef.value?.getContent() || currentContent.value;
  if (!content) {
    ElMessage.warning('暂无内容可保存');
    return;
  }

  // 获取 JSON 格式内容（编辑器数据来源）
  const contentJson = editorRef.value?.getJSON?.() || null;

  try {
    isSaving.value = true;

    const newDocId = generateUUIDv7();
    const newDocument = {
      id: newDocId,
      title: newDocTitle.value,
      contentMd: content,
      content: content,
      contentJson: contentJson, // 添加 contentJson 字段
      knowledgeBaseId: props.document?.knowledgeBaseId,
      parentId: props.document?.id,
      sort: 0
    };

    const response = await saveDocumentAPI(newDocument);

    if (response.code === 200) {
      ElMessage.success('保存成功');
      showSaveForm.value = false;
      emit('save', newDocId);
    } else {
      ElMessage.error('保存失败: ' + (response.msg || '未知错误'));
    }
  } catch (error: any) {
    console.error('保存文档失败:', error);
    ElMessage.error('保存失败: ' + error.message);
  } finally {
    isSaving.value = false;
  }
};

// 取消保存
const cancelSave = () => {
  showSaveForm.value = false;
  newDocTitle.value = '';
};

// 替换当前文档
const handleReplace = () => {
  const content = editorRef.value?.getContent() || currentContent.value;
  if (!content) {
    ElMessage.warning('暂无内容可替换');
    return;
  }
  // 获取 JSON 格式内容
  const contentJson = editorRef.value?.getJSON?.() || null;
  emit('replace', { content, contentJson });
};

// 追加到当前文档
const handleAppend = () => {
  const content = editorRef.value?.getContent() || currentContent.value;
  if (!content) {
    ElMessage.warning('暂无内容可追加');
    return;
  }
  // 获取 JSON 格式内容（追加时可能需要合并）
  const contentJson = editorRef.value?.getJSON?.() || null;
  emit('append', { content, contentJson });
};

// 暴露方法给父组件
defineExpose({
  triggerOrganize,
  editorRef
});
</script>

<template>
  <div class="output-tab">
    <div class="output-header">
      <h3 class="output-title">整理结果</h3>
      <div class="output-actions">
        <button
          class="organize-action-btn"
          @click="copyToClipboard"
          :disabled="isStreaming || !hasContent"
          title="复制到剪贴板"
        >
          <Copy class="action-icon" />
          复制
        </button>
        <button
          class="organize-action-btn"
          @click="downloadAsMarkdown"
          :disabled="isStreaming || !hasContent"
          title="下载为 Markdown"
        >
          <Download class="action-icon" />
          下载
        </button>
        <button
          class="organize-action-btn"
          @click="showSaveDialog"
          :disabled="isStreaming || !hasContent"
          title="保存为新文档"
        >
          <Save class="action-icon" />
          保存为新文档
        </button>
        <div class="action-divider"></div>
        <button
          class="organize-action-btn btn-warning"
          @click="handleReplace"
          :disabled="isStreaming || !hasContent"
          title="替换当前文档内容"
        >
          <Replace class="action-icon" />
          替换当前文档
        </button>
        <button
          class="organize-action-btn btn-primary"
          @click="handleAppend"
          :disabled="isStreaming || !hasContent"
          title="追加到当前文档末尾"
        >
          <Plus class="action-icon" />
          追加到文档
        </button>
      </div>
    </div>

    <div class="output-content">
      <!-- 编辑器组件 - 始终显示，像正常文档编辑器一样 -->
      <DocumentOrganizeEditor
        ref="editorRef"
        :isLoading="isStreaming"
        @stream-start="handleStreamStart"
        @stream-end="handleStreamEnd"
        @stream-error="handleStreamError"
      />
    </div>

    <!-- 保存表单弹窗 -->
    <transition name="fade">
      <div v-if="showSaveForm" class="save-dialog-overlay" @click="cancelSave">
        <div class="save-dialog" @click.stop>
          <h3 class="dialog-title">保存为新文档</h3>
          <div class="dialog-content">
            <label class="dialog-label">文档标题</label>
            <input
              v-model="newDocTitle"
              type="text"
              class="dialog-input"
              placeholder="输入文档标题"
              @keyup.enter="saveAsNewDocument"
            />
          </div>
          <div class="dialog-actions">
            <button class="dialog-btn cancel" @click="cancelSave" :disabled="isSaving">
              取消
            </button>
            <button class="dialog-btn confirm" @click="saveAsNewDocument" :disabled="isSaving">
              <Loader2 v-if="isSaving" class="btn-icon spinning" />
              <Save v-else class="btn-icon" />
              {{ isSaving ? '保存中...' : '保存' }}
            </button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped lang="less">
.output-tab {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.output-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 32px;
  border-bottom: 1px solid var(--color-border, #e5e7eb);
  flex-wrap: wrap;
  gap: 12px;
}

.output-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary, #1f2937);
}

.output-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
}

.action-divider {
  width: 1px;
  height: 24px;
  background-color: var(--color-border, #e5e7eb);
  margin: 0 4px;
}

.organize-action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 16px;
  background-color: var(--color-bg-secondary, #f9fafb);
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  color: var(--color-text-primary, #1f2937);
  transition: all 0.2s;
  white-space: nowrap;
  flex-shrink: 0;
  line-height: 1.5;

  &:hover:not(:disabled) {
    background-color: var(--color-bg-tertiary, #f3f4f6);
    border-color: var(--color-text-tertiary, #9ca3af);
  }

  &.btn-primary {
    background-color: var(--color-primary, #f08080);
    color: #ffffff;
    border-color: var(--color-primary, #f08080);

    &:hover:not(:disabled) {
      opacity: 0.9;
    }
  }

  &.btn-warning {
    background-color: #fef3c7;
    color: #92400e;
    border-color: #fcd34d;

    &:hover:not(:disabled) {
      background-color: #fde68a;
    }
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.action-icon {
  width: 16px;
  height: 16px;
}

.output-content {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
}

.output-editor {
  flex: 1;
  overflow: hidden;
  padding: 16px 32px;
}

.empty-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--color-bg-primary, #ffffff);
  pointer-events: none;
}

.empty-text {
  margin: 0;
  font-size: 14px;
  color: var(--color-text-tertiary, #9ca3af);
  text-align: center;
}

// 保存对话框
.save-dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 4000;
}

.save-dialog {
  background-color: var(--color-bg-primary, #ffffff);
  border-radius: 12px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  width: 90%;
  max-width: 480px;
  padding: 24px;
}

.dialog-title {
  margin: 0 0 20px 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary, #1f2937);
}

.dialog-content {
  margin-bottom: 24px;
}

.dialog-label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary, #1f2937);
}

.dialog-input {
  width: 100%;
  padding: 10px 14px;
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 6px;
  font-size: 14px;
  color: var(--color-text-primary, #1f2937);
  background-color: var(--color-bg-primary, #ffffff);
  transition: all 0.2s;

  &:focus {
    outline: none;
    border-color: var(--color-primary, #f08080);
    box-shadow: 0 0 0 3px rgba(240, 128, 128, 0.1);
  }
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.dialog-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;

  &.cancel {
    background-color: var(--color-bg-secondary, #f9fafb);
    color: var(--color-text-primary, #1f2937);

    &:hover:not(:disabled) {
      background-color: var(--color-bg-tertiary, #f3f4f6);
    }
  }

  &.confirm {
    background-color: var(--color-primary, #f08080);
    color: #ffffff;

    &:hover:not(:disabled) {
      opacity: 0.9;
    }
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.btn-icon {
  width: 16px;
  height: 16px;

  &.spinning {
    animation: spin 1s linear infinite;
  }
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

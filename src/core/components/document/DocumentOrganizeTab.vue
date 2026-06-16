<script setup lang="ts">
import { ref, computed } from 'vue';
import { Sparkles, RotateCcw, Eye, X } from 'lucide-vue-next';
import { ElMessage } from 'element-plus';

interface Props {
  systemPrompt: string;
  userPrompt: string;
  documentContent?: string; // 文档内容，用于预览上下文
}

interface Emits {
  (e: 'update:systemPrompt', value: string): void;
  (e: 'update:userPrompt', value: string): void;
  (e: 'organize', options: { systemPrompt: string; userPrompt: string }): void;
  (e: 'preview-context'): void; // 请求预览上下文
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 上下文预览弹窗
const showContextPreview = ref(false);

// 完整的上下文内容
const fullContext = computed(() => {
  if (!props.documentContent) return '';
  return `${props.userPrompt}\n\n以下是需要整理的文档内容：\n\n${props.documentContent}`;
});

// 默认系统提示词
const defaultSystemPrompt = `你是一个专业的文档整理助手。你的任务是：
1. 分析用户提供的文档内容
2. 根据用户的要求进行整理、总结或重构
3. 保持原文的核心信息和逻辑结构
4. 使用清晰、专业的语言
5. 输出格式为 Markdown`;

// 本地状态
const localSystemPrompt = ref(props.systemPrompt || defaultSystemPrompt);
const localUserPrompt = ref(props.userPrompt);

// 更新父组件
const updateSystemPrompt = (value: string) => {
  localSystemPrompt.value = value;
  emit('update:systemPrompt', value);
};

const updateUserPrompt = (value: string) => {
  localUserPrompt.value = value;
  emit('update:userPrompt', value);
};

// 重置系统提示词
const resetSystemPrompt = () => {
  updateSystemPrompt(defaultSystemPrompt);
};

// 处理整理
const handleOrganize = () => {
  emit('organize', {
    systemPrompt: localSystemPrompt.value,
    userPrompt: localUserPrompt.value
  });
};

// 查看上下文
const handlePreviewContext = () => {
  emit('preview-context');
  showContextPreview.value = true;
};

// 关闭预览
const closePreview = () => {
  showContextPreview.value = false;
};
</script>

<template>
  <div class="organize-tab">
    <div class="organize-header">
      <h3 class="organize-title">AI 整理设置</h3>
      <p class="organize-desc">配置 AI 的系统提示词和整理要求</p>
    </div>

    <div class="organize-content">
      <!-- 系统提示词 -->
      <div class="form-group">
        <div class="form-label-row">
          <label class="form-label">系统提示词</label>
          <button class="reset-btn" @click="resetSystemPrompt" title="重置为默认">
            <RotateCcw class="reset-icon" />
            重置
          </button>
        </div>
        <textarea
          :value="localSystemPrompt"
          @input="updateSystemPrompt(($event.target as HTMLTextAreaElement).value)"
          class="form-textarea"
          placeholder="输入系统提示词..."
          rows="6"
        ></textarea>
      </div>

      <!-- 用户提示词 -->
      <div class="form-group">
        <label class="form-label">整理要求</label>
        <textarea
          :value="localUserPrompt"
          @input="updateUserPrompt(($event.target as HTMLTextAreaElement).value)"
          class="form-textarea large"
          placeholder="请描述你希望如何整理这些文档，例如：&#10;- 总结每个章节的核心内容&#10;- 提取关键要点并分类&#10;- 重新组织文档结构&#10;- 生成思维导图大纲"
          rows="10"
        ></textarea>
      </div>

      <!-- 操作按钮 -->
      <div class="form-actions">
        <button class="preview-btn" @click="handlePreviewContext">
          <Eye class="btn-icon" />
          查看上下文
        </button>
        <button class="organize-btn" @click="handleOrganize">
          <Sparkles class="btn-icon" />
          开始整理
        </button>
      </div>
    </div>
  </div>

  <!-- 上下文预览弹窗 -->
  <transition name="modal-fade">
    <div v-if="showContextPreview" class="context-preview-overlay" @click="closePreview">
      <div class="context-preview-modal" @click.stop>
        <div class="preview-header">
          <h3 class="preview-title">上下文预览</h3>
          <button class="close-btn" @click="closePreview">
            <X class="close-icon" />
          </button>
        </div>
        <div class="preview-content">
          <div class="preview-section">
            <h4 class="section-title">系统提示词</h4>
            <pre class="preview-text">{{ localSystemPrompt }}</pre>
          </div>
          <div class="preview-section">
            <h4 class="section-title">用户提示词 + 文档内容</h4>
            <pre class="preview-text">{{ fullContext }}</pre>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<style scoped lang="less">
.organize-tab {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.organize-header {
  padding: 24px 32px;
  border-bottom: 1px solid var(--color-border, #e5e7eb);
}

.organize-title {
  margin: 0 0 8px 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary, #1f2937);
}

.organize-desc {
  margin: 0;
  font-size: 14px;
  color: var(--color-text-secondary, #6b7280);
}

.organize-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px 32px;
}

.form-group {
  margin-bottom: 24px;

  &:last-child {
    margin-bottom: 0;
  }
}

.form-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.form-label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary, #1f2937);
}

.reset-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 12px;
  background: none;
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  color: var(--color-text-secondary, #6b7280);
  transition: all 0.2s;

  &:hover {
    background-color: var(--color-bg-secondary, #f9fafb);
    border-color: var(--color-text-tertiary, #9ca3af);
  }
}

.reset-icon {
  width: 14px;
  height: 14px;
}

.form-textarea {
  width: 100%;
  padding: 12px 16px;
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 8px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--color-text-primary, #1f2937);
  background-color: var(--color-bg-primary, #ffffff);
  resize: vertical;
  font-family: inherit;
  transition: all 0.2s;

  &:focus {
    outline: none;
    border-color: var(--color-primary, #f08080);
    box-shadow: 0 0 0 3px rgba(240, 128, 128, 0.1);
  }

  &::placeholder {
    color: var(--color-text-tertiary, #9ca3af);
  }

  &.large {
    min-height: 200px;
  }
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid var(--color-border, #e5e7eb);
}

.preview-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  background-color: var(--color-bg-secondary, #f9fafb);
  color: var(--color-text-primary, #1f2937);
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background-color: var(--color-bg-tertiary, #f3f4f6);
    border-color: var(--color-text-tertiary, #9ca3af);
  }

  &:active {
    transform: translateY(0);
  }
}

.organize-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  background-color: var(--color-primary, #f08080);
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    opacity: 0.9;
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(240, 128, 128, 0.3);
  }

  &:active {
    transform: translateY(0);
  }
}

.btn-icon {
  width: 16px;
  height: 16px;
}

// 上下文预览弹窗样式
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.25s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.context-preview-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 4000;
  backdrop-filter: blur(4px);
}

.context-preview-modal {
  background-color: var(--color-bg-primary, #ffffff);
  border-radius: 12px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  width: 90%;
  max-width: 900px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.preview-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid var(--color-border, #e5e7eb);
}

.preview-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary, #1f2937);
}

.close-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: none;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  color: var(--color-text-secondary, #6b7280);
  transition: all 0.2s;

  &:hover {
    background-color: var(--color-bg-hover, rgba(0, 0, 0, 0.05));
    color: var(--color-text-primary, #1f2937);
  }
}

.close-icon {
  width: 18px;
  height: 18px;
}

.preview-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

.preview-section {
  margin-bottom: 24px;

  &:last-child {
    margin-bottom: 0;
  }
}

.section-title {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-primary, #1f2937);
}

.preview-text {
  margin: 0;
  padding: 16px;
  background-color: var(--color-bg-secondary, #f9fafb);
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 8px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--color-text-primary, #1f2937);
  white-space: pre-wrap;
  word-wrap: break-word;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  max-height: 400px;
  overflow-y: auto;
}
</style>

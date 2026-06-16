<template>
  <div class="flash-input-form styled-wrapper" :class="{ 'dark-theme': isDarkTheme }">
    <!-- 使用FlashEditor -->
    <div class="editor-container">
      <FlashEditor
        ref="flashEditorRef"
        v-model="localContent"
        format="markdown"
        :theme="isDarkTheme ? 'dark' : 'light'"
        :image="imageConfig"
        class="borderless-editor"
      />
    </div>

    <!-- 底部工具栏 -->
    <div class="editor-footer">
      <!-- 左侧：标签输入 -->
      <div class="left-tools">
        <TagInput
          ref="tagInputRef"
          v-model="localTags"
          :module-types="['FLASH', 'GLOBAL']"
        />
      </div>

      <!-- 右侧工具栏 -->
      <div class="right-tools">
        <!-- 优先级选择器 -->
        <div class="priority-selector">
          <button 
            v-for="level in priorityLevels" 
            :key="level.value"
            class="priority-btn"
            :class="{ active: priority === level.value }"
            @click="priority = level.value"
            :title="level.label"
          >
            {{ level.icon }}
          </button>
        </div>

        <!-- 发送按钮 -->
        <button 
          class="submit-arrow-btn"
          :class="{ disabled: !hasContent }"
          @click="handleSubmitClick"
          :disabled="!hasContent"
        >
          <ArrowUp :size="20" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, inject, watch, nextTick, type Ref } from 'vue';
import { FlashEditor } from 'lianshu-editor';
import TagInput, { type Tag } from '@/core/components/common/TagInput.vue';
import { ArrowUp } from 'lucide-vue-next';
import 'lianshu-editor/style.css';
import { uploadDocumentFile } from '@/api/admin/oss/ossAPI.ts';
import { errorMessage } from '@/core/utils/messageUtils';
import { saveNewDraft, loadNewDraft, clearNewDraft } from '@/core/composables/useFlashDraft';

// 注入主题状态
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));

interface Props {
  date?: Date;
  rows?: number;
  showSubmitButton?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  rows: 3,
  showSubmitButton: true,
});

const emit = defineEmits<{
  submit: [{
    contentMd: string;
    priority: number;
    tags: Tag[];
  }];
}>();

const flashEditorRef = ref<InstanceType<typeof FlashEditor>>();
const tagInputRef = ref<InstanceType<typeof TagInput> | null>(null);
const localContent = ref(''); // Markdown 格式，空字符串即可
const localTags = ref<Tag[]>([]);
const priority = ref(2); // 默认中优先级

// 防抖函数
function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  return function (this: any, ...args: Parameters<T>) {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

// 防抖保存草稿
const debouncedSaveDraft = debounce(() => {
  if (hasContent.value) {
    console.log('⏰ [FlashInputForm] 触发自动保存草稿');
    saveNewDraft(localContent.value, localTags.value, priority.value);
  } else {
    console.log('🗑️ [FlashInputForm] 内容为空，清除草稿');
    clearNewDraft();
  }
}, 500);

// 监听内容变化，自动保存草稿
watch([localContent, localTags, priority], () => {
  debouncedSaveDraft();
}, { deep: true });

// 优先级选项
const priorityLevels = [
  { value: 1, label: '低优先级', icon: '🔵' },
  { value: 2, label: '中优先级', icon: '🟡' },
  { value: 3, label: '高优先级', icon: '🔴' },
];

// 是否有内容
const hasContent = computed(() => {
  const text = flashEditorRef.value?.getText?.() || '';
  return text.trim().length > 0;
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

// 图片上传配置
const imageConfig = computed(() => {
  return {
    uploader: customImageUploader,
    maxSize: 30,
    acceptTypes: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    onError: errorMessage
  };
});

// 点击发送按钮
const handleSubmitClick = () => {
  console.log('handleSubmitClick called, hasContent:', hasContent.value);
  if (!hasContent.value) return;
  handleSaveFlash();
};

// 保存闪念
const handleSaveFlash = () => {
  const mdContent = localContent.value || '';

  console.log('🔍 handleSaveFlash - localContent.value:', localContent.value);
  console.log('🔍 handleSaveFlash - mdContent:', mdContent);
  console.log('🔍 handleSaveFlash - mdContent.trim():', mdContent.trim());

  if (!mdContent.trim()) {
    console.log('⚠️ mdContent is empty, returning');
    return;
  }

  console.log('✅ Emitting submit event with:', {
    contentMd: mdContent,
    priority: priority.value,
    tags: localTags.value,
  });

  emit('submit', {
    contentMd: mdContent,
    priority: priority.value,
    tags: localTags.value,
  });

  resetForm();
};

// 重置表单
const resetForm = () => {
  console.log('🔄 [FlashInputForm] 重置表单，清除草稿');
  localContent.value = '';
  localTags.value = [];
  priority.value = 2;
  clearNewDraft(); // 清除草稿

  // 手动清空编辑器内容
  nextTick(() => {
    if (flashEditorRef.value?.editor) {
      flashEditorRef.value.editor.commands.clearContent();
      console.log('✅ [FlashInputForm] 编辑器内容已清空');
    }
  });
};

// 暴露focus方法给父组件
defineExpose({
  focus: () => flashEditorRef.value?.editor?.commands.focus('end'),
});

onMounted(() => {
  // 恢复草稿
  console.log('🔍 [FlashInputForm] 组件挂载，尝试恢复草稿');
  const draft = loadNewDraft();
  if (draft && draft.contentMd) {
    console.log('✅ [FlashInputForm] 恢复草稿成功');
    localContent.value = draft.contentMd;
    localTags.value = draft.tags;
    priority.value = draft.priority || 2;
  } else {
    console.log('ℹ️ [FlashInputForm] 无草稿需要恢复');
  }

  setTimeout(() => {
    flashEditorRef.value?.editor?.commands.focus('end');
  }, 100);
});
</script>

<style scoped>
.styled-wrapper {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.02);
  transition: all 0.2s;
  display: flex;
  flex-direction: column;
  gap: 0;
  overflow: visible;
}

.styled-wrapper:focus-within {
  border-color: #3B82F6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.editor-container {
  padding: 4px;
}

.borderless-editor {
  border: none !important;
  background: transparent !important;
  box-shadow: none !important;
  outline: none !important;
  padding: 0 !important;
}

.borderless-editor :deep(*:not(input[type="checkbox"])) {
  border: none !important;
  box-shadow: none !important;
  outline: none !important;
}

.borderless-editor :deep(.flash-editor) {
  min-height: 120px !important;
  padding: 8px 12px !important;
}

.borderless-editor :deep(.ProseMirror) {
  color: var(--color-text-primary) !important;
  caret-color: var(--color-text-primary) !important;
}

.borderless-editor :deep(.ProseMirror p) {
  color: var(--color-text-primary) !important;
}

.borderless-editor :deep(.ProseMirror *) {
  color: inherit !important;
}

.borderless-editor :deep(.ProseMirror p.is-editor-empty:first-child::before) {
  color: var(--color-text-tertiary) !important;
}

/* 终极绝杀：强行给所有列表中的p结尾塞入不可见字符，对抗Webkit“空盒子无列表点”且遇到float时的诡异渲染Bug */
.borderless-editor :deep(.ProseMirror li p::after) {
  content: "\200b" !important;
}

.editor-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  background: var(--color-bg-card);
  border-radius: 0 0 12px 12px;
  height: 48px;
  overflow: visible;
}

.left-tools {
  display: flex;
  align-items: center;
  flex: 1;
  position: relative;
  overflow: visible;
}

.right-tools {
  display: flex;
  align-items: center;
  gap: 12px;
}

/* 优先级选择器 */
.priority-selector {
  display: flex;
  gap: 4px;
  padding: 4px;
  background: var(--color-bg-active);
  border-radius: 8px;
}

.priority-btn {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  opacity: 0.5;
}

.priority-btn:hover {
  background: var(--color-bg-hover);
  opacity: 0.8;
}

.priority-btn.active {
  background: white;
  opacity: 1;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

/* 发送箭头按钮 */
.submit-arrow-btn {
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
}

.submit-arrow-btn:hover:not(.disabled) {
  background: #2563EB;
  transform: translateY(-1px);
}

.submit-arrow-btn.disabled {
  background: #E5E7EB;
  color: #9CA3AF;
  box-shadow: none;
  cursor: not-allowed;
  transform: none;
}
</style>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { Upload, Image as ImageIcon, X, Trash2 } from 'lucide-vue-next';
import { useLocalImageHandler } from '@/core/composables/useLocalImageHandler';

const props = defineProps<{
  visible: boolean;
  cover?: string;
  knowledgeBaseId: string;
  documentId?: string;
}>();

const emit = defineEmits<{
  (e: 'update:cover', url: string): void;
  (e: 'close'): void;
}>();

const { saveImage } = useLocalImageHandler(props.knowledgeBaseId, props.documentId);
const fileInput = ref<HTMLInputElement | null>(null);
const uploading = ref(false);
const isDragOver = ref(false);

const triggerUpload = () => {
  fileInput.value?.click();
};

const handleFileChange = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) {
    await processFile(file);
  }
  input.value = '';
};

const processFile = async (file: File) => {
  if (!file.type.startsWith('image/')) return;

  console.log('[DocumentCoverUploader] 开始处理图片:', file.name);
  console.log('[DocumentCoverUploader] knowledgeBaseId:', props.knowledgeBaseId);

  try {
    uploading.value = true;
    const url = await saveImage(file);
    console.log('[DocumentCoverUploader] 图片上传成功，URL:', url);
    if (url) {
      emit('update:cover', url);
      // 上传成功后不自动关闭，让用户看到结果？或者自动关闭？
      // 用户需求：冒出一个图片上传框。
      // 保持打开比较好，用户可能想确认。
    }
  } catch (e) {
    console.error('[DocumentCoverUploader] 上传失败:', e);
  } finally {
    uploading.value = false;
  }
};

// 粘贴处理
const handlePaste = async (event: ClipboardEvent) => {
  if (!props.visible) return;
  
  const items = event.clipboardData?.items;
  if (items) {
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          await processFile(file);
          return;
        }
      }
    }
  }
};

// 拖拽处理
const handleDrop = async (event: DragEvent) => {
  event.preventDefault();
  isDragOver.value = false;
  
  const files = event.dataTransfer?.files;
  if (files && files.length > 0) {
    await processFile(files[0]);
  }
};

const handleDragOver = (event: DragEvent) => {
  event.preventDefault();
  isDragOver.value = true;
};

const handleDragLeave = (event: DragEvent) => {
  event.preventDefault();
  isDragOver.value = false;
};

const removeCover = () => {
  emit('update:cover', '');
};

onMounted(() => {
  document.addEventListener('paste', handlePaste);
});

onUnmounted(() => {
  document.removeEventListener('paste', handlePaste);
});
</script>

<template>
  <div v-if="visible" class="cover-uploader-wrapper">
    <div 
      class="upload-area"
      :class="{ 'is-drag-over': isDragOver, 'has-cover': !!cover }"
      @click="triggerUpload"
      @drop="handleDrop"
      @dragover="handleDragOver"
      @dragleave="handleDragLeave"
    >
      <div v-if="uploading" class="upload-state">
        <div class="loading-spinner"></div>
        <span>上传中...</span>
      </div>
      
      <div v-else-if="cover" class="preview-state">
        <img :src="cover" class="preview-img" />
        <div class="actions-overlay">
           <button class="action-btn" @click.stop="triggerUpload">
             <Upload :size="16" />
             <span>更换</span>
           </button>
           <button class="action-btn danger" @click.stop="removeCover">
             <Trash2 :size="16" />
             <span>移除</span>
           </button>
        </div>
      </div>
      
      <div v-else class="empty-state">
        <ImageIcon :size="24" class="icon" />
        <div class="text-group">
          <span class="primary-text">点击上传封面</span>
          <span class="secondary-text">或将图片拖拽/粘贴到此处</span>
        </div>
      </div>
      
      <input
        ref="fileInput"
        type="file"
        accept="image/*"
        class="hidden-input"
        @change="handleFileChange"
      />
    </div>
    
    <!-- 取消按钮 - 右上角 -->
    <button class="cancel-btn" @click="emit('close')" title="取消">
      <X :size="18" />
    </button>
  </div>
</template>

<style scoped>
.cover-uploader-wrapper {
  width: 100%;
  padding: 12px 24px;
  background-color: var(--color-bg-primary);
  border-bottom: 1px solid var(--color-border);
  animation: slide-down 0.2s ease-out;
  position: relative;
}

/* 取消按钮 - 右上角 */
.cancel-btn {
  position: absolute;
  top: 16px;
  right: 28px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: none;
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.15s;
  z-index: 10;
}

.cancel-btn:hover {
  background: rgba(0, 0, 0, 0.7);
}

@keyframes slide-down {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.upload-area {
  width: 100%;
  height: 160px;
  border: 2px dashed var(--color-border);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  background-color: var(--color-bg-secondary);
  position: relative;
  overflow: hidden;
}

.upload-area:hover, .upload-area.is-drag-over {
  border-color: var(--color-primary);
  background-color: var(--color-bg-hover);
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: var(--color-text-tertiary);
}

.text-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.primary-text {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-secondary);
}

.secondary-text {
  font-size: 12px;
}

.hidden-input {
  display: none;
}

.preview-state {
  width: 100%;
  height: 100%;
  position: relative;
}

.preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.actions-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  opacity: 0;
  transition: opacity 0.2s;
}

.upload-area:hover .actions-overlay {
  opacity: 1;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 6px;
  border: none;
  background: white;
  color: #333;
  font-size: 13px;
  cursor: pointer;
  transition: transform 0.1s;
}

.action-btn:hover {
  transform: scale(1.05);
}

.action-btn.danger {
  background: #fee2e2;
  color: #ef4444;
}

.loading-spinner {
  width: 24px;
  height: 24px;
  border: 2px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-bottom: 8px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.upload-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  color: var(--color-text-secondary);
}
</style>

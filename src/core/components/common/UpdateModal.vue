<template>
  <div class="update-modal" v-if="visible">
    <div class="modal-content" :class="{ 'dark': isDarkMode }">
      <!-- Header Image/Icon -->
      <div class="modal-header-image">
        <div class="update-icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
        </div>
      </div>

      <div class="modal-body">
        <h2 class="title">发现新版本 {{ version }}</h2>
        <p class="subtitle">炼书有新的修炼成果了！</p>

        <!-- Release Notes -->
        <div class="release-notes">
          <div class="notes-content" v-html="formattedNotes"></div>
        </div>

        <!-- Progress Bar -->
        <div class="progress-section" v-if="isDownloading">
          <div class="progress-info">
            <span>{{ progressStatus }}</span>
            <span>{{ progressPercent }}%</span>
          </div>
          <div class="progress-bar-bg">
            <div class="progress-bar-fill" :style="{ width: progressPercent + '%' }"></div>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <button 
          class="btn btn-secondary" 
          @click="onClose" 
          :disabled="isDownloading"
        >
          暂不更新
        </button>
        <button 
          class="btn btn-primary" 
          @click="onUpdate" 
          :disabled="isDownloading"
        >
          {{ isDownloading ? '正在下载...' : '立即更新' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import MarkdownIt from 'markdown-it';

const props = defineProps<{
  visible: boolean;
  version: string;
  notes: string;
  isDownloading: boolean;
  progress: number;
  total: number;
  isDarkMode: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'update'): void;
}>();

const md = new MarkdownIt();

const formattedNotes = computed(() => {
  return props.notes ? md.render(props.notes) : '暂无更新日志';
});

const progressPercent = computed(() => {
  if (!props.total) return 0;
  return Math.min(100, Math.round((props.progress / props.total) * 100));
});

const progressStatus = computed(() => {
  if (props.total > 0) {
    const loadedMB = (props.progress / 1024 / 1024).toFixed(1);
    const totalMB = (props.total / 1024 / 1024).toFixed(1);
    return `${loadedMB}MB / ${totalMB}MB`;
  }
  return '准备中...';
});

const onClose = () => {
  if (!props.isDownloading) {
    emit('close');
  }
};

const onUpdate = () => {
  emit('update');
};
</script>

<style scoped>
.update-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.modal-content {
  width: 400px;
  background-color: #ffffff;
  border-radius: 16px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: all 0.3s ease;
  animation: slideIn 0.3s ease-out;
}

.modal-content.dark {
  background-color: #1e1e1e;
  color: #fff;
}

@keyframes slideIn {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.modal-header-image {
  height: 120px;
  background: linear-gradient(135deg, #FF7858 0%, #FF9D6C 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.update-icon {
  color: white;
  background: rgba(255, 255, 255, 0.2);
  padding: 16px;
  border-radius: 50%;
  backdrop-filter: blur(4px);
}

.modal-body {
  padding: 24px;
}

.title {
  font-size: 20px;
  font-weight: 600;
  margin: 0 0 8px 0;
  color: #333;
}

.dark .title { color: #fff; }

.subtitle {
  font-size: 14px;
  color: #666;
  margin-bottom: 20px;
}

.dark .subtitle { color: #aaa; }

.release-notes {
  max-height: 200px;
  overflow-y: auto;
  background-color: #f5f7fa;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 20px;
  font-size: 14px;
  line-height: 1.6;
}

.dark .release-notes {
  background-color: #2d2d2d;
  color: #ddd;
}

/* Scrollbar styling */
.release-notes::-webkit-scrollbar {
  width: 6px;
}
.release-notes::-webkit-scrollbar-track {
  background: transparent;
}
.release-notes::-webkit-scrollbar-thumb {
  background-color: #ccc;
  border-radius: 3px;
}
.dark .release-notes::-webkit-scrollbar-thumb {
  background-color: #555;
}

.progress-section {
  margin-top: 10px;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #666;
  margin-bottom: 6px;
}

.dark .progress-info { color: #aaa; }

.progress-bar-bg {
  width: 100%;
  height: 6px;
  background-color: #eee;
  border-radius: 3px;
  overflow: hidden;
}

.dark .progress-bar-bg { background-color: #333; }

.progress-bar-fill {
  height: 100%;
  background-color: #FF7858;
  transition: width 0.3s ease;
}

.modal-footer {
  padding: 16px 24px;
  border-top: 1px solid #eee;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.dark .modal-footer { border-top-color: #333; }

.btn {
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  border: none;
  transition: all 0.2s;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  background-color: #f5f5f5;
  color: #666;
}

.dark .btn-secondary {
  background-color: #333;
  color: #aaa;
}

.btn-secondary:hover:not(:disabled) {
  background-color: #ebebeb;
}

.dark .btn-secondary:hover:not(:disabled) {
  background-color: #444;
}

.btn-primary {
  background-color: #FF7858;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background-color: #e66a4c;
}
</style>

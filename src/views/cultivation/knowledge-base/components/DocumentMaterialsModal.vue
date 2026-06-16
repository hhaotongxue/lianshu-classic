<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="visible" class="doc-materials-overlay" @click.self="close">
        <div class="doc-materials-dialog" @click.stop>
          <!-- 头部 -->
          <div class="doc-materials-header">
            <div class="header-left">
              <Flower :size="18" class="header-icon" />
              <span class="header-title">文档素材</span>
            </div>
            <button class="close-btn" @click="close">
              <X :size="18" />
            </button>
          </div>

          <!-- 主体：使用 MaterialsView 组件 -->
          <div class="doc-materials-body">
            <MaterialsView
              v-if="docDirPath"
              :dir-path="docDirPath"
              :knowledge-base-id="knowledgeBaseId"
              source-type="KNOWLEDGE_BASE"
            />
            <div v-else class="materials-loading">
              <div class="spinner"></div>
              <span>加载中...</span>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { X, Flower } from 'lucide-vue-next';
import MaterialsView from './MaterialsView.vue';
import { getDocMaterialsDir } from '@/core/workspace/materials-storage';

const props = defineProps<{
  visible: boolean;
  documentId: string;
  knowledgeBaseId: string;
}>();

const emit = defineEmits(['update:visible']);

const docDirPath = ref('');

// 关闭弹窗
const close = () => {
  emit('update:visible', false);
};

// 监听 visible + documentId 变化，计算文档素材目录路径
watch(
  () => [props.visible, props.documentId, props.knowledgeBaseId],
  async ([visible, docId, kbId]) => {
    if (visible && docId && kbId) {
      docDirPath.value = await getDocMaterialsDir(kbId as string, docId as string);
    } else {
      docDirPath.value = '';
    }
  },
  { immediate: true }
);
</script>

<style scoped>
/* ==================== 弹窗容器 ==================== */
.doc-materials-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.doc-materials-dialog {
  width: 85%;
  max-width: 1200px;
  height: 85vh;
  background: var(--color-bg-primary, #fff);
  border-radius: 14px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* ==================== 头部 ==================== */
.doc-materials-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  border-bottom: 1px solid var(--color-border, #eee);
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.header-icon {
  color: var(--color-primary, #6366f1);
}

.header-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary, #1a1a1a);
}

.close-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-text-secondary, #666);
  transition: all 0.15s;
}
.close-btn:hover {
  background: var(--color-bg-secondary, #f5f5f5);
  color: var(--color-text-primary, #1a1a1a);
}

/* ==================== 主体 ==================== */
.doc-materials-body {
  flex: 1;
  display: flex;
  overflow: hidden;
}

/* 加载 */
.materials-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 60px 0;
  color: var(--color-text-tertiary, #999);
  gap: 12px;
}
.spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--color-border, #eee);
  border-top-color: var(--color-primary, #6366f1);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* ==================== 过渡动画 ==================== */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

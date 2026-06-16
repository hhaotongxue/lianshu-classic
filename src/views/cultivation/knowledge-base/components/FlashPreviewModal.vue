<template>
  <Teleport to="body">
    <div v-if="visible" class="flash-preview-overlay" @click.self="close">
      <div class="flash-preview-modal" ref="modalRef">
        <!-- 头部 -->
        <div class="preview-header">
          <div class="preview-header-left">
            <Lightbulb :size="18" class="preview-icon" />
            <span class="preview-title">闪念预览</span>
          </div>
          <button class="preview-close" @click="close">
            <X :size="18" />
          </button>
        </div>

        <!-- 内容 -->
        <div class="preview-body">
          <div v-if="loading" class="preview-loading">加载中...</div>
          <div v-else-if="flashData">
            <!-- 标题 -->
            <div v-if="flashData.title" class="preview-flash-title">{{ flashData.title }}</div>
            <!-- 正文 -->
            <div class="preview-flash-content" v-html="flashData.content || '（无内容）'"></div>
            <!-- 元信息 -->
            <div class="preview-meta">
              <span v-if="flashData.createTime" class="meta-item">
                {{ formatDate(flashData.createTime) }}
              </span>
              <span v-if="flashData.done" class="meta-item done-badge">已完成</span>
            </div>
          </div>
          <div v-else class="preview-empty">未找到该闪念</div>
        </div>

        <!-- 底部 -->
        <div class="preview-footer">
          <button class="preview-goto-btn" @click="goToFlash">
            前往闪念页面
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { Lightbulb, X } from 'lucide-vue-next';
import { getFlashByIdAPI } from '@/api/trajectory/flash/flashApi';
import type { Flash } from '@/api/trajectory/flash/flashData';
import { useRouter } from 'vue-router';

const props = defineProps<{
  visible: boolean;
  flashId: string;
}>();

const emit = defineEmits<{
  close: [];
}>();

const router = useRouter();
const loading = ref(false);
const flashData = ref<Flash | null>(null);
const modalRef = ref<HTMLElement>();

const close = () => {
  emit('close');
};

const goToFlash = () => {
  close();
  router.push('/cultivation/flash');
};

const formatDate = (date: Date | string) => {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return `今天 ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  } else if (diffDays === 1) {
    return '昨天';
  } else if (diffDays < 7) {
    return `${diffDays} 天前`;
  } else {
    return d.toLocaleDateString('zh-CN');
  }
};

// 监听 visible 变化，加载数据
watch(() => props.visible, async (isVisible) => {
  if (isVisible && props.flashId) {
    loading.value = true;
    flashData.value = null;
    try {
      const res = await getFlashByIdAPI(props.flashId);
      if (res.code === 200 && res.data) {
        flashData.value = res.data;
      }
    } catch (e) {
      console.error('[FlashPreview] 加载失败:', e);
    } finally {
      loading.value = false;
    }
  }
});
</script>

<style scoped>
.flash-preview-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  animation: fadeIn 0.15s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.flash-preview-modal {
  background: var(--color-bg-card, #fff);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
  width: 90%;
  max-width: 480px;
  max-height: 60vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: slideUp 0.2s ease;
}

@keyframes slideUp {
  from { transform: translateY(12px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

.preview-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-bottom: 1px solid var(--color-border, #e9e9e7);
}

.preview-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.preview-icon {
  color: var(--color-primary, #f59e0b);
}

.preview-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-primary, #37352f);
}

.preview-close {
  background: none;
  border: none;
  padding: 4px;
  cursor: pointer;
  color: var(--color-text-tertiary, #999);
  border-radius: 4px;
  transition: all 0.15s;
  display: flex;
  align-items: center;
}

.preview-close:hover {
  background: var(--color-bg-hover, #f0f0f0);
  color: var(--color-text-primary, #37352f);
}

.preview-body {
  padding: 18px;
  overflow-y: auto;
  flex: 1;
}

.preview-loading,
.preview-empty {
  text-align: center;
  color: var(--color-text-tertiary, #999);
  font-size: 14px;
  padding: 20px 0;
}

.preview-flash-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary, #37352f);
  margin-bottom: 10px;
}

.preview-flash-content {
  font-size: 14px;
  line-height: 1.7;
  color: var(--color-text-secondary, #555);
  word-break: break-word;
}

.preview-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--color-border, #e9e9e7);
}

.meta-item {
  font-size: 12px;
  color: var(--color-text-tertiary, #999);
}

.done-badge {
  background: #dcfce7;
  color: #16a34a;
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: 500;
}

.preview-footer {
  padding: 12px 18px;
  border-top: 1px solid var(--color-border, #e9e9e7);
  display: flex;
  justify-content: flex-end;
}

.preview-goto-btn {
  padding: 6px 16px;
  border: 1px solid var(--color-border, #d1d5db);
  border-radius: 6px;
  background: none;
  font-size: 13px;
  color: var(--color-text-secondary, #555);
  cursor: pointer;
  transition: all 0.15s;
}

.preview-goto-btn:hover {
  background: var(--color-bg-hover, #f0f0f0);
  border-color: var(--color-text-tertiary, #999);
}
</style>

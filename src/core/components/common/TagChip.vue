<template>
  <div class="tag-chip-wrapper">
    <span
      ref="chipRef"
      class="tag-chip"
      :style="{
        backgroundColor: bgColor,
        color: textColor
      }"
      @click="handleClick"
    >
      <slot>{{ tag.name }}</slot>
    </span>

    <!-- 悬浮提示框 -->
    <Teleport to="body">
      <div
        v-if="showPopover"
        ref="popoverRef"
        class="tag-popover"
        :style="popoverStyle"
      >
        <div class="popover-header">
          <span class="popover-tag-name">{{ tag.name }}</span>
          <button class="close-btn" @click="closePopover">
            <X :size="14" />
          </button>
        </div>

        <div v-if="loading" class="popover-loading">
          加载中...
        </div>

        <div v-else-if="contentStats" class="popover-content">
          <div class="stats-summary">
            共 <strong>{{ contentStats.total }}</strong> 项内容
          </div>

          <div v-if="contentStats.total > 0" class="stats-details">
            <div v-if="contentStats.flashCount > 0" class="stat-item">
              <Lightbulb :size="14" class="stat-icon-svg" />
              <span class="stat-text">闪念 {{ contentStats.flashCount }} 个</span>
            </div>
            <div v-if="contentStats.knowledgeBaseCount > 0" class="stat-item">
              <Book :size="14" class="stat-icon-svg" />
              <span class="stat-text">知识库 {{ contentStats.knowledgeBaseCount }} 个</span>
            </div>
            <div v-if="contentStats.documentCount > 0" class="stat-item">
              <FileText :size="14" class="stat-icon-svg" />
              <span class="stat-text">文档 {{ contentStats.documentCount }} 个</span>
            </div>
          </div>

          <div v-else class="empty-hint">
            暂无关联内容
          </div>
        </div>

        <div class="popover-footer">
          <button class="detail-btn" @click="goToDetail">
            查看详情
          </button>
        </div>
      </div>
    </Teleport>

    <!-- 点击外部关闭 -->
    <div v-if="showPopover" class="popover-backdrop" @click="closePopover"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { Lightbulb, Book, FileText, X } from 'lucide-vue-next';
import type { Tag } from '@/core/composables/useGlobalTags';
import { getTagContentAPI } from '@/api/trajectory/tag/tagApi';

const props = defineProps<{
  tag: Tag;
}>();

const router = useRouter();

// 状态
const showPopover = ref(false);
const chipRef = ref<HTMLElement | null>(null);
const popoverRef = ref<HTMLElement | null>(null);
const loading = ref(false);
const contentStats = ref<{
  total: number;
  flashCount: number;
  knowledgeBaseCount: number;
  documentCount: number;
} | null>(null);

// 预定义颜色配置
const colorBlockColors = [
  { name: 'gray', bg: '#9CA3AF', darkBg: '#4B5563', label: '灰色' },
  { name: 'blue', bg: '#3B82F6', darkBg: '#3B82F6', label: '蓝色' },
  { name: 'cyan', bg: '#22D3EE', darkBg: '#0891B2', label: '天蓝' },
  { name: 'green', bg: '#4ADE80', darkBg: '#16A34A', label: '绿色' },
  { name: 'lime', bg: '#A3E635', darkBg: '#65A30D', label: '青柠' },
  { name: 'yellow', bg: '#FACC15', darkBg: '#CA8A04', label: '黄色' },
  { name: 'cream', bg: '#FDE047', darkBg: '#D97706', label: '米黄' },
  { name: 'orange', bg: '#FB923C', darkBg: '#EA580C', label: '橙色' },
  { name: 'pink', bg: '#F472B6', darkBg: '#DB2777', label: '粉色' },
  { name: 'purple', bg: '#C084FC', darkBg: '#9333EA', label: '紫色' },
  { name: 'red', bg: '#F87171', darkBg: '#DC2626', label: '红色' },
];

// 获取标签背景色：统一用 HEX，兼容旧颜色名
const bgColor = computed(() => {
  if (!props.tag.color) return 'rgba(59, 130, 246, 0.1)';

  let hex = props.tag.color;
  if (!hex.startsWith('#')) {
    const colorConfig = colorBlockColors.find(c => c.name === hex);
    hex = colorConfig ? colorConfig.bg : '';
  }
  if (!hex) return 'rgba(59, 130, 246, 0.1)';

  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, 0.15)`;
});

// 获取标签文字颜色：统一用 HEX，兼容旧颜色名
const textColor = computed(() => {
  if (!props.tag.color) return '#3B82F6';

  if (props.tag.color.startsWith('#')) return props.tag.color;

  const colorConfig = colorBlockColors.find(c => c.name === props.tag.color);
  return colorConfig ? colorConfig.bg : '#3B82F6';
});

// Popover 位置样式
const popoverStyle = ref<Record<string, string>>({});

// 计算 Popover 位置
const calculatePopoverPosition = () => {
  if (!chipRef.value) return;

  const rect = chipRef.value.getBoundingClientRect();
  const popoverWidth = 280;
  const popoverHeight = 200; // 预估高度
  const gap = 8;

  // 默认显示在上方
  let top = rect.top - popoverHeight - gap;
  let left = rect.left + rect.width / 2 - popoverWidth / 2;

  // 如果上方空间不足，显示在下方
  if (top < 10) {
    top = rect.bottom + gap;
  }

  // 确保不超出左右边界
  if (left < 10) {
    left = 10;
  } else if (left + popoverWidth > window.innerWidth - 10) {
    left = window.innerWidth - popoverWidth - 10;
  }

  popoverStyle.value = {
    top: `${top}px`,
    left: `${left}px`,
  };
};

// 加载标签内容统计
const loadContentStats = async () => {
  if (!props.tag.id) return;

  loading.value = true;
  try {
    const res = await getTagContentAPI(props.tag.id);
    if (res.code === 200) {
      const flashCount = res.data.flashList?.length || 0;
      const knowledgeBaseCount = res.data.knowledgeBaseList?.length || 0;
      const documentCount = res.data.documentList?.length || 0;

      contentStats.value = {
        total: flashCount + knowledgeBaseCount + documentCount,
        flashCount,
        knowledgeBaseCount,
        documentCount,
      };
    }
  } catch (error) {
    console.error('加载标签内容统计失败:', error);
  } finally {
    loading.value = false;
  }
};

// 点击标签
const handleClick = async (e: MouseEvent) => {
  e.stopPropagation();

  if (showPopover.value) {
    closePopover();
  } else {
    showPopover.value = true;
    await nextTick();
    calculatePopoverPosition();
    loadContentStats();
  }
};

// 关闭 Popover
const closePopover = () => {
  showPopover.value = false;
  contentStats.value = null;
};

// 跳转到详情页
const goToDetail = () => {
  if (props.tag.id) {
    router.push(`/cultivation/tags?tagId=${props.tag.id}`);
    closePopover();
  }
};

// 监听 ESC 键关闭
const handleEscape = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && showPopover.value) {
    closePopover();
  }
};

// 组件挂载时添加键盘监听
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', handleEscape);
}

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleEscape);
  }
});
</script>

<style scoped>
.tag-chip-wrapper {
  display: inline-block;
  position: relative;
}

.tag-chip {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.2s;
  white-space: nowrap;
  cursor: pointer;
}

.tag-chip:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

/* 背景遮罩 */
.popover-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 9999;
  background: transparent;
}

/* Popover 样式 */
.tag-popover {
  position: fixed;
  width: 280px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  z-index: 10000;
  overflow: hidden;
  animation: popoverFadeIn 0.15s ease-out;
}

@keyframes popoverFadeIn {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.popover-header {
  padding: 12px 16px;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-bg-secondary);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.popover-tag-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.close-btn {
  background: transparent;
  border: none;
  padding: 4px;
  cursor: pointer;
  color: var(--color-text-tertiary);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.close-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.popover-content {
  padding: 12px 16px;
  min-height: 80px;
}

.popover-loading {
  padding: 24px 16px;
  text-align: center;
  color: var(--color-text-tertiary);
  font-size: 13px;
}

.stats-summary {
  font-size: 13px;
  color: var(--color-text-secondary);
  margin-bottom: 12px;
}

.stats-summary strong {
  color: var(--color-text-primary);
  font-weight: 600;
}

.stats-details {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--color-text-secondary);
}

.stat-icon-svg {
  color: var(--color-text-tertiary);
}

.stat-text {
  flex: 1;
}

.empty-hint {
  padding: 16px 0;
  text-align: center;
  color: var(--color-text-tertiary);
  font-size: 13px;
}

.popover-footer {
  padding: 12px 16px;
  border-top: 1px solid var(--color-border);
  background: var(--color-bg-page);
}

.detail-btn {
  width: 100%;
  padding: 6px 12px;
  background: transparent;
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.detail-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
  border-color: var(--color-text-tertiary);
}

.detail-btn:active {
  background: var(--color-bg-active);
}
</style>

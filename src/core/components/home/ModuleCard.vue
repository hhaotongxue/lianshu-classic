<template>
  <div class="module-card">
    <!-- 卡片头部 -->
    <div class="card-header">
      <div class="header-left">
        <component :is="iconMap[module.icon]" class="module-icon" />
        <h3 class="module-title">{{ module.name }}</h3>
      </div>
      <div class="header-actions">
        <!-- 固定到菜单按钮 -->
        <button
          class="action-btn"
          :class="{ active: isInMenu }"
          @click.stop="handleToggleMenu"
          :title="isInMenu ? '从菜单栏移除' : '固定到菜单栏'"
        >
          <Pin :size="16" :fill="isInMenu ? 'currentColor' : 'none'" />
        </button>

        <!-- 查看详情按钮 -->
        <button
          class="action-btn detail-btn"
          @click.stop="handleNavigate"
          title="查看详情"
        >
          <ArrowRight :size="16" />
        </button>
      </div>
    </div>

    <!-- 卡片内容 - 概览区域 -->
    <div class="card-content" @click="handleNavigate">
      <!-- 动态加载对应模块的概览组件 -->
      <component
        v-if="overviewComponent"
        :is="overviewComponent"
        :module-id="module.id"
      />

      <!-- 默认占位内容 -->
      <div v-else class="default-overview">
        <p class="overview-description">{{ module.description || '暂无描述' }}</p>
        <div class="overview-placeholder">
          <span>点击查看详情</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { ArrowRight, Pin } from 'lucide-vue-next';
import {
  Sun,
  Newspaper,
  Tag,
  Star,
  TrendingUp,
  Globe,
  Lightbulb,
  SwatchBook,
  BookOpen,
  CalendarCheck,
  FileText,
} from 'lucide-vue-next';
import type { ModuleDefinition } from '@/core/types/moduleConfig.ts';
import { useModuleConfig } from '@/core/composables/useModuleConfig.ts';

// 导入概览组件
import FlashOverview from './overviews/FlashOverview.vue';
import KnowledgeBaseOverview from './overviews/KnowledgeBaseOverview.vue';
import DocumentOverview from './overviews/DocumentOverview.vue';
import ReadingOverview from './overviews/ReadingOverview.vue';
import WorldNewsOverview from './overviews/WorldNewsOverview.vue';
import TagsOverview from './overviews/TagsOverview.vue';
import FavoritesOverview from './overviews/FavoritesOverview.vue';
import GrowthOverview from './overviews/GrowthOverview.vue';
import CheckInOverview from './overviews/CheckInOverview.vue';

const props = defineProps<{
  module: ModuleDefinition;
}>();

const emit = defineEmits<{
  navigate: [route: string];
  toggleMenu: [moduleId: string];
}>();

const { isInMenu: checkIsInMenu } = useModuleConfig();

// 图标映射
const iconMap: Record<string, any> = {
  Sun,
  Newspaper,
  Tag,
  Star,
  TrendingUp,
  Globe,
  Lightbulb,
  SwatchBook,
  BookOpen,
  CalendarCheck,
  FileText,
};

// 概览组件映射（key 与数据库 module_type 保持一致，均为大写）
const overviewComponentMap: Record<string, any> = {
  FLASH: FlashOverview,
  KNOWLEDGE_BASE: KnowledgeBaseOverview,
  DOCUMENT: DocumentOverview,
  READING: ReadingOverview,
  WORLD_NEWS: WorldNewsOverview,
  TAG: TagsOverview,
  FAVORITE: FavoritesOverview,
  GROWTH: GrowthOverview,
  CHECK_IN: CheckInOverview,
};

// 获取对应的概览组件
const overviewComponent = computed(() => {
  return overviewComponentMap[props.module.id];
});

// 检查是否在菜单栏
const isInMenu = computed(() => {
  return checkIsInMenu(props.module.id);
});

// 导航到详情页
const handleNavigate = () => {
  emit('navigate', props.module.route);
};

// 切换菜单栏显示
const handleToggleMenu = () => {
  emit('toggleMenu', props.module.id);
};
</script>

<style scoped>
.module-card {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  overflow: hidden;
  transition: all 0.2s ease;
  cursor: pointer;
}

.module-card:hover {
  border-color: var(--color-divider);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

/* 卡片头部 */
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-bg-card);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.module-icon {
  width: 24px;
  height: 24px;
  color: var(--color-primary);
  flex-shrink: 0;
}

.module-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  border-radius: 6px;
  color: var(--color-text-tertiary);
  cursor: pointer;
  transition: all 0.2s ease;
}

.action-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.action-btn.active {
  color: var(--color-primary);
  background: var(--color-bg-active);
}

.detail-btn:hover {
  color: var(--color-primary);
}

/* 卡片内容 */
.card-content {
  padding: 20px;
  min-height: 200px;
}

/* 默认概览样式 */
.default-overview {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.overview-description {
  font-size: 14px;
  color: var(--color-text-secondary);
  margin: 0;
  line-height: 1.6;
}

.overview-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 120px;
  background: var(--color-bg-secondary);
  border-radius: 8px;
  color: var(--color-text-tertiary);
  font-size: 14px;
}

/* 响应式 */
@media (max-width: 768px) {
  .card-header {
    padding: 12px 16px;
  }

  .module-title {
    font-size: 16px;
  }

  .card-content {
    padding: 16px;
    min-height: 160px;
  }
}
</style>

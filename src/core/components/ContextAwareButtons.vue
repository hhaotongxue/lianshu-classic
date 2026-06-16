<template>
  <div class="context-buttons" v-if="showButtons">
    <div class="buttons-title">可用操作：</div>
    <div class="buttons-container">
      <button 
        v-for="(button, index) in contextButtons" 
        :key="index" 
        class="context-button"
        @click="handleButtonClick(button)"
      >
        <component :is="button.icon" class="button-icon" v-if="button.icon" />
        <span>{{ button.label }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed} from 'vue';
import { useContextStore } from '@/core/stores/contextStore.ts';
import { Calendar, CheckCircle, Clock, List, Settings, Sparkles, Star } from 'lucide-vue-next';

const props = defineProps<{
  onButtonClick: (action: any) => void
}>();

const contextStore = useContextStore();

// 根据当前页面类型生成上下文按钮
const contextButtons = computed(() => {
  const pageType = contextStore.currentPageType;
  const pageData = contextStore.pageDataInfo;
  
  if (pageType === 'product') {
    return [
      { 
        label: '查看详情', 
        action: 'viewDetail',
        icon: Star,
        data: { productId: pageData?.product?.id }
      },
      { 
        label: '添加到购物车', 
        action: 'addToCart',
        icon: CheckCircle,
        data: { product: pageData?.product }
      },
      { 
        label: '查看评价', 
        action: 'viewReviews',
        icon: List,
        data: { productId: pageData?.product?.id }
      }
    ];
  } else if (pageType === 'dashboard') {
    return [
      { 
        label: '查看详细数据', 
        action: 'viewDetailedData',
        icon: Sparkles,
        data: { dashboardId: pageData?.dashboardId }
      },
      { 
        label: '导出报表', 
        action: 'exportReport',
        icon: Settings,
        data: { dashboardData: pageData }
      }
    ];
  } else if (pageType === 'cultivation') {
    return [
      { 
        label: '立即打卡', 
        action: 'checkIn',
        icon: Calendar,
        data: { checkInId: pageData?.checkInId }
      },
      { 
        label: '查看历史记录', 
        action: 'viewHistory',
        icon: Clock,
        data: { userId: pageData?.userId }
      }
    ];
  }
  
  return [];
});

// 是否显示按钮
const showButtons = computed(() => {
  return contextButtons.value.length > 0;
});

// 处理按钮点击
const handleButtonClick = (button: any) => {
  props.onButtonClick({
    action: button.action,
    data: button.data
  });
};
</script>

<style scoped>
.context-buttons {
  margin-top: 16px;
  margin-bottom: 16px;
  background-color: var(--secondary-bg);
  border-radius: 12px;
  padding: 12px;
  animation: fadeIn 0.3s ease;
}

.buttons-title {
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 8px;
  color: var(--muted-text);
}

.buttons-container {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.context-button {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border-radius: 8px;
  background-color: var(--primary-color);
  color: white;
  border: none;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
}

.context-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
  background-color: var(--primary-hover);
}

.button-icon {
  width: 16px;
  height: 16px;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* 暗黑模式 */
:root.dark .context-buttons {
  background-color: rgba(255, 255, 255, 0.05);
}

:root.dark .context-button {
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
}

:root.dark .context-button:hover {
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
}
</style>


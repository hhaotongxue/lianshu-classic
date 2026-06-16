<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { 
  Search, 
  RotateCcw, 
  Trash2,
  FileText,
  Zap,
  Book,
  Tag,
  CalendarCheck,
  BookOpen,
  AlertTriangle
} from 'lucide-vue-next';
import { successMessage, errorMessage } from '@/core/utils/messageUtils';
import { confirmDanger } from '@/core/utils/confirmUtils';
import {
  getDeletedItems,
  restoreItem,
  permanentlyDeleteItem,
  clearAll,
  type RecycleType,
  type RecycleItem
} from '@/api/settings/recycleBinApi';

// 状态
const activeTab = ref<RecycleType>('flash');
const searchQuery = ref('');
const loading = ref(false);
const items = ref<RecycleItem[]>([]);

// tab 配置
const tabs = [
  { id: 'flash' as RecycleType, label: '闪念', icon: Zap },
  { id: 'document' as RecycleType, label: '文档', icon: FileText },
  { id: 'knowledge_base' as RecycleType, label: '知识库', icon: Book },
  { id: 'tag' as RecycleType, label: '标签', icon: Tag },
  { id: 'check_in' as RecycleType, label: '打卡', icon: CalendarCheck },
  { id: 'reading' as RecycleType, label: '阅读', icon: BookOpen },
];

// 格式化删除时间
const formatDeleteTime = (dateStr: string): string => {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      // 今天：显示 HH:MM
      return `今天 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
    } else if (diffDays === 1) {
      return '昨天';
    } else if (diffDays < 7) {
      return `${diffDays}天前`;
    } else {
      // 超过7天，显示完整日期
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      const hours = date.getHours().toString().padStart(2, '0');
      const minutes = date.getMinutes().toString().padStart(2, '0');
      return `${date.getFullYear()}-${month}-${day} ${hours}:${minutes}`;
    }
  } catch {
    return dateStr;
  }
};

// 过滤列表
const filteredItems = computed(() => {
  if (!searchQuery.value) return items.value;

  const query = searchQuery.value.toLowerCase();
  return items.value.filter(item =>
    item.name.toLowerCase().includes(query) ||
    item.originalLocation.toLowerCase().includes(query)
  );
});

// 加载数据
const loadItems = async () => {
  loading.value = true;
  try {
    items.value = await getDeletedItems(activeTab.value);
  } catch (error) {
    console.error('加载回收站数据失败:', error);
    items.value = [];
  } finally {
    loading.value = false;
  }
};

// 切换 tab 时重新加载
watch(activeTab, () => {
  searchQuery.value = '';
  loadItems();
}, { immediate: true });

// 恢复操作
const handleRestore = async (item: RecycleItem) => {
  try {
    await restoreItem(item.type, item.id);
    items.value = items.value.filter(i => i.id !== item.id);
    successMessage(`已恢复: ${item.name}`);
  } catch (error) {
    console.error('恢复失败:', error);
    errorMessage('恢复失败，请重试');
  }
};

// 彻底删除操作
const handleDelete = async (item: RecycleItem) => {
  const confirmed = await confirmDanger(
    `确定要彻底删除 "${item.name}" 吗？此操作不可恢复。`
  );
  if (!confirmed) return;

  try {
    await permanentlyDeleteItem(item.type, item.id);
    items.value = items.value.filter(i => i.id !== item.id);
    successMessage('已彻底删除');
  } catch (error) {
    console.error('彻底删除失败:', error);
    errorMessage('删除失败，请重试');
  }
};

// 清空当前分类
const handleClearAll = async () => {
  const tabLabel = tabs.find(t => t.id === activeTab.value)?.label || '';
  if (filteredItems.value.length === 0) return;

  const confirmed = await confirmDanger(
    `确定要清空所有已删除的${tabLabel}吗？共 ${items.value.length} 项，此操作不可恢复。`,
    '清空回收站'
  );
  if (!confirmed) return;

  try {
    await clearAll(activeTab.value);
    items.value = [];
    successMessage(`已清空全部${tabLabel}回收数据`);
  } catch (error) {
    console.error('清空失败:', error);
    errorMessage('清空失败，请重试');
  }
};
</script>

<template>
  <div class="recycle-bin-panel">
    <div class="panel-header">
      <h3 class="panel-title">回收站</h3>
      <div class="header-right">
        <div class="search-box">
          <Search class="search-icon" />
          <input 
            v-model="searchQuery" 
            type="text" 
            placeholder="搜索..."
            class="search-input"
          >
        </div>
      </div>
    </div>

    <div class="recycle-tabs-wrapper">
      <div class="recycle-tabs">
        <div 
          v-for="tab in tabs"
          :key="tab.id"
          class="tab-item"
          :class="{ active: activeTab === tab.id }"
          @click="activeTab = tab.id"
        >
          <component :is="tab.icon" class="tab-icon" />
          <span>{{ tab.label }}</span>
        </div>
      </div>
      <button 
        v-if="items.length > 0"
        class="clear-all-btn"
        @click="handleClearAll"
      >
        <Trash2 :size="14" />
        清空
      </button>
    </div>

    <div class="recycle-content">
      <div class="recycle-table-header">
        <div class="col-name">名称</div>
        <div class="col-location">归属</div>
        <div class="col-time">删除时间</div>
        <div class="col-action">操作</div>
      </div>

      <div class="recycle-list">
        <div v-if="loading" class="empty-state">
          <div class="empty-content">
            <span>加载中...</span>
          </div>
        </div>

        <div v-else-if="filteredItems.length === 0" class="empty-state">
          <div class="empty-content">
            <Trash2 class="empty-icon" />
            <span>暂无{{ tabs.find(t => t.id === activeTab)?.label }}回收内容</span>
          </div>
        </div>
        
        <div 
          v-for="item in filteredItems" 
          :key="item.id" 
          class="recycle-item"
        >
          <div class="col-name">
            <component :is="tabs.find(t => t.id === item.type)?.icon || FileText" class="item-icon" />
            <span class="item-name-text" :title="item.name">{{ item.name }}</span>
          </div>
          <div class="col-location" :title="item.originalLocation">
            {{ item.originalLocation }}
          </div>
          <div class="col-time">
            {{ formatDeleteTime(item.deleteTime) }}
          </div>
          <div class="col-action">
            <button class="action-link restore" @click="handleRestore(item)">恢复</button>
            <button class="action-link delete" @click="handleDelete(item)">彻底删除</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.recycle-bin-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: transparent;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;

  .panel-title {
    font-size: 20px;
    font-weight: 600;
    color: var(--color-text-primary, #1f2937);
    margin: 0;
  }
}

.search-box {
  position: relative;
  width: 200px;

  .search-icon {
    position: absolute;
    left: 10px;
    top: 50%;
    transform: translateY(-50%);
    width: 16px;
    height: 16px;
    color: var(--color-text-tertiary, #9ca3af);
  }

  .search-input {
    width: 100%;
    height: 32px;
    padding: 0 12px 0 34px;
    border: 1px solid var(--color-border, #e5e7eb);
    border-radius: 6px;
    font-size: 13px;
    background-color: var(--color-bg-primary, #ffffff);
    transition: all 0.2s;

    &:focus {
      border-color: var(--color-primary, #f08080);
      outline: none;
    }
    
    &::placeholder {
      color: #9ca3af;
    }
  }
}

.recycle-tabs-wrapper {
  display: flex;
  align-items: center;
  border-bottom: 1px solid var(--color-border, #e5e7eb);
  margin-bottom: 0;
}

.recycle-tabs {
  display: flex;
  gap: 20px;
  flex: 1;
}

.clear-all-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 12px;
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 6px;
  background: transparent;
  font-size: 12px;
  color: var(--color-text-secondary, #6b7280);
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
  margin-bottom: 8px;

  &:hover {
    border-color: #ef4444;
    color: #ef4444;
    background: rgba(239, 68, 68, 0.05);
  }
}

.tab-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 4px 12px;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-secondary, #6b7280);
  cursor: pointer;
  position: relative;
  transition: all 0.2s;
  
  .tab-icon {
    width: 16px;
    height: 16px;
  }
  
  &:hover {
    color: var(--color-text-primary, #1f2937);
  }
  
  &.active {
    color: var(--color-primary, #f08080);
    
    &::after {
      content: '';
      position: absolute;
      bottom: -1px;
      left: 0;
      right: 0;
      height: 2px;
      background-color: var(--color-primary, #f08080);
    }
  }
}

.recycle-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding-top: 16px;
}

.recycle-table-header {
  display: flex;
  padding: 8px 16px;
  background-color: var(--color-bg-primary, #ffffff);
  border-bottom: 1px solid var(--color-border, #f3f4f6);
  font-size: 12px;
  color: #9ca3af;
}

.col-name {
  flex: 2;
  min-width: 0;
  padding-right: 16px;
}

.col-location {
  flex: 1.5;
  min-width: 0;
  padding-right: 16px;
}

.col-time {
  width: 160px;
  flex-shrink: 0;
}

.col-action {
  width: 120px;
  flex-shrink: 0;
  text-align: right;
}

.recycle-list {
  flex: 1;
  overflow-y: auto;
}

.recycle-item {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid var(--color-border, #f9fafb);
  font-size: 13px;
  transition: background-color 0.15s;

  &:hover {
    background-color: var(--color-bg-hover, #f9fafb);
  }

  .col-name {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 500;
    color: var(--color-text-primary, #374151);
    
    .item-icon {
      width: 16px;
      height: 16px;
      color: #9ca3af;
      flex-shrink: 0;
    }
    
    .item-name-text {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }

  .col-location {
    color: var(--color-text-secondary, #6b7280);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .col-time {
    color: #9ca3af;
    font-size: 12px;
  }

  .action-link {
    border: none;
    background: none;
    font-size: 12px;
    cursor: pointer;
    padding: 0 4px;
    
    &.restore {
      color: var(--color-primary, #f08080);
      &:hover {
        text-decoration: underline;
      }
    }
    
    &.delete {
      color: #9ca3af;
      &:hover {
        color: #ef4444;
      }
    }
  }
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #9ca3af;
  
  .empty-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    font-size: 14px;
    
    .empty-icon {
      width: 48px;
      height: 48px;
      opacity: 0.2;
    }
  }
}
</style>

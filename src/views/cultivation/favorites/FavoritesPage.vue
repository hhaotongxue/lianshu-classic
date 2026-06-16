<template>
  <div class="favorites-page">
    <div class="favorites-container">
      <!-- 类型筛选标签页 -->
      <div class="type-tabs">
        <button
          v-for="type in favoriteTypes"
          :key="type.key"
          class="tab-btn"
          :class="{ active: currentType === type.key }"
          @click="currentType = type.key"
        >
          <component :is="type.icon" :size="16" />
          <span>{{ type.label }}</span>
          <span v-if="getTypeCount(type.key) > 0" class="count">{{ getTypeCount(type.key) }}</span>
        </button>
      </div>

      <!-- 收藏列表 -->
      <div class="favorites-list">
        <div
          v-for="item in filteredFavorites"
          :key="item.id"
          class="favorite-card"
          @click="handleCardClick(item)"
        >
          <div class="card-header">
            <div class="type-badge" :class="`type-${item.type}`">
              <component :is="getTypeIcon(item.type)" :size="14" />
              <span>{{ getTypeLabel(item.type) }}</span>
            </div>
            <button class="unfavorite-btn" @click.stop="handleUnfavorite(item)">
              <StarOff :size="16" />
            </button>
          </div>
          
          <div class="card-content">
            <h3 class="card-title">{{ item.title || '无标题' }}</h3>
            <p v-if="item.excerpt" class="card-excerpt">{{ item.excerpt }}</p>
          </div>
          
          <div class="card-footer">
            <span class="favorite-time">{{ formatTime(item.favoriteTime) }}</span>
          </div>
        </div>

        <!-- 空状态 -->
        <div v-if="filteredFavorites.length === 0" class="empty-state">
          <Star :size="48" class="empty-icon" />
          <p class="empty-text">{{ currentType === 'all' ? '暂无收藏' : `暂无${getTypeLabel(currentType)}收藏` }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { Star, StarOff, Lightbulb, FileText, Book, Database } from 'lucide-vue-next';

// 收藏类型定义
type FavoriteType = 'all' | 'flash' | 'knowledge' | 'document' | 'book';

interface FavoriteItem {
  id: string;
  type: 'flash' | 'knowledge' | 'document' | 'book';
  title: string;
  excerpt?: string;
  favoriteTime: string;
  originalId?: string; // 原始内容的ID,用于跳转
}

// 类型配置
const favoriteTypes = [
  { key: 'all' as FavoriteType, label: '全部', icon: Star },
  { key: 'flash' as FavoriteType, label: '闪念', icon: Lightbulb },
  { key: 'knowledge' as FavoriteType, label: '知识库', icon: Database },
  { key: 'document' as FavoriteType, label: '文档', icon: FileText },
  { key: 'book' as FavoriteType, label: '知识库', icon: Book },
];

// 状态
const currentType = ref<FavoriteType>('all');
const favorites = ref<FavoriteItem[]>([]);

// localStorage key
const FAVORITES_STORAGE_KEY = 'lianshu_favorites';

// 加载收藏数据
const loadFavorites = () => {
  try {
    const stored = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (stored) {
      favorites.value = JSON.parse(stored);
    }
  } catch (e) {
    console.error('加载收藏失败:', e);
    favorites.value = [];
  }
};

// 保存收藏数据
const saveFavorites = () => {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites.value));
  } catch (e) {
    console.error('保存收藏失败:', e);
  }
};

// 过滤后的收藏列表
const filteredFavorites = computed(() => {
  if (currentType.value === 'all') {
    return favorites.value;
  }
  return favorites.value.filter(item => item.type === currentType.value);
});

// 获取类型数量
const getTypeCount = (type: FavoriteType): number => {
  if (type === 'all') {
    return favorites.value.length;
  }
  return favorites.value.filter(item => item.type === type).length;
};

// 获取类型图标
const getTypeIcon = (type: string) => {
  const typeConfig = favoriteTypes.find(t => t.key === type);
  return typeConfig?.icon || FileText;
};

// 获取类型标签
const getTypeLabel = (type: string): string => {
  const typeConfig = favoriteTypes.find(t => t.key === type);
  return typeConfig?.label || '未知';
};

// 格式化时间
const formatTime = (timeStr: string): string => {
  const date = new Date(timeStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / 86400000);
  
  if (days === 0) return '今天';
  if (days === 1) return '昨天';
  if (days < 7) return `${days}天前`;
  if (days < 30) return `${Math.floor(days / 7)}周前`;
  if (days < 365) return `${Math.floor(days / 30)}个月前`;
  
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

// 取消收藏
const handleUnfavorite = (item: FavoriteItem) => {
  const index = favorites.value.findIndex(f => f.id === item.id);
  if (index !== -1) {
    favorites.value.splice(index, 1);
    saveFavorites();
    
    // 同时清理原始内容的收藏状态
    if (item.originalId) {
      const statusKey = `lianshu_flash_status_${item.originalId}`;
      try {
        const status = localStorage.getItem(statusKey);
        if (status) {
          const statusObj = JSON.parse(status);
          statusObj.isFavorite = false;
          localStorage.setItem(statusKey, JSON.stringify(statusObj));
        }
      } catch (e) {
        console.error('清理收藏状态失败:', e);
      }
    }
  }
};

// 点击卡片
const handleCardClick = (item: FavoriteItem) => {
  // TODO: 根据类型跳转到对应页面
  console.log('点击收藏:', item);
};

onMounted(() => {
  loadFavorites();
});
</script>

<style scoped>
.favorites-page {
  width: 100%;
  height: 100vh;
  background: transparent;
  display: flex;
  justify-content: center;
  overflow: hidden;
}

.favorites-container {
  width: 100%;
  max-width: 1200px;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 32px 40px;
  box-sizing: border-box;
}

/* 类型标签页 */
.type-tabs {
  display: flex;
  gap: 8px;
  padding-bottom: 24px;
  border-bottom: 1px solid #e5e7eb;
  flex-shrink: 0;
}

.tab-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: transparent;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 14px;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.tab-btn:hover {
  background: #f9fafb;
  border-color: #d1d5db;
}

.tab-btn.active {
  background: #1f2937;
  border-color: #1f2937;
  color: #ffffff;
}

.tab-btn .count {
  font-size: 12px;
  padding: 2px 6px;
  background: rgba(0, 0, 0, 0.1);
  border-radius: 10px;
}

.tab-btn.active .count {
  background: rgba(255, 255, 255, 0.2);
}

/* 收藏列表 */
.favorites-list {
  flex: 1;
  overflow-y: auto;
  padding: 24px 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 20px;
  align-content: start;
}

.favorites-list::-webkit-scrollbar {
  width: 6px;
}

.favorites-list::-webkit-scrollbar-track {
  background: transparent;
}

.favorites-list::-webkit-scrollbar-thumb {
  background: #d1d5db;
  border-radius: 3px;
}

.favorites-list::-webkit-scrollbar-thumb:hover {
  background: #9ca3af;
}

/* 收藏卡片 */
.favorite-card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 16px;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: fit-content;
}

.favorite-card:hover {
  border-color: #1f2937;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.type-badge {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  background: #f3f4f6;
  color: #4b5563;
}

.type-badge.type-flash {
  background: #fef3c7;
  color: #92400e;
}

.type-badge.type-knowledge {
  background: #dbeafe;
  color: #1e40af;
}

.type-badge.type-document {
  background: #e0e7ff;
  color: #3730a3;
}

.type-badge.type-book {
  background: #fce7f3;
  color: #831843;
}

.unfavorite-btn {
  background: transparent;
  border: none;
  color: #9ca3af;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.unfavorite-btn:hover {
  background: #f3f4f6;
  color: #ef4444;
}

.card-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #1f2937;
  margin: 0;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-excerpt {
  font-size: 13px;
  color: #6b7280;
  margin: 0;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-top: 8px;
  border-top: 1px solid #f3f4f6;
}

.favorite-time {
  font-size: 12px;
  color: #9ca3af;
}

/* 空状态 */
.empty-state {
  grid-column: 1 / -1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
  color: #9ca3af;
}

.empty-icon {
  margin-bottom: 16px;
  opacity: 0.3;
}

.empty-text {
  font-size: 14px;
  margin: 0;
}

/* 响应式 */
@media (max-width: 1024px) {
  .favorites-list {
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  }
}

@media (max-width: 768px) {
  .favorites-container {
    padding: 20px 16px;
  }

  .type-tabs {
    overflow-x: auto;
    scrollbar-width: none;
  }

  .type-tabs::-webkit-scrollbar {
    display: none;
  }

  .favorites-list {
    grid-template-columns: 1fr;
    gap: 16px;
  }
}

/* 暗色主题适配 */
.dark-theme .favorites-page {
  background: transparent;
}

.dark-theme .type-tabs {
  border-bottom-color: #27272a;
}

.dark-theme .tab-btn {
  border-color: #27272a;
  color: #a1a1aa;
}

.dark-theme .tab-btn:hover {
  background: #18181b;
  border-color: #3f3f46;
}

.dark-theme .tab-btn.active {
  background: #f5f5f5;
  border-color: #f5f5f5;
  color: #0a0a0a;
}

.dark-theme .favorite-card {
  background: #0a0a0a;
  border-color: #27272a;
}

.dark-theme .favorite-card:hover {
  border-color: #f5f5f5;
}

.dark-theme .card-title {
  color: #f5f5f5;
}

.dark-theme .card-excerpt {
  color: #a1a1aa;
}

.dark-theme .card-footer {
  border-top-color: #27272a;
}

.dark-theme .unfavorite-btn:hover {
  background: #18181b;
}
</style>

<template>
  <div class="favorites-overview">
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-state">加载中...</div>

    <!-- 收藏列表 -->
    <div v-else-if="favorites.length > 0" class="favorites-list">
      <div
        v-for="item in favorites.slice(0, 6)"
        :key="item.id"
        class="favorite-item"
      >
        <component :is="getIcon(item.type)" :size="18" class="item-icon" />
        <span class="item-title">{{ item.title }}</span>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="empty-state">
      <Star :size="32" class="empty-icon" />
      <span class="empty-text">暂无收藏</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { Star, FileText, Lightbulb, Book } from 'lucide-vue-next';

interface FavoriteItem {
  id: string;
  title: string;
  type: 'flash' | 'document' | 'book';
}

const favorites = ref<FavoriteItem[]>([]);
const loading = ref(false);

const getIcon = (type: string) => {
  switch (type) {
    case 'flash': return Lightbulb;
    case 'book': return Book;
    default: return FileText;
  }
};

const loadFavorites = async () => {
  // 收藏功能暂未完全实现，显示空状态
  loading.value = false;
};

onMounted(() => {
  loadFavorites();
});
</script>

<style scoped>
.favorites-overview {
  width: 100%;
}

.favorites-list {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.favorite-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  max-width: 200px;
}

.item-icon {
  color: var(--color-primary);
  flex-shrink: 0;
}

.item-title {
  font-size: 14px;
  color: var(--color-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.loading-state,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 120px;
  color: var(--color-text-tertiary);
  font-size: 14px;
}

.empty-icon {
  opacity: 0.4;
}
</style>

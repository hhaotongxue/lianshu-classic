<template>
  <div class="tags-overview">
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-state">加载中...</div>

    <!-- 标签列表 -->
    <div v-else-if="tags.length > 0" class="tags-list">
      <div
        v-for="tag in tags.slice(0, 12)"
        :key="tag.id"
        class="tag-item"
        :style="{ background: tag.color || '#f0f0f0' }"
      >
        {{ tag.name }}
      </div>
      <div v-if="tags.length > 12" class="more-hint">
        +{{ tags.length - 12 }} 个标签
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="empty-state">
      <span class="empty-text">暂无标签</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { getTagListByTypeAPI } from '@/api/trajectory/tag/tagApi.ts';
import type { Tag } from '@/api/trajectory/tag/tagData.ts';

const tags = ref<Tag[]>([]);
const loading = ref(false);

const loadTags = async () => {
  try {
    loading.value = true;
    const response = await getTagListByTypeAPI();
    if (response.code === 200 && response.data) {
      tags.value = response.data;
    }
  } catch (error) {
    console.error('加载标签失败:', error);
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  loadTags();
});
</script>

<style scoped>
.tags-overview {
  width: 100%;
}

.tags-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.tag-item {
  padding: 8px 14px;
  border-radius: 16px;
  font-size: 13px;
  font-weight: 500;
  color: white;
  background: var(--color-primary);
  white-space: nowrap;
}

.more-hint {
  padding: 8px 14px;
  border-radius: 16px;
  font-size: 13px;
  color: var(--color-text-tertiary);
  background: var(--color-bg-secondary);
}

.loading-state,
.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 80px;
  color: var(--color-text-tertiary);
  font-size: 14px;
}
</style>

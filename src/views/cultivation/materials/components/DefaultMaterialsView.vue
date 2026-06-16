<template>
  <div class="default-materials-view">
    <div v-if="!categoryPath && !tagId" class="empty-state">
      <Folder :size="48" class="empty-icon" />
      <p class="empty-text">请从左侧选择一个分类或标签</p>
    </div>
    <MaterialsView v-else :dir-path="categoryPath" :tag-id="tagId" source-type="MATERIAL" />
  </div>
</template>

<script setup lang="ts">
import { Folder } from 'lucide-vue-next';
import MaterialsView from '@/views/cultivation/knowledge-base/components/MaterialsView.vue';

defineProps<{
  categoryPath: string | null;
  tagId: string | null;
}>();
</script>

<style scoped>
.default-materials-view {
  width: 100%;
  height: 100%;
}

.empty-state {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.empty-icon {
  color: var(--color-text-tertiary);
  opacity: 0.5;
}

.empty-text {
  font-size: 15px;
  color: var(--color-text-secondary);
  margin: 0;
}
</style>

<template>
  <div class="flash-materials-view">
    <MaterialsView
      v-if="tagId"
      :tag-id="tagId"
      source-type="FLASH"
    />
    <div v-else class="empty-state">
      <Lightbulb :size="48" class="empty-icon" />
      <p class="empty-text">请从左侧选择一个标签</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Lightbulb } from 'lucide-vue-next';
import MaterialsView from '@/views/cultivation/knowledge-base/components/MaterialsView.vue';

defineProps<{
  tagId: string | null;
}>();
</script>

<style scoped>
.flash-materials-view {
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

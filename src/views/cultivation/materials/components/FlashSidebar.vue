<template>
  <div class="materials-sidebar">
    <div class="sidebar-header">
      <h3 class="sidebar-title">闪念分类</h3>
    </div>

    <div class="sidebar-content">
      <div class="flash-category-placeholder">
        <p class="placeholder-text">预留区域</p>
      </div>

      <MaterialTagsSection
        :tag-type="ModuleType.MATERIAL.value"
        source-type="FLASH"
        @tag-selected="handleTagSelected"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import MaterialTagsSection from './MaterialTagsSection.vue';
import { ModuleType } from '@/core/enums/common/ModuleType';

const emit = defineEmits<{
  'tag-selected': [tagId: string]
}>();

function handleTagSelected(tagId: string) {
  emit('tag-selected', tagId);
}
</script>

<style scoped>
.materials-sidebar {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: transparent;
}

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  height: 60px;
  box-sizing: border-box;
}

.sidebar-title {
  font-size: 14px;
  font-weight: 600;
  margin: 0;
}

.sidebar-content {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.flash-category-placeholder {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 0;
  overflow-y: auto;
}

.placeholder-text {
  color: rgba(255, 255, 255, 0.3);
  font-size: 13px;
}
</style>

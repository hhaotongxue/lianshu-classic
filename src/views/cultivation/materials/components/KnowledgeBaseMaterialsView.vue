<template>
  <div class="knowledge-base-materials-view">
    <!-- 素材内容区 -->
    <div class="kb-materials-content">
      <MaterialsView
        v-if="kbPath || tagId"
        :dir-path="kbPath"
        :tag-id="tagId"
        :knowledge-base-id="knowledgeBaseId ?? ''"
        source-type="KNOWLEDGE_BASE"
      />
      <div v-else class="empty-state">
        <BookOpen :size="48" class="empty-icon" />
        <p class="empty-text">请从左侧选择一个知识库</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { BookOpen } from 'lucide-vue-next';
import MaterialsView from '@/views/cultivation/knowledge-base/components/MaterialsView.vue';
import { getKbMaterialsDir } from '@/core/workspace/materials-storage';

const props = defineProps<{
  knowledgeBaseId: string | null;
  tagId: string | null;
}>();

const kbPath = ref('');

watch(() => props.knowledgeBaseId, async (id) => {
  if (id) {
    kbPath.value = await getKbMaterialsDir(id);
  } else {
    kbPath.value = '';
  }
}, { immediate: true });
</script>

<style scoped lang="less">
.knowledge-base-materials-view {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.kb-materials-content {
  flex: 1;
  overflow: hidden;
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

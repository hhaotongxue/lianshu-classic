<template>
  <div class="materials-sidebar">
    <div class="sidebar-header">
      <h3 class="sidebar-title">知识库</h3>
    </div>

    <div class="sidebar-content">
      <div class="kb-list">
        <div
          v-for="kb in knowledgeBases"
          :key="kb.id"
          class="kb-item"
          :class="{ active: selectedKbId === kb.id }"
          @click="selectKnowledgeBase(kb.id)"
        >
          <BookOpen :size="16" class="kb-icon" />
          <span class="kb-name">{{ kb.name }}</span>
        </div>

        <div v-if="loading" class="loading-state">
          <p>加载中...</p>
        </div>

        <div v-else-if="knowledgeBases.length === 0" class="empty-state">
          <p>暂无知识库</p>
        </div>
      </div>

      <MaterialTagsSection
        :tag-type="ModuleType.MATERIAL.value"
        source-type="KNOWLEDGE_BASE"
        @tag-selected="handleTagSelected"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { BookOpen } from 'lucide-vue-next';
import { queryKnowledgeBases } from '@/core/data/db/knowledge-base-repository';
import MaterialTagsSection from './MaterialTagsSection.vue';
import { ModuleType } from '@/core/enums/common/ModuleType';

interface KnowledgeBase {
  id: string;
  name: string;
}

const knowledgeBases = ref<KnowledgeBase[]>([]);
const selectedKbId = ref<string | null>(null);
const loading = ref(false);

const emit = defineEmits<{
  'select': [kbId: string]
  'tag-selected': [tagId: string]
}>();

const selectKnowledgeBase = (id: string) => {
  selectedKbId.value = id;
  emit('select', id);
};

const loadKnowledgeBases = async () => {
  loading.value = true;
  try {
    const result = await queryKnowledgeBases();
    knowledgeBases.value = result.map(kb => ({
      id: kb.id,
      name: kb.name
    }));

    // 默认选中第一个
    if (knowledgeBases.value.length > 0 && !selectedKbId.value) {
      selectKnowledgeBase(knowledgeBases.value[0].id);
    }
  } catch (error) {
    console.error('加载知识库列表失败:', error);
  } finally {
    loading.value = false;
  }
};

function handleTagSelected(tagId: string) {
  selectedKbId.value = null;
  emit('tag-selected', tagId);
}

onMounted(() => {
  loadKnowledgeBases();
});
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
  color: var(--color-text-primary);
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

.kb-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-height: 0;
}

.kb-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  margin: 1px 8px;
  border-radius: var(--radius-md, 6px);
  cursor: pointer;
  transition: all 0.2s;
  background: transparent;
  color: var(--color-text-secondary);
}

.kb-item:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.kb-item.active {
  background-color: var(--color-bg-active, rgba(0, 0, 0, 0.05));
  color: var(--color-text-primary);
}

.kb-icon {
  flex-shrink: 0;
  color: currentColor;
}

.kb-name {
  flex: 1;
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.loading-state,
.empty-state {
  padding: 40px 20px;
  text-align: center;
  color: var(--color-text-tertiary);
}

.loading-state p,
.empty-state p {
  margin: 0;
  font-size: 14px;
}
</style>

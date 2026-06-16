<template>
  <div class="document-card" @click="$emit('click', doc)">
    <div class="document-cover" :class="{ 'has-cover': doc.cover }">
      <img v-if="doc.cover" :src="doc.cover" alt="封面" class="cover-img" />
      <FileText v-else class="document-icon" :size="32" />
    </div>
    <div class="document-info">
      <h3 class="document-name">{{ doc.title || '无标题' }}</h3>
    </div>
  </div>
</template>

<script setup lang="ts">
import { FileText } from 'lucide-vue-next';

interface DocumentItem {
  id: string;
  title?: string;
  cover?: string;
  children?: DocumentItem[];
}

defineProps<{
  doc: DocumentItem;
}>();

defineEmits<{
  (e: 'click', doc: DocumentItem): void;
}>();
</script>

<style scoped>
.document-card {
  background: var(--color-bg-secondary);
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  border: 1px solid var(--color-border);
  height: 100%;
}

.document-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.document-cover {
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg-hover);
  border-bottom: 1px solid var(--color-border);
  position: relative;
}

.document-icon {
  color: var(--color-text-tertiary);
}

.cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.document-cover.has-cover {
  background: transparent;
}

.document-info {
  padding: 12px;
}

.document-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: center;
}
</style>

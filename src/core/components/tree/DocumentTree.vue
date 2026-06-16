<template>
  <div class="document-tree">
    <DraggableTreeItem
      v-for="doc in documents"
      :key="doc.id"
      :node-id="doc.id"
      :level="level"
      :has-children="hasChildren(doc)"
      :is-expanded="isExpanded(doc.id)"
      :is-selected="selectedId === doc.id"
      @select="$emit('select', doc)"
      @toggle-expand="toggleExpand(doc.id)"
    >
      <!-- 文档内容 -->
      <template #default="{ isDragging }">
        <Check v-if="doc.documentStatus === DocumentStatus.COMPLETED.value" class="doc-icon completed" />
        <FileText v-else class="doc-icon" />
        <span class="doc-title" :class="{ 'is-dragging': isDragging }">
          {{ doc.title || '无标题' }}
        </span>
        <Globe v-if="doc.groupType === 'PUBLIC'" class="public-icon" :size="14" />

        <div v-if="!readonly" class="doc-actions" @click.stop>
          <button class="tree-action-btn" @click="$emit('show-menu', doc, $event)">
            <MoreVertical class="icon" />
          </button>
          <button class="tree-action-btn" @click="$emit('add-child', doc)">
            <Plus class="icon" />
          </button>
        </div>
      </template>

      <!-- 子文档递归 -->
      <template #children>
        <DocumentTree
          :documents="doc.children || []"
          :level="level + 1"
          :selected-id="selectedId"
          :expanded-ids="expandedIds"
          :readonly="readonly"
          @select="$emit('select', $event)"
          @show-menu="onShowMenu"
          @add-child="$emit('add-child', $event)"
          @toggle-expand="$emit('toggle-expand', $event)"
        />
      </template>
    </DraggableTreeItem>
  </div>
</template>

<script setup lang="ts">
import { MoreVertical, Plus, FileText, Check, Globe } from 'lucide-vue-next';
import DraggableTreeItem from '@/core/components/tree/DraggableTreeItem.vue';
import { DocumentStatus } from '@/core/enums';

interface Document {
  id: string;
  title?: string;
  parentId?: string;
  children?: Document[];
  [key: string]: any;
}

interface Props {
  documents: Document[];
  level?: number;
  selectedId?: string | null;
  expandedIds?: Record<string, boolean>;
  readonly?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  level: 0,
  selectedId: null,
  expandedIds: () => ({}),
  readonly: false
});

const emit = defineEmits<{
  select: [doc: Document];
  'show-menu': [doc: Document, event: MouseEvent];
  'add-child': [doc: Document];
  'toggle-expand': [id: string];
}>();

function hasChildren(doc: Document): boolean {
  return Boolean(doc.children && doc.children.length > 0);
}

function isExpanded(id: string): boolean {
  return Boolean(props.expandedIds?.[id]);
}

function toggleExpand(id: string) {
  emit('toggle-expand', id);
}

function onShowMenu(doc: Document, event: MouseEvent) {
  emit('show-menu', doc, event);
}
</script>

<style scoped>
.document-tree {
  /* 容器样式 */
}

.doc-icon {
  width: 14px;
  height: 14px;
  margin-right: 8px;
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}

.doc-icon.completed {
  color: #22c55e;
}

.doc-title {
  flex: 1;
  font-size: 0.875rem;
  font-weight: 400; /* Adjusted from 500 to match closer to a normal list item if 500 felt too "heavy" or "dark" */
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--color-text-primary);
  transition: opacity 0.15s;
}

.doc-title.is-dragging {
  opacity: 0.5;
}

/* 公开图标样式 */
.public-icon {
  color: #0ea5e9;
  flex-shrink: 0;
  margin-left: 4px;
}

.doc-actions {
  display: flex;
  align-items: center;
  gap: 2px;
  opacity: 0;
  transition: opacity 0.2s;
  margin-left: auto;
}

.tree-item:hover .doc-actions {
  opacity: 1;
}

.tree-action-btn {
  width: 20px;
  height: 20px;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-tertiary);
}

.tree-action-btn:hover {
  background-color: var(--color-bg-tertiary);
  color: var(--color-text-secondary);
}

.icon {
  width: 14px;
  height: 14px;
}
</style>

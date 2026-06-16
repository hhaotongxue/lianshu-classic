<template>
  <div class="tree-item">
    <div
      class="tree-node"
      :class="{
        active: selectedDocument?.id === document.id,
        'has-children': document.children && document.children.length > 0
      }"
      @click="$emit('select', document)"
    >
      <button
        v-if="document.children && document.children.length > 0"
        class="expand-btn"
        @click.stop="$emit('toggle-expand', document.id)"
      >
        <ChevronRight class="expand-icon" :class="{ expanded: expandedIds.includes(document.id) }" />
      </button>
      <span class="expand-placeholder" v-else></span>
      <FileText class="doc-icon" />
      <span class="doc-title">{{ document.title }}</span>
      <div class="doc-check" v-if="selectedDocument?.id === document.id">
        <Check class="check-icon" />
      </div>
    </div>

    <!-- 递归渲染子文档 -->
    <div
      v-if="document.children && document.children.length > 0 && expandedIds.includes(document.id)"
      class="tree-children"
    >
      <LinkDocumentTreeNode
        v-for="child in document.children"
        :key="child.id"
        :document="child"
        :selected-document="selectedDocument"
        :expanded-ids="expandedIds"
        @select="$emit('select', $event)"
        @toggle-expand="$emit('toggle-expand', $event)"
      />
    </div>
  </div>
</template>

<script setup>
import { FileText, ChevronRight, Check } from 'lucide-vue-next';

defineProps({
  document: {
    type: Object,
    required: true
  },
  selectedDocument: {
    type: Object,
    default: null
  },
  expandedIds: {
    type: Array,
    default: () => []
  }
});

defineEmits(['select', 'toggle-expand']);
</script>

<style scoped>
.tree-item {
  .tree-node {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
      background: var(--color-bg-hover);
    }

    &.active {
      background: var(--color-primary-bg);
    }

    .expand-btn {
      width: 20px;
      height: 20px;
      border: none;
      background: transparent;
      padding: 0;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--color-text-tertiary);
      transition: all 0.2s;

      &:hover {
        color: var(--color-text-primary);
      }

      .expand-icon {
        width: 16px;
        height: 16px;
        transition: transform 0.2s;

        &.expanded {
          transform: rotate(90deg);
        }
      }
    }

    .expand-placeholder {
      width: 20px;
      height: 20px;
    }

    .doc-icon {
      width: 16px;
      height: 16px;
      color: var(--color-text-tertiary);
      flex-shrink: 0;
    }

    .doc-title {
      flex: 1;
      font-size: 14px;
      color: var(--color-text-primary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .doc-check {
      flex-shrink: 0;

      .check-icon {
        width: 18px;
        height: 18px;
        color: var(--color-primary);
      }
    }
  }

  .tree-children {
    margin-left: 28px;
  }
}
</style>

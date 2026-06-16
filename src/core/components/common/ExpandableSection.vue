<template>
  <div 
    class="expandable-section" 
    :class="{ 'is-expanded': expanded }"
    @transitionend="onTransitionEnd"
  >
    <div class="expandable-inner" :style="{ overflow: isOverflowHidden ? 'hidden' : 'visible' }">
      <slot></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { defineProps, defineEmits, ref, watch } from 'vue';

const props = defineProps<{
  expanded: boolean;
}>();

const emit = defineEmits<{
  (e: 'transition-end'): void;
}>();

const isOverflowHidden = ref(true);

watch(() => props.expanded, (newVal) => {
  if (newVal) {
    // Opening: keep hidden until finished (optional, or just keep hidden during anim)
    isOverflowHidden.value = true;
  } else {
    // Closing: immediately hide overflow
    isOverflowHidden.value = true;
  }
});

const onTransitionEnd = () => {
  if (props.expanded) {
    // Finished opening: allow overflow for sticky children
    isOverflowHidden.value = false;
  }
  emit('transition-end');
};
</script>

<style scoped>
.expandable-section {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  will-change: grid-template-rows;
}

.expandable-section.is-expanded {
  grid-template-rows: 1fr;
}

.expandable-inner {
  /* 
   * Min-height 0 is crucial for the grid trick.
   * Overflow handling is dynamic to support sticky children when expanded.
   */
  min-height: 0;
  transition: visibility 0.3s;
}
</style>

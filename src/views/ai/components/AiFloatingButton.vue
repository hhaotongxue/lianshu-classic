<template>
  <div
    class="ai-floating-btn-wrapper"
    @click="$emit('click', $event)"
    :title="title"
  >
    <!-- 按钮主体 -->
    <div class="ai-assistant-button">
      <slot></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps({
  title: {
    type: String,
    default: ''
  }
});

defineEmits(['click']);
</script>

<style scoped>
.ai-floating-btn-wrapper {
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
  transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.ai-floating-btn-wrapper:active {
  transform: scale(0.92);
}

.ai-assistant-button {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--card-bg, #ffffff);
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: 50%;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  color: var(--color-primary, #f08080);
  transition: all 0.2s ease;
}

.ai-floating-btn-wrapper:hover .ai-assistant-button {
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.15);
  border-color: var(--color-primary);
}
</style>

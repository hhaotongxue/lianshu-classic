<script setup lang="ts">
import DailyLogPage from '../daily-log/DailyLogPage.vue';
</script>

<template>
  <div class="growth-page">
    <DailyLogPage />
  </div>
</template>

<style scoped lang="less">
.growth-page {
  width: 100%;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  background-color: var(--color-bg-primary);

  &::-webkit-scrollbar {
    display: none;
  }
  scrollbar-width: none;
  -ms-overflow-style: none;
}
</style>

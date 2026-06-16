<template>
  <div class="calendar-page">
    <!-- 使用router-view渲染子路由 -->
    <router-view />
  </div>
</template>

<script setup lang="ts">
// CalendarPage现在只作为路由容器，实际内容由子路由渲染
</script>

<style scoped>
.calendar-page {
  min-height: 100vh;
  background: #f8f9fa;
}
</style>

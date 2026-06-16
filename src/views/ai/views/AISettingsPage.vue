<template>
  <div class="ai-settings-page">
    <div class="settings-header">
      <h2>AI 设置</h2>
    </div>

    <el-tabs v-model="activeTab" type="card">
      <el-tab-pane label="模型配置" name="model">
        <AIModelConfigPanel />
      </el-tab-pane>

      <el-tab-pane label="图床配置" name="imageHost">
        <ImageHostConfigPanel />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import AIModelConfigPanel from '../components/AIModelConfigPanel.vue'
import ImageHostConfigPanel from '../components/ImageHostConfigPanel.vue'

const activeTab = ref('model')
</script>

<style scoped lang="less">
.ai-settings-page {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;

  .settings-header {
    margin-bottom: 20px;

    h2 {
      font-size: 24px;
      font-weight: 600;
      color: #303133;
    }
  }
}
</style>

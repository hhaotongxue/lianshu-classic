/**
 * 快速集成示例：在文档页面添加归纳整理按钮
 *
 * 这个文件展示了如何在现有的文档页面中快速集成 AI 归纳整理功能
 */

// ============ 方式 1: 使用对话框组件（推荐） ============

/**
 * 在你的文档页面组件中：
 */

/*
<template>
  <div class="document-page">
    <!-- 你的文档内容 -->
    <div class="document-header">
      <h1>{{ document.title }}</h1>

      <!-- 添加归纳整理按钮 -->
      <el-button type="primary" @click="showSummary = true">
        归纳整理
      </el-button>
    </div>

    <!-- 添加归纳整理对话框 -->
    <DocumentSummaryDialog
      v-model="showSummary"
      :document-id="documentId"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { DocumentSummaryDialog } from '@/views/ai'

const documentId = ref('your-document-id')
const showSummary = ref(false)
</script>
*/

// ============ 方式 2: 使用 Composable（自定义 UI） ============

/**
 * 如果你想自定义 UI，可以使用 useDocumentSummary composable
 */

/*
<template>
  <div class="custom-summary">
    <el-button
      type="primary"
      @click="handleSummarize"
      :loading="isGenerating"
    >
      {{ isGenerating ? '生成中...' : '归纳整理' }}
    </el-button>

    <div v-if="summary" class="summary-result">
      <h3>归纳结果：</h3>
      <div v-html="renderedSummary"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useDocumentSummary } from '@/views/ai/composables/useDocumentSummary'
import MarkdownIt from 'markdown-it'

const md = new MarkdownIt()
const documentId = ref('your-document-id')

const {
  isGenerating,
  summary,
  generateSummary
} = useDocumentSummary()

const renderedSummary = computed(() => {
  return summary.value ? md.render(summary.value) : ''
})

async function handleSummarize() {
  await generateSummary(documentId.value, {
    customPrompt: '请重点关注技术实现',
    includeStructure: true,
    onChunk: (chunk) => {
      console.log('收到新内容:', chunk)
    }
  })
}
</script>
*/

// ============ 方式 3: 直接调用服务（最灵活） ============

/**
 * 如果你需要完全自定义逻辑，可以直接调用服务
 */

/*
import {
  summarizeDocumentStream,
  getDocumentStats
} from '@/views/ai'

async function customSummarize(documentId: string) {
  // 1. 获取文档统计信息
  const stats = await getDocumentStats(documentId)
  console.log('文档统计:', stats)

  // 2. 生成归纳（流式）
  const stream = summarizeDocumentStream(documentId, {
    customPrompt: '你的自定义提示',
    includeStructure: true
  })

  let fullSummary = ''
  for await (const chunk of stream) {
    fullSummary += chunk
    // 实时更新 UI
    updateUI(fullSummary)
  }

  return fullSummary
}
*/

// ============ 在路由中添加 AI 设置页面 ============

/**
 * 在 router.ts 中添加：
 */

/*
import { AISettingsPage } from '@/views/ai'

const routes = [
  // ... 其他路由
  {
    path: '/settings/ai',
    name: 'AISettings',
    component: AISettingsPage,
    meta: {
      title: 'AI 设置'
    }
  }
]
*/

// ============ 在菜单中添加 AI 设置入口 ============

/**
 * 在你的设置菜单中添加：
 */

/*
<el-menu-item index="/settings/ai">
  <el-icon><Setting /></el-icon>
  <span>AI 设置</span>
</el-menu-item>
*/

export {}

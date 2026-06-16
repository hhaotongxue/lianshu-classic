<template>
  <div class="document-summary-dialog">
    <el-dialog
      v-model="visible"
      title="归纳整理"
      width="800px"
      :close-on-click-modal="false"
      @close="handleClose"
    >
      <!-- 文档信息 -->
      <div v-if="!isGenerating && !summary" class="document-info">
        <el-alert type="info" :closable="false" show-icon>
          <template #title>
            <div class="info-content">
              <div>文档：{{ stats?.mainDocument.title }}</div>
              <div>子文档数量：{{ stats?.subDocumentCount || 0 }}</div>
              <div>总字数：{{ stats?.totalWordCount || 0 }}</div>
              <div>最大层级：{{ stats?.maxDepth || 0 }}</div>
            </div>
          </template>
        </el-alert>

        <el-form :model="options" label-width="120px" style="margin-top: 20px">
          <el-form-item label="自定义提示">
            <el-input
              v-model="options.customPrompt"
              type="textarea"
              :rows="3"
              placeholder="可选：输入自定义的归纳要求，例如：请重点关注技术实现细节"
            />
          </el-form-item>

          <el-form-item label="包含结构">
            <el-switch v-model="options.includeStructure" />
            <span class="form-tip">在总结前列出文档的整体结构</span>
          </el-form-item>
        </el-form>
      </div>

      <!-- 生成中 -->
      <div v-if="isGenerating" class="generating">
        <el-icon class="is-loading" :size="40">
          <Loading />
        </el-icon>
        <div class="generating-text">AI 正在归纳整理中...</div>
        <div class="summary-content markdown-body" v-html="renderedSummary"></div>
      </div>

      <!-- 生成结果 -->
      <div v-if="!isGenerating && summary" class="result">
        <div class="result-header">
          <el-tag type="success">归纳完成</el-tag>
          <el-button type="primary" size="small" @click="copyToClipboard">
            复制结果
          </el-button>
        </div>
        <div class="summary-content markdown-body" v-html="renderedSummary"></div>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="handleClose">取消</el-button>
          <el-button
            v-if="!isGenerating && !summary"
            type="primary"
            @click="startGenerate"
            :disabled="!stats"
          >
            开始归纳
          </el-button>
          <el-button v-if="summary" type="primary" @click="regenerate">
            重新生成
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Loading } from '@element-plus/icons-vue'
import MarkdownIt from 'markdown-it'
import {
  getDocumentStats,
  summarizeDocumentStream,
  type DbDocument
} from '../services/document-summary-service'

const props = defineProps<{
  documentId: string | null
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true
})

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const stats = ref<Awaited<ReturnType<typeof getDocumentStats>> | null>(null)
const isGenerating = ref(false)
const summary = ref('')
const options = ref({
  customPrompt: '',
  includeStructure: true
})

const renderedSummary = computed(() => {
  if (!summary.value) return ''
  return md.render(summary.value)
})

watch(
  () => props.documentId,
  async (newId) => {
    if (newId && visible.value) {
      await loadStats()
    }
  },
  { immediate: true }
)

watch(visible, async (newVisible) => {
  if (newVisible && props.documentId) {
    await loadStats()
  } else if (!newVisible) {
    reset()
  }
})

async function loadStats() {
  if (!props.documentId) return

  try {
    stats.value = await getDocumentStats(props.documentId)
  } catch (error: any) {
    ElMessage.error(`加载文档信息失败：${error.message}`)
  }
}

async function startGenerate() {
  if (!props.documentId) return

  isGenerating.value = true
  summary.value = ''

  try {
    const stream = summarizeDocumentStream(props.documentId, {
      customPrompt: options.value.customPrompt || undefined,
      includeStructure: options.value.includeStructure
    })

    for await (const chunk of stream) {
      summary.value += chunk
    }

    ElMessage.success('归纳完成')
  } catch (error: any) {
    ElMessage.error(`归纳失败：${error.message}`)
    summary.value = ''
  } finally {
    isGenerating.value = false
  }
}

function regenerate() {
  summary.value = ''
  startGenerate()
}

function copyToClipboard() {
  if (!summary.value) return

  navigator.clipboard.writeText(summary.value).then(() => {
    ElMessage.success('已复制到剪贴板')
  }).catch(() => {
    ElMessage.error('复制失败')
  })
}

function reset() {
  stats.value = null
  summary.value = ''
  isGenerating.value = false
  options.value = {
    customPrompt: '',
    includeStructure: true
  }
}

function handleClose() {
  if (isGenerating.value) {
    ElMessage.warning('正在生成中，请稍候')
    return
  }
  visible.value = false
}
</script>

<style scoped lang="less">
.document-summary-dialog {
  .document-info {
    .info-content {
      div {
        margin: 5px 0;
      }
    }

    .form-tip {
      margin-left: 10px;
      font-size: 12px;
      color: #909399;
    }
  }

  .generating {
    text-align: center;
    padding: 40px 0;

    .generating-text {
      margin-top: 20px;
      font-size: 16px;
      color: #409eff;
    }

    .summary-content {
      margin-top: 30px;
      text-align: left;
    }
  }

  .result {
    .result-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
  }

  .summary-content {
    max-height: 500px;
    overflow-y: auto;
    padding: 20px;
    background: #f5f7fa;
    border-radius: 4px;

    &.markdown-body {
      :deep(h1) {
        font-size: 24px;
        margin-top: 20px;
        margin-bottom: 10px;
      }

      :deep(h2) {
        font-size: 20px;
        margin-top: 16px;
        margin-bottom: 8px;
      }

      :deep(h3) {
        font-size: 18px;
        margin-top: 12px;
        margin-bottom: 6px;
      }

      :deep(p) {
        margin: 8px 0;
        line-height: 1.6;
      }

      :deep(ul), :deep(ol) {
        margin: 8px 0;
        padding-left: 20px;
      }

      :deep(li) {
        margin: 4px 0;
      }

      :deep(code) {
        background: #e6e6e6;
        padding: 2px 6px;
        border-radius: 3px;
        font-family: 'Courier New', monospace;
      }

      :deep(pre) {
        background: #2d2d2d;
        color: #f8f8f2;
        padding: 12px;
        border-radius: 4px;
        overflow-x: auto;

        code {
          background: transparent;
          padding: 0;
        }
      }
    }
  }

  .dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
  }
}
</style>

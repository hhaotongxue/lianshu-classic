/**
 * 文档归纳整理 Composable
 * 提供便捷的文档归纳功能
 */

import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  summarizeDocumentStream,
  getDocumentStats,
  getEnabledModel
} from '../index'

export function useDocumentSummary() {
  const isGenerating = ref(false)
  const summary = ref('')
  const stats = ref<Awaited<ReturnType<typeof getDocumentStats>> | null>(null)

  /**
   * 检查是否配置了 AI 模型
   */
  function checkAIConfig(): boolean {
    const model = getEnabledModel()
    if (!model) {
      ElMessage.warning('请先在设置中配置 AI 模型')
      return false
    }
    return true
  }

  /**
   * 加载文档统计信息
   */
  async function loadStats(documentId: string) {
    try {
      stats.value = await getDocumentStats(documentId)
      return stats.value
    } catch (error: any) {
      ElMessage.error(`加载文档信息失败：${error.message}`)
      return null
    }
  }

  /**
   * 生成文档归纳（流式）
   */
  async function generateSummary(
    documentId: string,
    options?: {
      customPrompt?: string
      includeStructure?: boolean
      onChunk?: (chunk: string) => void
    }
  ) {
    if (!checkAIConfig()) {
      return false
    }

    isGenerating.value = true
    summary.value = ''

    try {
      const stream = summarizeDocumentStream(documentId, {
        customPrompt: options?.customPrompt,
        includeStructure: options?.includeStructure ?? true
      })

      for await (const chunk of stream) {
        summary.value += chunk
        options?.onChunk?.(chunk)
      }

      ElMessage.success('归纳完成')
      return true
    } catch (error: any) {
      ElMessage.error(`归纳失败：${error.message}`)
      summary.value = ''
      return false
    } finally {
      isGenerating.value = false
    }
  }

  /**
   * 重置状态
   */
  function reset() {
    isGenerating.value = false
    summary.value = ''
    stats.value = null
  }

  return {
    isGenerating,
    summary,
    stats,
    checkAIConfig,
    loadStats,
    generateSummary,
    reset
  }
}

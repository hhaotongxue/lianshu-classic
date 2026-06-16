/**
 * useUIAction Composable
 *
 * 这个 composable 简化了在 Vue 组件中注册函数操作的过程。
 * 它会在组件挂载时注册操作，在组件卸载时自动注销。
 *
 * 使用场景：
 * - 刷新数据列表
 * - 调用 API
 * - 执行业务逻辑
 * - 任何没有对应 UI 按钮的操作
 */

import { onMounted, onUnmounted } from 'vue'
import { registerAction, unregisterAction, type UIActionFunction } from '@/views/ai/controller.ts'

/**
 * 注册一个 UI 操作
 *
 * @param aiId - AI 用来识别这个操作的唯一标识符
 * @param action - 要执行的函数
 * @param description - 操作的描述，帮助 AI 理解这个操作是做什么的
 *
 * @example
 * ```typescript
 * import { useUIAction } from '@/ai/composables/useUIAction'
 *
 * // 在 setup 中使用
 * const loadKnowledgeBases = async () => {
 *   const response = await getKnowledgeBaseListAPI({})
 *   knowledgeBases.value = response.data
 * }
 *
 * useUIAction('action_refresh_knowledge_bases', loadKnowledgeBases, '刷新知识库列表')
 * ```
 */
export function useUIAction(
  aiId: string,
  action: UIActionFunction,
  description?: string
) {
  // 组件挂载时注册操作
  onMounted(() => {
    registerAction(aiId, action, description)
  })

  // 组件卸载时注销操作
  onUnmounted(() => {
    unregisterAction(aiId)
  })
}

/**
 * 批量注册多个 UI 操作
 *
 * @param actions - 操作列表
 *
 * @example
 * ```typescript
 * useUIActions([
 *   { id: 'action_refresh_knowledge_bases', action: loadKnowledgeBases, description: '刷新知识库列表' },
 *   { id: 'action_load_more', action: loadMore, description: '加载更多' },
 *   { id: 'action_clear_cache', action: clearCache, description: '清空缓存' }
 * ])
 * ```
 */
export function useUIActions(
  actions: Array<{
    id: string
    action: UIActionFunction
    description?: string
  }>
) {
  // 组件挂载时注册所有操作
  onMounted(() => {
    actions.forEach(({ id, action, description }) => {
      registerAction(id, action, description)
    })
  })

  // 组件卸载时注销所有操作
  onUnmounted(() => {
    actions.forEach(({ id }) => {
      unregisterAction(id)
    })
  })
}

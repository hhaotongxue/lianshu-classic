/**
 * UI Agent Controller
 *
 * 这个模块提供了一个"UI 注册中心"，允许 AI 通过唯一的标识符（AI ID）
 * 来查找和操控页面上的任何元素（按钮、输入框等）或执行任何函数操作。
 *
 * 核心思想：就像给界面上的每个可交互元素或操作贴上"暗号"标签，
 * AI 只需要知道这个"暗号"，就能远程触发对应的操作。
 *
 * 支持两种类型的注册：
 * 1. DOM 元素（按钮、输入框等）- 通过 registerElement()
 * 2. 函数操作（API 调用、数据加载等）- 通过 registerAction()
 */

// 函数操作类型
export type UIActionFunction = (options?: any) => void | Promise<void>

// UI 操作注册信息接口
interface UIAction {
  type: 'element' | 'function'          // 操作类型
  domElement?: HTMLElement              // DOM 元素（当 type 为 'element' 时）
  action?: UIActionFunction             // 函数操作（当 type 为 'function' 时）
  description?: string                  // 操作的描述
  metadata?: Record<string, any>        // 额外的元数据
}

// UI 注册表：存放 AI ID -> UI 操作的映射
const uiRegistry = new Map<string, UIAction>()

/**
 * 注册一个 UI 元素到注册中心
 * @param aiId - AI 用来识别这个元素的唯一标识符
 * @param domElement - DOM 元素本身
 * @param description - 可选的描述，帮助 AI 理解这个元素的作用
 * @param metadata - 可选的元数据
 */
export function registerElement(
  aiId: string,
  domElement: HTMLElement,
  description?: string,
  metadata?: Record<string, any>
) {
  if (uiRegistry.has(aiId)) {
    console.warn(`⚠️ UI 操作已存在，正在覆盖: ${aiId}`)
  }

  uiRegistry.set(aiId, {
    type: 'element',
    domElement,
    description,
    metadata
  })

  console.log(`🔌 已连接 UI 元素: ${aiId}${description ? ` (${description})` : ''}`)
}

/**
 * 注册一个函数操作到注册中心
 * 适用于没有对应 UI 元素的操作，比如：刷新数据、调用 API、执行业务逻辑等
 *
 * @param aiId - AI 用来识别这个操作的唯一标识符
 * @param action - 要执行的函数
 * @param description - 操作的描述，帮助 AI 理解这个操作是做什么的
 * @param metadata - 可选的元数据
 *
 * @example
 * ```typescript
 * // 注册一个刷新知识库列表的操作
 * registerAction('action_refresh_books', async () => {
 *   await loadBooks()
 * }, '刷新知识库列表')
 *
 * // 注册一个带参数的操作
 * registerAction('action_delete_book', async (options) => {
 *   await deleteBook(options.bookId)
 * }, '删除指定知识库')
 * ```
 */
export function registerAction(
  aiId: string,
  action: UIActionFunction,
  description?: string,
  metadata?: Record<string, any>
) {
  if (uiRegistry.has(aiId)) {
    console.warn(`⚠️ UI 操作已存在，正在覆盖: ${aiId}`)
  }

  uiRegistry.set(aiId, {
    type: 'function',
    action,
    description,
    metadata
  })

  console.log(`⚙️ 已注册操作: ${aiId}${description ? ` (${description})` : ''}`)
}

/**
 * 从注册中心注销一个 UI 操作（元素或函数）
 * @param aiId - 要注销的操作的 AI ID
 */
export function unregisterElement(aiId: string) {
  const action = uiRegistry.get(aiId)
  const removed = uiRegistry.delete(aiId)
  if (removed) {
    const icon = action?.type === 'function' ? '⚙️' : '🔌'
    console.log(`${icon} 已注销操作: ${aiId}`)
  }
}

// 为了保持向后兼容，提供一个别名
export const unregisterAction = unregisterElement

/**
 * 获取当前所有已注册的 UI 操作列表（包括元素和函数）
 * @returns 包含 AI ID、类型和描述的数组，可用于构建 AI 的上下文
 */
export function getRegisteredElements(): Array<{ id: string; type: 'element' | 'function'; description: string }> {
  const actions: Array<{ id: string; type: 'element' | 'function'; description: string }> = []

  uiRegistry.forEach((action, aiId) => {
    actions.push({
      id: aiId,
      type: action.type,
      description: action.description || (action.type === 'element' ? '未描述的元素' : '未描述的操作')
    })
  })

  return actions
}

/**
 * 触发 UI 操作（核心方法）
 * 这个方法会被 AI 对话系统调用，用于执行用户通过语音/文字描述的操作
 *
 * 支持两种类型的操作：
 * 1. DOM 元素操作（click、focus、input、hover）
 * 2. 函数调用（直接执行注册的函数）
 *
 * @param aiId - 要操作的 AI ID
 * @param action - 要执行的动作类型（默认为 'click'，对于函数类型会被忽略）
 * @param params - 可选的参数
 * @returns Promise<boolean> - 操作是否成功
 */
export async function triggerUIAction(
  aiId: string,
  action: 'click' | 'focus' | 'input' | 'hover' | 'execute' = 'click',
  params?: { value?: string; [key: string]: any }
): Promise<boolean> {
  const uiAction = uiRegistry.get(aiId)

  if (!uiAction) {
    console.warn(`❌ AI 试图操作不存在的项: ${aiId}`)
    return false
  }

  console.log(`🤖 AI 正在执行操作: ${action} on ${aiId}`)
  console.log(`📦 传递的参数 params:`, params)

  try {
    // 如果是函数类型，直接执行函数
    if (uiAction.type === 'function') {
      if (uiAction.action) {
        console.log(`⚙️ 执行函数操作: ${aiId}`)
        await uiAction.action(params)
        return true
      } else {
        console.error(`❌ 函数操作未定义: ${aiId}`)
        return false
      }
    }

    // 如果是元素类型，执行 DOM 操作
    if (uiAction.type === 'element') {
      const { domElement } = uiAction

      if (!domElement) {
        console.error(`❌ DOM 元素未定义: ${aiId}`)
        return false
      }

      // 根据不同的动作类型执行相应的操作
      switch (action) {
        case 'click':
        case 'execute':  // execute 对于元素类型等同于 click
          // 模拟原生点击，就像用户亲手点的一样
          domElement.click()
          highlightElement(domElement, 'click')
          break

        case 'focus':
          // 聚焦到元素（通常用于输入框）
          if (domElement instanceof HTMLInputElement ||
              domElement instanceof HTMLTextAreaElement) {
            domElement.focus()
            highlightElement(domElement, 'focus')
          }
          break

        case 'input':
          // 填入内容（用于输入框）
          if ((domElement instanceof HTMLInputElement ||
               domElement instanceof HTMLTextAreaElement) &&
              params?.value !== undefined) {
            domElement.value = params.value
            // 触发 input 事件，让 Vue 的 v-model 能够感知到变化
            domElement.dispatchEvent(new Event('input', { bubbles: true }))
            highlightElement(domElement, 'input')
          }
          break

        case 'hover':
          // 模拟鼠标悬停
          domElement.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }))
          highlightElement(domElement, 'hover')
          setTimeout(() => {
            domElement.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }))
          }, 1000)
          break

        default:
          console.warn(`⚠️ 不支持的操作类型: ${action}`)
          return false
      }

      return true
    }

    return false
  } catch (error) {
    console.error(`❌ 执行 UI 操作失败:`, error)
    return false
  }
}

/**
 * 视觉反馈：高亮显示被操作的元素
 * 当 AI 触发某个操作时，给用户一个明确的视觉提示
 *
 * @param element - 要高亮的 DOM 元素
 * @param actionType - 操作类型，决定高亮的颜色
 */
function highlightElement(
  element: HTMLElement,
  actionType: 'click' | 'focus' | 'input' | 'hover'
) {
  // 保存原始样式
  const originalBoxShadow = element.style.boxShadow
  const originalTransition = element.style.transition

  // 根据操作类型选择不同的高亮颜色
  const highlightColors = {
    click: '0 0 15px 3px rgba(59, 130, 246, 0.8)', // 蓝色：点击
    focus: '0 0 15px 3px rgba(34, 197, 94, 0.8)',  // 绿色：聚焦
    input: '0 0 15px 3px rgba(168, 85, 247, 0.8)', // 紫色：输入
    hover: '0 0 15px 3px rgba(251, 191, 36, 0.8)'  // 黄色：悬停
  }

  // 应用高亮效果
  element.style.transition = 'box-shadow 0.3s ease-in-out'
  element.style.boxShadow = highlightColors[actionType]

  // 500ms 后移除高亮
  setTimeout(() => {
    element.style.boxShadow = originalBoxShadow
    setTimeout(() => {
      element.style.transition = originalTransition
    }, 300)
  }, 500)
}

/**
 * 清空整个注册表（通常用于页面卸载或重置）
 */
export function clearRegistry() {
  console.log(`🧹 清空 UI 注册表，共移除 ${uiRegistry.size} 个元素`)
  uiRegistry.clear()
}

/**
 * 获取注册表的当前大小
 */
export function getRegistrySize(): number {
  return uiRegistry.size
}

/**
 * 检查某个 AI ID 是否已注册
 */
export function isElementRegistered(aiId: string): boolean {
  return uiRegistry.has(aiId)
}

/**
 * 导出注册表快照（用于调试）
 */
export function getRegistrySnapshot(): Record<string, { description: string; metadata?: Record<string, any> }> {
  const snapshot: Record<string, { description: string; metadata?: Record<string, any> }> = {}

  uiRegistry.forEach((element, aiId) => {
    snapshot[aiId] = {
      description: element.description || '未描述',
      metadata: element.metadata
    }
  })

  return snapshot
}

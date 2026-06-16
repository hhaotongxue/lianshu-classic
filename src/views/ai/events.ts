/**
 * 全局事件定义
 *
 * 统一管理所有事件名，避免字符串拼写错误
 * 采用 camelCase 命名规范，保持一致性
 *
 * 使用方式：
 * - 发送事件：emitEvent(EVENTS.knowledgeBaseShelfRefresh)
 * - 监听事件：onEvent(EVENTS.knowledgeBaseShelfRefresh, handler)
 */

/**
 * 全局事件常量
 * 所有事件名统一在这里定义，使用 camelCase 命名
 */
export const EVENTS = {
  // ==================== 书架相关 ====================
  knowledgeBaseShelfRefresh: 'knowledgeBaseShelf.refresh',
  knowledgeBaseShelfNavigate: 'knowledgeBaseShelf.navigate',

  // ==================== 打卡相关 ====================
  checkinSwitchTab: 'checkin.switchTab',
  checkinToggle: 'checkin.toggle',
  checkinFilterType: 'checkin.filterType',
  checkinOpenAddForm: 'checkin.openAddForm',
  checkinEditItem: 'checkin.editItem',
  checkinDeleteItem: 'checkin.deleteItem',
  checkinOpenShare: 'checkin.openShare',

  // ==================== 知识库详情相关 ====================
  knowledgeBaseSelectChapter: 'knowledgeBase.selectChapter',
  knowledgeBaseNextChapter: 'knowledgeBase.nextChapter',
  knowledgeBasePreviousChapter: 'knowledgeBase.previousChapter',
  knowledgeBaseToggleSettings: 'knowledgeBase.toggleSettings',

  // ==================== 设置页面相关 ====================
  settingsOpen: 'settings.open',
  settingsSwitchTab: 'settings.switchTab',

  // ==================== 首页相关 ====================
  navigateToCultivation: 'home.navigateToCultivation',
  navigateToUniverse: 'home.navigateToUniverse',
  homeSwitchTab: 'home.switchTab',

  // ==================== 全局通用 ====================
  themeChange: 'global.themeChange',
  localeChange: 'global.localeChange',
  sidebarToggle: 'global.sidebarToggle',
  aiPanelOpen: 'global.aiPanelOpen',
  cacheClear: 'global.cacheClear',
} as const

/**
 * 事件名类型
 * 用于 TypeScript 类型检查
 */
export type EventName = typeof EVENTS[keyof typeof EVENTS]

/**
 * 辅助函数：发送全局事件
 *
 * @param eventName - 事件名（从 EVENTS 中选择）
 * @param detail - 事件携带的数据（可选）
 *
 * @example
 * ```typescript
 * // 无参数事件
 * emitEvent(EVENTS.knowledgeBaseShelfRefresh)
 *
 * // 带参数事件
 * emitEvent(EVENTS.knowledgeBaseShelfDelete, { knowledgeBaseId: 123 })
 * ```
 */
export function emitEvent(eventName: EventName, detail?: any) {
  console.log(`📤 [Event] 发送事件: ${eventName}`, detail || '')
  window.dispatchEvent(new CustomEvent(eventName, { detail }))
}

/**
 * 辅助函数：监听全局事件
 *
 * @param eventName - 事件名（从 EVENTS 中选择）
 * @param handler - 事件处理函数
 * @returns 清理函数，调用后移除监听器
 *
 * @example
 * ```typescript
 * const cleanup = onEvent(EVENTS.knowledgeBaseShelfRefresh, (e) => {
 *   console.log('收到刷新事件', e.detail)
 * })
 *
 * // 不需要时清理
 * cleanup()
 * ```
 */
export function onEvent(
  eventName: EventName,
  handler: (event: CustomEvent) => void
): () => void {
  const listener = handler as EventListener
  window.addEventListener(eventName, listener)

  // 返回清理函数
  return () => {
    window.removeEventListener(eventName, listener)
  }
}

/**
 * 辅助函数：监听一次性事件
 * 事件触发一次后自动移除监听器
 *
 * @param eventName - 事件名
 * @param handler - 事件处理函数
 *
 * @example
 * ```typescript
 * onceEvent(EVENTS.knowledgeBaseShelfRefresh, () => {
 *   console.log('只会执行一次')
 * })
 * ```
 */
export function onceEvent(
  eventName: EventName,
  handler: (event: CustomEvent) => void
) {
  const listener = (e: Event) => {
    handler(e as CustomEvent)
    window.removeEventListener(eventName, listener)
  }
  window.addEventListener(eventName, listener)
}

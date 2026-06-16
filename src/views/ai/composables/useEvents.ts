/**
 * 全局事件监听 Composable
 *
 * 用于监听应用级别的全局事件（由 registerGlobalActions 触发）
 *
 * 设计理念：
 * - 不入侵组件代码，保持组件干净
 * - 统一管理所有全局事件监听
 * - 自动处理生命周期（挂载时注册，卸载时清理）
 * - 类型安全，提供完整的 TypeScript 支持
 * - 按需使用，组件只监听需要的事件
 *
 * @example
 * ```typescript
 * // 在组件中使用
 * useGlobalEvents({
 *   onBookshelfRefresh: () => loadBooks(),
 *   onThemeChange: (isDark) => { isDarkTheme.value = isDark }
 * })
 * ```
 */

import { onMounted, onBeforeUnmount } from 'vue'
import { EVENTS } from '@/views/ai/events.ts'

/**
 * 全局事件处理器接口
 */
export interface GlobalEventHandlers {
  // ==================== 书架相关事件 ====================
  /**
   * 书架刷新事件
   * 触发时机：用户通过 AI 说 "刷新书架"
   */
  onBookshelfRefresh?: () => void

  /**
   * 导航到知识库事件
   * 触发时机：用户通过 AI 说 "打开XX知识库"
   * @param bookId - 知识库ID
   */
  onBookshelfNavigateBook?: (bookId: string | number) => void

  // ==================== 打卡相关事件 ====================
  /**
   * 切换打卡标签页事件
   * 触发时机：用户通过 AI 说 "切换到今日打卡/打卡设置"
   * @param tab - 标签页类型 ('checkin' | 'settings')
   */
  onCheckinSwitchTab?: (tab: string) => void

  /**
   * 切换打卡状态事件
   * 触发时机：用户通过 AI 说 "完成XX打卡"
   * @param itemId - 打卡项ID
   */
  onCheckinToggle?: (itemId: string | number) => void

  /**
   * 筛选打卡类型事件
   * 触发时机：用户通过 AI 说 "只显示炼体打卡"
   * @param type - 打卡类型
   */
  onCheckinFilterType?: (type: string) => void

  /**
   * 打开添加打卡表单事件
   * 触发时机：用户通过 AI 说 "添加新打卡"
   */
  onCheckinOpenAddForm?: () => void

  /**
   * 编辑打卡项事件
   * 触发时机：用户通过 AI 说 "编辑XX打卡"
   * @param itemId - 打卡项ID
   */
  onCheckinEditItem?: (itemId: string | number) => void

  /**
   * 删除打卡项事件
   * 触发时机：用户通过 AI 说 "删除XX打卡"
   * @param itemId - 打卡项ID
   */
  onCheckinDeleteItem?: (itemId: string | number) => void

  /**
   * 打开分享卡片事件
   * 触发时机：用户通过 AI 说 "分享我的打卡成果"
   */
  onCheckinOpenShare?: () => void

  // ==================== 知识库详情相关事件 ====================
  /**
   * 选择章节事件
   * 触发时机：用户通过 AI 说 "打开第一章"
   * @param chapterId - 章节ID
   */
  onBookSelectChapter?: (chapterId: string | number) => void

  /**
   * 下一章节事件
   * 触发时机：用户通过 AI 说 "下一章"
   */
  onBookNextChapter?: () => void

  /**
   * 上一章节事件
   * 触发时机：用户通过 AI 说 "上一章"
   */
  onBookPreviousChapter?: () => void

  /**
   * 切换知识库设置事件
   * 触发时机：用户通过 AI 说 "打开知识库设置"
   */
  onBookToggleSettings?: () => void

  // ==================== 大千世界相关事件 ====================
  /**
   * 筛选帖子分类事件
   * 触发时机：用户通过 AI 说 "只显示炼体帖子"
   * @param category - 分类类型
   */
  onUniverseFilterCategory?: (category: string) => void

  /**
   * 排序帖子事件
   * 触发时机：用户通过 AI 说 "按最新排序"
   * @param sortBy - 排序方式
   */
  onUniverseSortPosts?: (sortBy: string) => void

  /**
   * 搜索帖子事件
   * 触发时机：用户通过 AI 说 "搜索编程相关的帖子"
   * @param query - 搜索关键词
   */
  onUniverseSearch?: (query: string) => void

  /**
   * 打开创建帖子表单事件
   * 触发时机：用户通过 AI 说 "发布新帖子"
   */
  onUniverseOpenCreatePost?: () => void

  /**
   * 点赞帖子事件
   * 触发时机：用户通过 AI 说 "点赞这个帖子"
   * @param postId - 帖子ID
   */
  onUniverseLikePost?: (postId: string | number) => void

  /**
   * 切换帖子评论显示事件
   * 触发时机：用户通过 AI 说 "显示/隐藏评论"
   * @param postId - 帖子ID
   */
  onUniverseToggleComments?: (postId: string | number) => void

  // ==================== 设置页面相关事件 ====================
  /**
   * 打开设置页面事件
   * 触发时机：用户通过 AI 说 "打开设置"
   * @param tab - 设置标签页（可选）
   */
  onSettingsOpen?: (tab?: string) => void

  /**
   * 切换设置标签事件
   * 触发时机：用户通过 AI 说 "打开个人信息设置"
   * @param tab - 设置标签页
   */
  onSettingsSwitchTab?: (tab: string) => void

  // ==================== 首页相关事件 ====================
  /**
   * 导航到闭关修炼事件
   * 触发时机：用户通过 AI 说 "进入闭关修炼"
   */
  onNavigateToCultivation?: () => void

  /**
   * 切换首页标签事件
   * 触发时机：用户通过 AI 说 "切换到XX介绍"
   * @param tab - 标签索引
   */
  onHomeSwitchTab?: (tab: number) => void

  // ==================== 全局通用事件 ====================
  /**
   * 主题切换事件
   * 触发时机：用户通过 AI 说 "切换主题"
   * @param isDark - 是否切换到深色主题
   */
  onThemeChange?: (isDark: boolean) => void

  /**
   * 语言切换事件
   * 触发时机：用户通过 AI 说 "切换语言"
   * @param locale - 新的语言代码（'zh-CN' 或 'en-US'）
   */
  onLocaleChange?: (locale: string) => void

  /**
   * 侧边栏切换事件
   * 触发时机：用户通过 AI 说 "收起/展开侧边栏"
   */
  onSidebarToggle?: () => void

  /**
   * 打开AI助手事件
   * 触发时机：用户通过 AI 说 "打开AI助手"
   */
  onAiPanelOpen?: () => void

  /**
   * 缓存清空事件
   * 触发时机：用户通过 AI 说 "清空缓存"
   */
  onCacheClear?: () => void
}

/**
 * 全局事件名称映射
 */
const EVENT_NAMES = {
  // 书架相关
  BOOKSHELF_REFRESH: 'bookshelf-refresh',
  BOOKSHELF_CREATE_BOOK: 'bookshelf-create-book',
  BOOKSHELF_DELETE_BOOK: 'bookshelf-delete-book',
  BOOKSHELF_NAVIGATE_BOOK: 'bookshelf-navigate-book',

  // 打卡相关
  CHECKIN_SWITCH_TAB: 'checkin-switch-tab',
  CHECKIN_TOGGLE: 'checkin-toggle',
  CHECKIN_FILTER_TYPE: 'checkin-filter-type',
  CHECKIN_OPEN_ADD_FORM: 'checkin-open-add-form',
  CHECKIN_EDIT_ITEM: 'checkin-edit-item',
  CHECKIN_DELETE_ITEM: 'checkin-delete-item',
  CHECKIN_OPEN_SHARE: 'checkin-open-share',

  // 知识库详情相关
  BOOK_SELECT_CHAPTER: 'book-select-chapter',
  BOOK_NEXT_CHAPTER: 'book-next-chapter',
  BOOK_PREVIOUS_CHAPTER: 'book-previous-chapter',
  BOOK_CREATE_CHAPTER: 'book-create-chapter',
  BOOK_DELETE_CHAPTER: 'book-delete-chapter',
  BOOK_TOGGLE_SETTINGS: 'book-toggle-settings',

  // 设置页面相关
  SETTINGS_OPEN: 'settings-open',
  SETTINGS_SWITCH_TAB: 'settings-switch-tab',

  // 首页相关
  NAVIGATE_TO_CULTIVATION: 'navigate-to-cultivation',
  NAVIGATE_TO_UNIVERSE: 'navigate-to-multiverse',
  HOME_SWITCH_TAB: 'home-switch-tab',

  // 全局通用
  THEME_CHANGE: 'theme-change',
  LOCALE_CHANGE: 'locale-change',
  SIDEBAR_TOGGLE: 'sidebar-toggle',
  AI_PANEL_OPEN: 'ai-panel-open',
  CACHE_CLEAR: 'cache-clear'
} as const

/**
 * 全局事件监听 Hook
 *
 * @param handlers - 事件处理器对象
 *
 * @example
 * ```typescript
 * // 只监听需要的事件
 * useGlobalEvents({
 *   onBookshelfRefresh: () => {
 *     console.log('刷新书架')
 *     loadBooks()
 *   }
 * })
 * ```
 *
 * @example
 * ```typescript
 * // 监听多个事件
 * useGlobalEvents({
 *   onBookshelfRefresh: () => loadBooks(),
 *   onThemeChange: (isDark) => {
 *     isDarkTheme.value = isDark
 *   },
 *   onLocaleChange: (locale) => {
 *     i18n.locale.value = locale
 *   }
 * })
 * ```
 */
export function useGlobalEvents(handlers: GlobalEventHandlers) {
  // 存储包装后的事件处理器，用于后续清理
  const wrappedHandlers = new Map<string, EventListener>()

  // ==================== 书架相关事件 ====================

  if (handlers.onBookshelfRefresh) {
    const handler = () => {
      console.log('📚 [Global Event] 收到书架刷新信号')
      handlers.onBookshelfRefresh?.()
    }
    // ✅ 使用统一的事件常量（camelCase）
    wrappedHandlers.set(EVENTS.bookshelfRefresh, handler)
  }

  if (handlers.onBookshelfNavigateBook) {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const bookId = customEvent.detail?.bookId
      if (bookId) {
        console.log('📚 [Global Event] 收到导航知识库信号:', bookId)
        handlers.onBookshelfNavigateBook?.(bookId)
      }
    }
    // ✅ 使用统一的事件常量
    wrappedHandlers.set(EVENTS.bookshelfNavigateBook, handler as EventListener)
  }

  // ==================== 打卡相关事件 ====================

  if (handlers.onCheckinSwitchTab) {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const tab = customEvent.detail?.tab
      if (tab) {
        console.log('✅ [Global Event] 收到切换打卡标签信号:', tab)
        handlers.onCheckinSwitchTab?.(tab)
      }
    }
    wrappedHandlers.set(EVENT_NAMES.CHECKIN_SWITCH_TAB, handler as EventListener)
  }

  if (handlers.onCheckinToggle) {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const itemId = customEvent.detail?.itemId
      if (itemId) {
        console.log('✅ [Global Event] 收到切换打卡状态信号:', itemId)
        handlers.onCheckinToggle?.(itemId)
      }
    }
    wrappedHandlers.set(EVENT_NAMES.CHECKIN_TOGGLE, handler as EventListener)
  }

  if (handlers.onCheckinFilterType) {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const type = customEvent.detail?.type
      if (type) {
        console.log('✅ [Global Event] 收到筛选打卡类型信号:', type)
        handlers.onCheckinFilterType?.(type)
      }
    }
    wrappedHandlers.set(EVENT_NAMES.CHECKIN_FILTER_TYPE, handler as EventListener)
  }

  if (handlers.onCheckinOpenAddForm) {
    const handler = () => {
      console.log('✅ [Global Event] 收到打开添加打卡表单信号')
      handlers.onCheckinOpenAddForm?.()
    }
    wrappedHandlers.set(EVENT_NAMES.CHECKIN_OPEN_ADD_FORM, handler)
  }

  if (handlers.onCheckinEditItem) {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const itemId = customEvent.detail?.itemId
      if (itemId) {
        console.log('✅ [Global Event] 收到编辑打卡项信号:', itemId)
        handlers.onCheckinEditItem?.(itemId)
      }
    }
    wrappedHandlers.set(EVENT_NAMES.CHECKIN_EDIT_ITEM, handler as EventListener)
  }

  if (handlers.onCheckinDeleteItem) {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const itemId = customEvent.detail?.itemId
      if (itemId) {
        console.log('✅ [Global Event] 收到删除打卡项信号:', itemId)
        handlers.onCheckinDeleteItem?.(itemId)
      }
    }
    wrappedHandlers.set(EVENT_NAMES.CHECKIN_DELETE_ITEM, handler as EventListener)
  }

  if (handlers.onCheckinOpenShare) {
    const handler = () => {
      console.log('✅ [Global Event] 收到打开分享卡片信号')
      handlers.onCheckinOpenShare?.()
    }
    wrappedHandlers.set(EVENT_NAMES.CHECKIN_OPEN_SHARE, handler)
  }

  // ==================== 知识库详情相关事件 ====================

  if (handlers.onBookSelectChapter) {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const chapterId = customEvent.detail?.chapterId
      if (chapterId) {
        console.log('📖 [Global Event] 收到选择章节信号:', chapterId)
        handlers.onBookSelectChapter?.(chapterId)
      }
    }
    // ✅ 使用统一的事件常量
    wrappedHandlers.set(EVENTS.bookSelectChapter, handler as EventListener)
  }

  if (handlers.onBookNextChapter) {
    const handler = () => {
      console.log('📖 [Global Event] 收到下一章信号')
      handlers.onBookNextChapter?.()
    }
    // ✅ 使用统一的事件常量
    wrappedHandlers.set(EVENTS.bookNextChapter, handler)
  }

  if (handlers.onBookPreviousChapter) {
    const handler = () => {
      console.log('📖 [Global Event] 收到上一章信号')
      handlers.onBookPreviousChapter?.()
    }
    // ✅ 使用统一的事件常量
    wrappedHandlers.set(EVENTS.bookPreviousChapter, handler)
  }

  if (handlers.onBookToggleSettings) {
    const handler = () => {
      console.log('📖 [Global Event] 收到切换知识库设置信号')
      handlers.onBookToggleSettings?.()
    }
    // ✅ 使用统一的事件常量
    wrappedHandlers.set(EVENTS.bookToggleSettings, handler)
  }


  if (handlers.onUniverseFilterCategory) {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const category = customEvent.detail?.category
      if (category) {
        console.log('🌍 [Global Event] 收到筛选帖子分类信号:', category)
        handlers.onUniverseFilterCategory?.(category)
      }
    }
    wrappedHandlers.set(EVENT_NAMES.UNIVERSE_FILTER_CATEGORY, handler as EventListener)
  }

  if (handlers.onUniverseSortPosts) {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const sortBy = customEvent.detail?.sortBy
      if (sortBy) {
        console.log('🌍 [Global Event] 收到排序帖子信号:', sortBy)
        handlers.onUniverseSortPosts?.(sortBy)
      }
    }
    wrappedHandlers.set(EVENT_NAMES.UNIVERSE_SORT_POSTS, handler as EventListener)
  }

  if (handlers.onUniverseSearch) {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const query = customEvent.detail?.query
      if (query) {
        console.log('🌍 [Global Event] 收到搜索帖子信号:', query)
        handlers.onUniverseSearch?.(query)
      }
    }
    wrappedHandlers.set(EVENT_NAMES.UNIVERSE_SEARCH, handler as EventListener)
  }

  if (handlers.onUniverseOpenCreatePost) {
    const handler = () => {
      console.log('🌍 [Global Event] 收到打开创建帖子表单信号')
      handlers.onUniverseOpenCreatePost?.()
    }
    wrappedHandlers.set(EVENT_NAMES.UNIVERSE_OPEN_CREATE_POST, handler)
  }

  if (handlers.onUniverseLikePost) {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const postId = customEvent.detail?.postId
      if (postId) {
        console.log('🌍 [Global Event] 收到点赞帖子信号:', postId)
        handlers.onUniverseLikePost?.(postId)
      }
    }
    wrappedHandlers.set(EVENT_NAMES.UNIVERSE_LIKE_POST, handler as EventListener)
  }

  if (handlers.onUniverseToggleComments) {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const postId = customEvent.detail?.postId
      if (postId) {
        console.log('🌍 [Global Event] 收到切换评论显示信号:', postId)
        handlers.onUniverseToggleComments?.(postId)
      }
    }
    wrappedHandlers.set(EVENT_NAMES.UNIVERSE_TOGGLE_COMMENTS, handler as EventListener)
  }

  // ==================== 设置页面相关事件 ====================

  if (handlers.onSettingsOpen) {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const tab = customEvent.detail?.tab
      console.log('⚙️ [Global Event] 收到打开设置页面信号, 标签:', tab)
      handlers.onSettingsOpen?.(tab)
    }
    wrappedHandlers.set(EVENT_NAMES.SETTINGS_OPEN, handler as EventListener)
  }

  if (handlers.onSettingsSwitchTab) {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const tab = customEvent.detail?.tab
      if (tab) {
        console.log('⚙️ [Global Event] 收到切换设置标签信号:', tab)
        handlers.onSettingsSwitchTab?.(tab)
      }
    }
    wrappedHandlers.set(EVENT_NAMES.SETTINGS_SWITCH_TAB, handler as EventListener)
  }

  // ==================== 首页相关事件 ====================

  if (handlers.onNavigateToCultivation) {
    const handler = () => {
      console.log('🏠 [Global Event] 收到导航到闭关修炼信号')
      handlers.onNavigateToCultivation?.()
    }
    wrappedHandlers.set(EVENT_NAMES.NAVIGATE_TO_CULTIVATION, handler)
  }

  if (handlers.onNavigateToUniverse) {
    const handler = () => {
      console.log('🏠 [Global Event] 收到导航到大千世界信号')
      handlers.onNavigateToUniverse?.()
    }
    wrappedHandlers.set(EVENT_NAMES.NAVIGATE_TO_UNIVERSE, handler)
  }

  if (handlers.onHomeSwitchTab) {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const tab = customEvent.detail?.tab
      if (tab !== undefined) {
        console.log('🏠 [Global Event] 收到切换首页标签信号:', tab)
        handlers.onHomeSwitchTab?.(tab)
      }
    }
    wrappedHandlers.set(EVENT_NAMES.HOME_SWITCH_TAB, handler as EventListener)
  }

  // ==================== 全局通用事件 ====================

  if (handlers.onThemeChange) {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const isDark = customEvent.detail?.isDark ?? false
      console.log('🎨 [Global Event] 收到主题切换信号:', isDark ? '深色' : '浅色')
      handlers.onThemeChange?.(isDark)
    }
    wrappedHandlers.set(EVENT_NAMES.THEME_CHANGE, handler as EventListener)
  }

  if (handlers.onLocaleChange) {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const locale = customEvent.detail?.locale
      if (locale) {
        console.log('🌐 [Global Event] 收到语言切换信号:', locale)
        handlers.onLocaleChange?.(locale)
      }
    }
    wrappedHandlers.set(EVENT_NAMES.LOCALE_CHANGE, handler as EventListener)
  }

  if (handlers.onSidebarToggle) {
    const handler = () => {
      console.log('🔀 [Global Event] 收到侧边栏切换信号')
      handlers.onSidebarToggle?.()
    }
    wrappedHandlers.set(EVENT_NAMES.SIDEBAR_TOGGLE, handler)
  }

  if (handlers.onAiPanelOpen) {
    const handler = () => {
      console.log('🤖 [Global Event] 收到打开AI助手信号')
      handlers.onAiPanelOpen?.()
    }
    wrappedHandlers.set(EVENT_NAMES.AI_PANEL_OPEN, handler)
  }

  if (handlers.onCacheClear) {
    const handler = () => {
      console.log('🧹 [Global Event] 收到清空缓存信号')
      handlers.onCacheClear?.()
    }
    wrappedHandlers.set(EVENT_NAMES.CACHE_CLEAR, handler)
  }

  // 组件挂载时注册所有事件监听
  onMounted(() => {
    wrappedHandlers.forEach((handler, eventName) => {
      window.addEventListener(eventName, handler)
    })

    if (wrappedHandlers.size > 0) {
      console.log(
        `✅ [Global Events] 已注册 ${wrappedHandlers.size} 个全局事件监听器:`,
        Array.from(wrappedHandlers.keys())
      )
    }
  })

  // 组件卸载时自动清理所有事件监听
  onBeforeUnmount(() => {
    wrappedHandlers.forEach((handler, eventName) => {
      window.removeEventListener(eventName, handler)
    })

    if (wrappedHandlers.size > 0) {
      console.log(
        `🔌 [Global Events] 已移除 ${wrappedHandlers.size} 个全局事件监听器:`,
        Array.from(wrappedHandlers.keys())
      )
    }
  })
}

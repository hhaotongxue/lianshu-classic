/**
 * 全局 UI 操作注册
 *
 * 这个文件在应用启动时执行，注册所有全局可用的 UI 操作
 * 不依赖任何组件，打开网站就立即可用
 *
 * 设计原则：
 * - 全局操作只负责"通知"，不负责"数据获取"
 * - 具体的数据加载由监听事件的组件自己完成
 * - 保持职责单一，避免重复代码
 */

import { registerAction } from '@/views/ai/controller.ts'
import { EVENTS, emitEvent } from '@/views/ai/events.ts'

/**
 * 注册所有全局操作
 * 在 main.ts 中调用此函数
 */
export function registerGlobalActions() {
  console.log('🚀 开始注册全局 UI 操作...')

  // ==================== 书架相关操作 ====================

  /**
   * 刷新书架数据
   * 触发方式：用户对 AI 说 "刷新书架"、"重新加载知识库列表"
   *
   * 注意：这里只负责发送"刷新"信号，不负责获取数据
   * 具体的数据加载由监听此事件的组件自己完成
   */
  registerAction(
    'knowledgeBaseShelfRefresh',  // ✅ 统一使用 camelCase
    () => {
      emitEvent(EVENTS.knowledgeBaseShelfRefresh)
    },
    '重新加载书架数据'
  )

  // ==================== 主题相关操作 ====================

  /**
   * 切换主题
   * 触发方式：用户对 AI 说 "切换主题"、"切换成深色模式"
   */
  registerAction(
    'action_toggle_theme',
    () => {
      console.log('🎨 切换主题...')
      const root = document.documentElement
      const isDark = root.classList.contains('dark-theme')

      if (isDark) {
        root.classList.remove('dark-theme')
        localStorage.setItem('theme', 'light')
        console.log('✅ 已切换到浅色主题')
      } else {
        root.classList.add('dark-theme')
        localStorage.setItem('theme', 'dark')
        console.log('✅ 已切换到深色主题')
      }

      // 触发自定义事件，通知所有组件主题已变化
      window.dispatchEvent(new CustomEvent('theme-change', {
        detail: { isDark: !isDark }
      }))
    },
    '切换深色/浅色主题'
  )

  // ==================== 语言相关操作 ====================

  /**
   * 切换语言
   * 触发方式：用户对 AI 说 "切换语言"、"切换成英文"
   */
  registerAction(
    'action_toggle_language',
    () => {
      console.log('🌐 切换语言...')
      const currentLocale = localStorage.getItem('locale') || 'zh-CN'
      const newLocale = currentLocale === 'zh-CN' ? 'en-US' : 'zh-CN'

      localStorage.setItem('locale', newLocale)
      console.log('✅ 语言已切换到:', newLocale)

      // 触发自定义事件，通知所有组件语言已变化
      window.dispatchEvent(new CustomEvent('locale-change', {
        detail: { locale: newLocale }
      }))

      // 刷新页面以应用新语言
      window.location.reload()
    },
    '切换中文/英文语言'
  )

  // ==================== 导航相关操作 ====================

  /**
   * 跳转到指定页面
   * 这是一个通用的导航函数，可以被其他操作调用
   */
  const navigateToPage = (path: string) => {
    console.log('📍 导航到:', path)
    window.location.href = path
  }

  /**
   * 打开书架页面
   * 触发方式：用户对 AI 说 "打开书架"、"去书架页面"
   */
  registerAction(
    'action_open_bookshelf',
    () => {
      navigateToPage('/cultivation/knowledge-base')
    },
    '打开书架页面'
  )

  /**
   * 打开首页
   * 触发方式：用户对 AI 说 "回到首页"、"打开主页"
   */
  registerAction(
    'action_open_home',
    () => {
      navigateToPage('/')
    },
    '打开首页'
  )

  /**
   * 导航到知识库详情
   * 触发方式：用户对 AI 说 "打开XX知识库"
   */
  registerAction(
    'knowledgeBaseShelfNavigate',  // ✅ 统一使用 camelCase
    (params?: any) => {
      const knowledgeBaseId = params?.knowledgeBaseId || params?.bookId  // 兼容旧参数名
      if (knowledgeBaseId) {
        emitEvent(EVENTS.knowledgeBaseShelfNavigate, { knowledgeBaseId })
      }
    },
    '打开指定知识库'
  )

  // ==================== 打卡相关操作 ====================

  /**
   * 切换打卡标签页
   * 触发方式：用户对 AI 说 "切换到今日打卡"、"打开打卡设置"
   */
  registerAction(
    'checkinSwitchTab',  // ✅ 统一使用 camelCase
    (params?: any) => {
      const tab = params?.tab
      if (tab) {
        emitEvent(EVENTS.checkinSwitchTab, { tab })
      }
    },
    '切换打卡标签页'
  )

  /**
   * 切换打卡状态
   * 触发方式：用户对 AI 说 "完成晨间冥想打卡"
   */
  registerAction(
    'checkinToggle',  // ✅ 统一使用 camelCase
    (params?: any) => {
      const itemId = params?.itemId
      if (itemId) {
        emitEvent(EVENTS.checkinToggle, { itemId })
      }
    },
    '切换打卡完成状态'
  )

  /**
   * 筛选打卡类型
   * 触发方式：用户对 AI 说 "只显示炼体打卡"
   */
  registerAction(
    'checkinFilterType',  // ✅ 统一使用 camelCase
    (params?: any) => {
      const type = params?.type
      if (type) {
        emitEvent(EVENTS.checkinFilterType, { type })
      }
    },
    '筛选打卡项类型'
  )

  /**
   * 打开添加打卡表单
   * 触发方式：用户对 AI 说 "添加新打卡"
   */
  registerAction(
    'checkinOpenAddForm',  // ✅ 统一使用 camelCase
    () => {
      emitEvent(EVENTS.checkinOpenAddForm)
    },
    '打开添加打卡表单'
  )

  /**
   * 打开分享卡片
   * 触发方式：用户对 AI 说 "分享我的打卡成果"
   */
  registerAction(
    'checkinOpenShare',  // ✅ 统一使用 camelCase
    () => {
      emitEvent(EVENTS.checkinOpenShare)
    },
    '打开打卡分享卡片'
  )

  // ==================== 知识库详情相关操作 ====================

  /**
   * 选择章节
   * 触发方式：用户对 AI 说 "打开第一章"
   */
  registerAction(
    'knowledgeBaseSelectChapter',  // ✅ 统一使用 camelCase
    (params?: any) => {
      const chapterId = params?.chapterId
      if (chapterId) {
        emitEvent(EVENTS.knowledgeBaseSelectChapter, { chapterId })
      }
    },
    '选择并跳转到指定章节'
  )

  /**
   * 下一章
   * 触发方式：用户对 AI 说 "下一章"
   */
  registerAction(
    'knowledgeBaseNextChapter',  // ✅ 统一使用 camelCase
    () => {
      emitEvent(EVENTS.knowledgeBaseNextChapter)
    },
    '跳转到下一章'
  )

  /**
   * 上一章
   * 触发方式：用户对 AI 说 "上一章"
   */
  registerAction(
    'knowledgeBasePreviousChapter',  // ✅ 统一使用 camelCase
    () => {
      emitEvent(EVENTS.knowledgeBasePreviousChapter)
    },
    '跳转到上一章'
  )

  /**
   * 切换知识库设置
   * 触发方式：用户对 AI 说 "打开知识库设置"
   */
  registerAction(
    'knowledgeBaseToggleSettings',  // ✅ 统一使用 camelCase
    () => {
      emitEvent(EVENTS.knowledgeBaseToggleSettings)
    },
    '打开/关闭知识库设置'
  )

  // ==================== 大千世界相关操作 ====================

  /**
   * 筛选帖子分类
   * 触发方式：用户对 AI 说 "只显示炼体帖子"
   */
  registerAction(
    'universeFilterCategory',  // ✅ 统一使用 camelCase
    (params?: any) => {
      const category = params?.category
      if (category) {
        emitEvent(EVENTS.universeFilterCategory, { category })
      }
    },
    '筛选帖子分类'
  )

  /**
   * 排序帖子
   * 触发方式：用户对 AI 说 "按最新排序"
   */
  registerAction(
    'universeSortPosts',  // ✅ 统一使用 camelCase
    (params?: any) => {
      const sortBy = params?.sortBy
      if (sortBy) {
        emitEvent(EVENTS.universeSortPosts, { sortBy })
      }
    },
    '更改帖子排序方式'
  )

  /**
   * 搜索帖子
   * 触发方式：用户对 AI 说 "搜索编程相关的帖子"
   */
  registerAction(
    'universeSearch',  // ✅ 统一使用 camelCase
    (params?: any) => {
      const query = params?.query
      if (query) {
        emitEvent(EVENTS.universeSearch, { query })
      }
    },
    '搜索帖子'
  )

  /**
   * 打开创建帖子表单
   * 触发方式：用户对 AI 说 "发布新帖子"
   */
  registerAction(
    'universeOpenCreatePost',  // ✅ 统一使用 camelCase
    () => {
      emitEvent(EVENTS.universeOpenCreatePost)
    },
    '打开发布新帖子表单'
  )

  /**
   * 切换评论显示
   * 触发方式：用户对 AI 说 "显示/隐藏评论"
   */
  registerAction(
    'universeToggleComments',  // ✅ 统一使用 camelCase
    (params?: any) => {
      const postId = params?.postId
      if (postId) {
        emitEvent(EVENTS.universeToggleComments, { postId })
      }
    },
    '展开/收起帖子评论'
  )

  // ==================== 设置页面相关操作 ====================

  /**
   * 打开设置页面
   * 触发方式：用户对 AI 说 "打开设置"
   */
  registerAction(
    'settingsOpen',  // ✅ 统一使用 camelCase
    (params?: any) => {
      const tab = params?.tab
      emitEvent(EVENTS.settingsOpen, { tab })
    },
    '打开设置页面'
  )

  /**
   * 切换设置标签
   * 触发方式：用户对 AI 说 "打开个人信息设置"
   */
  registerAction(
    'settingsSwitchTab',  // ✅ 统一使用 camelCase
    (params?: any) => {
      const tab = params?.tab
      if (tab) {
        emitEvent(EVENTS.settingsSwitchTab, { tab })
      }
    },
    '切换设置标签页'
  )

  // ==================== 首页相关操作 ====================

  /**
   * 导航到闭关修炼
   * 触发方式：用户对 AI 说 "进入闭关修炼"
   */
  registerAction(
    'navigateToCultivation',  // ✅ 统一使用 camelCase
    () => {
      emitEvent(EVENTS.navigateToCultivation)
      navigateToPage('/cultivation')
    },
    '进入闭关修炼页面'
  )


  /**
   * 切换首页标签
   * 触发方式：用户对 AI 说 "切换到闭关修炼介绍"
   */
  registerAction(
    'homeSwitchTab',  // ✅ 统一使用 camelCase
    (params?: any) => {
      const tab = params?.tab
      if (tab !== undefined) {
        emitEvent(EVENTS.homeSwitchTab, { tab })
      }
    },
    '切换首页功能标签'
  )

  // ==================== 其他全局操作 ====================

  /**
   * 侧边栏切换
   * 触发方式：用户对 AI 说 "收起侧边栏"、"展开侧边栏"
   */
  registerAction(
    'sidebarToggle',  // ✅ 统一使用 camelCase
    () => {
      emitEvent(EVENTS.sidebarToggle)
    },
    '展开/收起侧边栏'
  )

  /**
   * 打开AI助手
   * 触发方式：用户对 AI 说 "打开AI助手"、"呼叫助手"
   */
  registerAction(
    'aiPanelOpen',  // ✅ 统一使用 camelCase
    () => {
      emitEvent(EVENTS.aiPanelOpen)
    },
    '打开AI助手面板'
  )

  /**
   * 清空缓存
   * 触发方式：用户对 AI 说 "清空缓存"、"清除本地数据"
   */
  registerAction(
    'cacheClear',  // ✅ 统一使用 camelCase
    () => {
      console.log('🧹 清空缓存...')
      const confirm = window.confirm('确定要清空所有缓存吗？')
      if (confirm) {
        localStorage.clear()
        sessionStorage.clear()
        emitEvent(EVENTS.cacheClear)
        console.log('✅ 缓存已清空')
        window.location.reload()
      }
    },
    '清空本地缓存'
  )

  console.log('✅ 全局 UI 操作注册完成！')
}

/**
 * 注销所有全局操作
 * 通常在应用卸载时调用（可选）
 */
export function unregisterGlobalActions() {
  // 如果需要，可以在这里注销所有操作
  console.log('🔌 注销全局 UI 操作')
}

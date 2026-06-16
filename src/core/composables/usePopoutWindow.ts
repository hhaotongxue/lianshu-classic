/**
 * usePopoutWindow - 在新窗口打开当前/指定路由
 * 
 * 利用 Tauri WebviewWindow API 创建独立窗口，
 * 非 Tauri 环境降级为 window.open()。
 */
import { computed } from 'vue'
import { useRoute } from 'vue-router'

// 检测是否在 Tauri 环境中
const isTauri = typeof window !== 'undefined' && '__TAURI__' in window

/**
 * 检查当前窗口是否为弹出窗口（通过 URL 参数判断）
 */
function checkIsPopout(): boolean {
    const hash = window.location.hash || ''
    return hash.includes('popout=true')
}

/**
 * 根据路由路径生成页面标题
 */
function getPageTitle(path: string, routeName?: string): string {
    const titleMap: Record<string, string> = {
        '/cultivation/home': '首页',
        '/cultivation/flash': '闪念',
        '/cultivation/daily-log': '日志',
        '/cultivation/world-news': '世界动态',
        '/cultivation/tags': '标签',
        '/cultivation/favorites': '收藏',
        '/cultivation/trajectory': '轨迹',
        '/cultivation/knowledge-base': '知识库',
        '/cultivation/reading': '书架',
        '/cultivation/check-in': '打卡',
        '/cultivation/check-in-settings': '打卡设置',
        '/cultivation/ai-settings': 'AI 设置',
        '/cultivation/self-media': '自媒体',
        '/cultivation/self-media/settings': '自媒体设置',
        '/cultivation/shuling': '书灵',
        '/ai-main': 'AI 助手',
    }

    // 精确匹配
    for (const [key, title] of Object.entries(titleMap)) {
        if (path === key || path.startsWith(key + '?')) {
            return title
        }
    }

    // 知识库详情页：尝试从页面 DOM 获取文档标题
    if (path.includes('/cultivation/knowledge-base/')) {
        const titleEl = document.querySelector('.document-title, .cover-title, h1')
        if (titleEl && titleEl.textContent?.trim()) {
            return titleEl.textContent.trim()
        }
        return '文档'
    }

    // 阅读器页面
    if (path.includes('/cultivation/reading/')) {
        return '阅读'
    }

    // 闪念子页面
    if (path.includes('/cultivation/flash/')) {
        return '闪念'
    }

    // 兜底
    if (routeName) return String(routeName)
    const segments = path.split('/').filter(Boolean)
    return segments[segments.length - 1] || '页面'
}

export function usePopoutWindow() {
    const route = useRoute()

    // 当前窗口是否为弹出窗口
    const isPopout = computed(() => {
        return route.query.popout === 'true'
    })

    /**
     * 在新窗口打开指定路由
     */
    async function openInNewWindow(
        routePath?: string,
        options?: {
            title?: string
            width?: number
            height?: number
        }
    ) {
        const targetPath = routePath || route.fullPath
        const separator = targetPath.includes('?') ? '&' : '?'
        const popoutPath = `${targetPath}${separator}popout=true`

        // 生成窗口标题：炼书 - 页面名称
        const pageTitle = options?.title || getPageTitle(route.path, route.name as string)
        const windowTitle = `炼书 - ${pageTitle}`

        if (isTauri) {
            try {
                const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow')

                const label = `popout-${Date.now()}`

                const webview = new WebviewWindow(label, {
                    url: `index.html#${popoutPath}`,
                    title: windowTitle,
                    width: options?.width || 1000,
                    height: options?.height || 700,
                    minWidth: 600,
                    minHeight: 400,
                    resizable: true,
                    center: true,
                    decorations: true,
                    dragDropEnabled: false,
                    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                })

                webview.once('tauri://created', () => {
                    console.log('[PopoutWindow] 新窗口已创建:', label, windowTitle)
                })

                webview.once('tauri://error', (e) => {
                    console.error('[PopoutWindow] 创建窗口失败:', e)
                })
            } catch (error) {
                console.error('[PopoutWindow] 打开新窗口失败:', error)
                window.open(`/#${popoutPath}`, '_blank')
            }
        } else {
            window.open(`/#${popoutPath}`, '_blank')
        }
    }

    return {
        isPopout,
        openInNewWindow
    }
}

/**
 * 非组件上下文中使用的简单检查函数
 */
export function isPopoutWindow(): boolean {
    return checkIsPopout()
}

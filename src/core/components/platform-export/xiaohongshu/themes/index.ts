/**
 * 小红书内置主题
 */

import freshCss from './fresh.css?raw'
import cuteCss from './cute.css?raw'
import minimalCss from './minimal.css?raw'

export interface XiaohongshuTheme {
    id: string
    name: string
    css: string
    isBuiltIn?: boolean
}

/**
 * 内置主题列表
 */
export const builtInThemes: XiaohongshuTheme[] = [
    {
        id: 'fresh',
        name: '清新风格',
        css: freshCss,
        isBuiltIn: true
    },
    {
        id: 'cute',
        name: '可爱风格',
        css: cuteCss,
        isBuiltIn: true
    },
    {
        id: 'minimal',
        name: '极简风格',
        css: minimalCss,
        isBuiltIn: true
    }
]

/**
 * 根据 ID 获取主题
 */
export function getThemeById(id: string): XiaohongshuTheme | undefined {
    return builtInThemes.find(t => t.id === id)
}

/**
 * 获取默认主题
 */
export function getDefaultTheme(): XiaohongshuTheme {
    return builtInThemes[0]
}

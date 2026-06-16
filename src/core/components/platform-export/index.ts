/**
 * 平台导出组件统一导出
 * 
 * 支持的平台：
 * - 微信公众号 (wechat) ✅
 * - 小红书 (xiaohongshu) ✅ - AI 图片生成模式
 * - X (Twitter) - 预留
 * - 知乎 (zhihu) - 预留
 * - 今日头条 (toutiao) - 预留
 * - 掘金 (juejin) - 预留
 * - CSDN - 预留
 */

// 主容器
export { default as PlatformExportModal } from './PlatformExportModal.vue'

// 微信公众号导出
export { default as WechatExportPanel } from './wechat/WechatExportPanel.vue'
export { builtInThemes as wechatBuiltInThemes, type WechatTheme } from './wechat/themes'

// 小红书导出
export { default as XiaohongshuExportPanel } from './xiaohongshu/XiaohongshuExportPanel.vue'
export type { XiaohongshuTheme } from './xiaohongshu/XiaohongshuExportPanel.vue'

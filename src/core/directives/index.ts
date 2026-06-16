/**
 * 自定义指令统一导出
 *
 * 所有的自定义指令都在这里统一管理和导出
 */

import type { App } from 'vue'
import aiDirective from '@/views/ai/directives/ai.ts'

/**
 * 注册所有自定义指令
 * @param app - Vue 应用实例
 */
export function registerDirectives(app: App) {
  // 注册 v-ai 指令
  app.directive('ai', aiDirective)

  console.log('✅ 自定义指令已注册: v-ai')
}

// 也可以单独导出各个指令，以便按需导入
export { aiDirective }

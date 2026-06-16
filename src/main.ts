import { createApp } from 'vue'
import { createPinia } from 'pinia' // 导入createPinia
import App from './App.vue'
import router from './router'
import i18n from './core/i18n' // 导入i18n
import { registerDirectives } from './core/directives' // 导入自定义指令
import { registerGlobalActions } from '@/views/ai/actions' // 导入全局操作注册
// 导入 Element Plus Message 样式
import 'element-plus/es/components/message/style/css'

// 导入全局CSS变量
import '@/core/assets/styles/variables.css'

// 创建Pinia实例
const pinia = createPinia()

const app = createApp(App)

// 使用Pinia
app.use(pinia)
app.use(router)
app.use(i18n) // 使用i18n

// 注册自定义指令
registerDirectives(app)

// 注册全局 UI 操作（应用启动时立即注册）
registerGlobalActions()

import { initAllDatabases } from '@/core/data/db'
import { initDefaultModuleSettings } from '@/core/data/db/module-setting-repository'
import { initImageSignService } from '@/core/services/image-sign-service'
import { initMaterialsScope } from '@/core/workspace/materials-storage'

// 导入 AI 会话调试工具（开发环境）
if (import.meta.env.DEV) {
  import('@/core/data/db/debug-ai-conversation')
}

const isTrayPopup = window.location.hash.startsWith('#/tray-popup')

const startApp = async () => {
    try {
        await initAllDatabases()
        console.log('Database initialized in main.ts')

        if (!isTrayPopup) {
          await initDefaultModuleSettings()

          // 初始化图床签名服务（拦截私有图床请求自动签名）
          await initImageSignService()

          // 初始化素材 scope（恢复用户自定义的素材路径权限）
          await initMaterialsScope()
        }
    } catch (e) {
        console.error('Failed to initialize database:', e)
    }
    app.mount('#app')
}

startApp()
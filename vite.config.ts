import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
  // Tauri 生产环境需要使用相对路径加载资源
  base: './',
  // Tauri 集成配置
  // 在生产环境下，阻止 vite 在页面加载时混淆 window.__TAURI__ 对象
  clearScreen: false,
  // Tauri 期望一个固定端口，如果端口不可用则失败
  server: {
    port: 5173,
    strictPort: true,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
    // 开发环境的跨域配置
    proxy: {
      '/api': {//表示拦截以/api开头的请求路径
        target: 'http://localhost:8080',
        // target:'http://api.lianshu.show',
        changeOrigin: true,//是否开启跨域
        // rewrite: (path) => path.replace(/^\/api/, '')
        // rewrite: (path) => {
        //   console.log('Original path:', path);
        //   return path.replace(/^\/api/, '');
        // }
      },
      // Agent Server API 代理（开发模式）
      '^/agent-api/': {
        target: 'http://127.0.0.1:31415',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/agent-api/, '')
      },
      '/ai-news-api': {//AI新闻API代理
        target: 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (path) => {
          console.log('AI News API path:', path);
          return path.replace(/^\/ai-news-api/, '');
        }
      },
      '/ai-chat-api': {//AI聊天API代理
        target: 'http://192.168.1.9:7860',
        changeOrigin: true,
        rewrite: (path) => {
          console.log('AI Chat API path:', path);
          return path.replace(/^\/ai-chat-api/, '');
        }
      },
      '/mcp-api': {//MCP服务器API代理
        target: 'http://localhost:9100',
        changeOrigin: true,
        rewrite: (path) => {
          console.log('MCP API path:', path);
          return path.replace(/^\/mcp-api/, '');
        }
      }
    }
  },
  plugins: [vue()],
  // src文件夹配置别名@
  resolve: {
    alias: {
      "@": path.resolve(__dirname, 'src')
    }
  }
})


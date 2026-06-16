import { defineStore } from 'pinia';

// 页面上下文类型
export interface PageContext {
  pageType: string;
  route?: string;
  pageData?: any;
}

// 定义Pinia stores
export const useContextStore = defineStore('context', {
  // 状态
  state: (): PageContext => ({
    pageType: '',
    route: '',
    pageData: null
  }),
  
  // Getters
  getters: {
    // 获取当前页面类型
    currentPageType: (state) => state.pageType,
    
    // 获取当前路由
    currentRoute: (state) => state.route,
    
    // 获取页面数据
    pageDataInfo: (state) => state.pageData
  },
  
  // Actions
  actions: {
    // 更新上下文方法
    updateContext(newContext: Partial<PageContext>) {
      if (newContext.pageType !== undefined) {
        this.pageType = newContext.pageType;
      }
      
      if (newContext.route !== undefined) {
        this.route = newContext.route;
      }
      
      if (newContext.pageData !== undefined) {
        // 如果已有pageData就合并，否则直接赋值
        if (this.pageData) {
          this.pageData = { ...this.pageData, ...newContext.pageData };
        } else {
          this.pageData = newContext.pageData;
        }
      }
    },
    
    // 重置上下文方法
    resetContext() {
      this.pageType = '';
      this.route = '';
      this.pageData = null;
    }
  }
});
/**
 * 新闻文章接口
 */
export interface NewsArticle {
  source_name: string        // 新闻源名称
  source_url: string         // 新闻源网站地址
  url: string               // 具体新闻文章链接
  title: string             // 新闻标题
  content: string           // 文章内容（截取）
  summary: string           // 文章摘要
  crawled_time: string      // 爬取时间 (ISO 8601)
  crawled_at: string        // 存储时间 (ISO 8601)
  success: boolean          // 爬取是否成功
}

/**
 * 新闻源接口
 */
export interface NewsSource {
  name: string              // 新闻源名称
  url: string               // 新闻源URL
  enabled: boolean          // 是否启用
  description: string       // 描述信息
}

/**
 * 新闻API响应接口
 */
export interface NewsResponse {
  success: boolean          // 请求是否成功
  type: string             // 新闻类型（第一手新闻/第二手新闻）
  count: number            // 新闻数量
  data: NewsArticle[]      // 新闻数据
  updated_at: string       // 更新时间
}

/**
 * 系统状态接口
 */
export interface SystemStatus {
  success: boolean
  crawl_status: {
    is_running: boolean
    last_crawl: string
    last_result: {
      firsthand_count: number
      secondhand_count: number
      total_count: number
      crawl_time: string
    } | null
  }
  storage_stats: {
    firsthand_count: number
    secondhand_count: number
    total_count: number
    last_updated: string
  }
  news_sources: {
    第一手新闻源: NewsSource[]
    第二手新闻源: NewsSource[]
  }
  system_time: string
}

/**
 * 新闻源列表响应接口
 */
export interface NewsSourcesResponse {
  success: boolean
  sources: {
    第一手新闻源: NewsSource[]
    第二手新闻源: NewsSource[]
  }
}

/**
 * 爬取响应接口
 */
export interface CrawlResponse {
  success: boolean
  message: string
  status?: string
  check_status_url?: string
}

/**
 * 系统信息响应接口
 */
export interface SystemInfoResponse {
  message: string
  status: string
  stats: {
    firsthand_count: number
    secondhand_count: number
    total_count: number
    last_updated: string
  }
  features: string[]
  endpoints: {
    [key: string]: string
  }
}

/**
 * 新闻标签页类型
 */
export type NewsTabType = 'firsthand' | 'secondhand' 
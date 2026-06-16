import request from '@/core/utils/request'

/**
 * 获取第一手新闻
 * @param limit 新闻数量限制，默认20
 */
export const getFirsthandNews = (limit: number = 20) => {
  return request.get(`/ai/news/firsthand?limit=${limit}`)
}

/**
 * 获取第二手新闻
 * @param limit 新闻数量限制，默认20
 */
export const getSecondhandNews = (limit: number = 20) => {
  return request.get(`/ai/news/secondhand?limit=${limit}`)
}

/**
 * 获取系统状态
 */
export const getSystemStatus = () => {
  return request.get('/ai/news/status')
}

/**
 * 获取新闻源列表
 */
export const getNewsSources = () => {
  return request.get('/ai/news/sources')
}

/**
 * 触发全部新闻爬取
 */
export const triggerCrawlAll = () => {
  return request.post('/ai/news/crawl')
}

/**
 * 触发第一手新闻爬取
 */
export const triggerCrawlFirsthand = () => {
  return request.get('/ai/news/crawl/firsthand')
}

/**
 * 触发第二手新闻爬取
 */
export const triggerCrawlSecondhand = () => {
  return request.get('/ai/news/crawl/secondhand')
}

/**
 * 获取系统首页信息
 */
export const getSystemInfo = () => {
  return request.get('/ai/news/info')
} 
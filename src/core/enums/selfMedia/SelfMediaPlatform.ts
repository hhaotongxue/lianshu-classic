/**
 * 自媒体分发平台枚举
 */
export const SelfMediaPlatform = {
  DOUYIN: { value: "DOUYIN", name: "抖音" },
  XIAOHONGSHU: { value: "XIAOHONGSHU", name: "小红书" },
  WECHAT_OFFICIAL: { value: "WECHAT_OFFICIAL", name: "公众号" },
  WECHAT_VIDEO: { value: "WECHAT_VIDEO", name: "视频号" },
  WEIBO: { value: "WEIBO", name: "微博" },
  BILIBILI: { value: "BILIBILI", name: "B站" },
  TOUTIAO: { value: "TOUTIAO", name: "今日头条" },
  ZHIHU: { value: "ZHIHU", name: "知乎" },
  JUEJIN: { value: "JUEJIN", name: "掘金" },
  X: { value: "X", name: "X (Twitter)" },
  YOUTUBE: { value: "YOUTUBE", name: "YouTube" },
  JIKE: { value: "JIKE", name: "即刻" },
  CNBLOGS: { value: "CNBLOGS", name: "博客园" },
  MOMENTS: { value: "MOMENTS", name: "朋友圈" },
} as const;

export type SelfMediaPlatformKey = keyof typeof SelfMediaPlatform;
export type SelfMediaPlatformValue = typeof SelfMediaPlatform[SelfMediaPlatformKey]["value"];

/**
 * 根据value获取枚举项
 */
export function getSelfMediaPlatformByValue(value: string) {
  return Object.values(SelfMediaPlatform).find(item => item.value === value);
}

/**
 * 获取所有平台列表
 */
export function getAllSelfMediaPlatforms() {
  return Object.values(SelfMediaPlatform);
}

/**
 * 自媒体发布状态枚举
 */
export const SelfMediaStatus = {
  PENDING: { value: "PENDING", name: "选题" },
  PUBLISHING: { value: "PUBLISHING", name: "待发布" },
  PUBLISHED: { value: "PUBLISHED", name: "已发布" },
} as const;

export type SelfMediaStatusKey = keyof typeof SelfMediaStatus;
export type SelfMediaStatusValue = typeof SelfMediaStatus[SelfMediaStatusKey]["value"];

/**
 * 根据value获取枚举项
 */
export function getSelfMediaStatusByValue(value: string) {
  return Object.values(SelfMediaStatus).find(item => item.value === value);
}

/**
 * 获取所有状态列表
 */
export function getAllSelfMediaStatuses() {
  return Object.values(SelfMediaStatus);
}

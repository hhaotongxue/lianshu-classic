/**
 * 自媒体资源类型枚举
 */
export const SelfMediaSourceType = {
  DOCUMENT: { value: "DOCUMENT", name: "文档" },
} as const;

export type SelfMediaSourceTypeKey = keyof typeof SelfMediaSourceType;
export type SelfMediaSourceTypeValue = typeof SelfMediaSourceType[SelfMediaSourceTypeKey]["value"];

/**
 * 根据value获取枚举项
 */
export function getSelfMediaSourceTypeByValue(value: string) {
  return Object.values(SelfMediaSourceType).find(item => item.value === value);
}

/**
 * 获取所有资源类型列表
 */
export function getAllSelfMediaSourceTypes() {
  return Object.values(SelfMediaSourceType);
}

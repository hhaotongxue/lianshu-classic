/**
 * 自媒体热度类型枚举
 */
export const SelfMediaHotspotType = {
  EVERGREEN: { value: "EVERGREEN", name: "常青" },
  TRENDING: { value: "TRENDING", name: "热点" },
} as const;

export type SelfMediaHotspotTypeKey = keyof typeof SelfMediaHotspotType;
export type SelfMediaHotspotTypeValue = typeof SelfMediaHotspotType[SelfMediaHotspotTypeKey]["value"];

/**
 * 根据value获取枚举项
 */
export function getSelfMediaHotspotTypeByValue(value: string) {
  return Object.values(SelfMediaHotspotType).find(item => item.value === value);
}

/**
 * 获取所有热度类型列表
 */
export function getAllSelfMediaHotspotTypes() {
  return Object.values(SelfMediaHotspotType);
}

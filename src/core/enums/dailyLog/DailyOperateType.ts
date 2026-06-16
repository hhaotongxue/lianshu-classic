/**
 * 日志操作类型枚举
 */
export const DailyOperateType = {
  ADD: { value: "ADD", name: "新增" },
  UPDATE: { value: "UPDATE", name: "更新" },
  DELETED: { value: "DELETED", name: "删除" },
} as const;

export type DailyOperateTypeKey = keyof typeof DailyOperateType;
export type DailyOperateTypeValue = typeof DailyOperateType[DailyOperateTypeKey]["value"];

/**
 * 根据value获取枚举项
 */
export function getDailyOperateTypeByValue(value: string) {
  return Object.values(DailyOperateType).find(item => item.value === value);
}

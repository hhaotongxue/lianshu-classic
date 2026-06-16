/**
 * 计划状态枚举
 */
export const PlanStatus = {
  ACTIVE: { value: "ACTIVE", name: "正常" },
  PAUSED: { value: "PAUSED", name: "暂停" },
  DELETED: { value: "DELETED", name: "删除" },
  EXPIRED: { value: "EXPIRED", name: "过期" },
} as const;

export type PlanStatusKey = keyof typeof PlanStatus;
export type PlanStatusValue = typeof PlanStatus[PlanStatusKey]["value"];

/**
 * 根据value获取枚举项
 */
export function getPlanStatusByValue(value: string) {
  return Object.values(PlanStatus).find(item => item.value === value);
}

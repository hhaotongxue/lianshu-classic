/**
 * 打卡类型枚举
 */
export const CheckInType = {
  AS_FORCE: { value: "FORCE", name: "强制打卡" },
  AS_WISH: { value: "WISH", name: "随心打卡" },
} as const;

export type CheckInTypeKey = keyof typeof CheckInType;
export type CheckInTypeValue = typeof CheckInType[CheckInTypeKey]["value"];

/**
 * 根据value获取枚举项
 */
export function getCheckInTypeByValue(value: string) {
  return Object.values(CheckInType).find(item => item.value === value);
}

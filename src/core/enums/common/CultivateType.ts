/**
 * 修炼类型枚举
 */
export const CultivateType = {
  PHYSICAL_CULTIVATION: { value: "PHYSICAL", name: "炼体" },
  SKILL_CULTIVATION: { value: "SKILL", name: "炼技" },
  SPIRITUAL_CULTIVATION: { value: "SPIRITUAL", name: "炼神" },
} as const;

export type CultivateTypeKey = keyof typeof CultivateType;
export type CultivateTypeValue = typeof CultivateType[CultivateTypeKey]["value"];

/**
 * 根据value获取枚举项
 */
export function getCultivateTypeByValue(value: string) {
  return Object.values(CultivateType).find(item => item.value === value);
}

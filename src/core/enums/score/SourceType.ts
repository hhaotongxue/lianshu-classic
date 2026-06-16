/**
 * 行为来源类型枚举
 */
export const SourceType = {
  BOOK: { value: "book", name: "读书" },
  CHECK_IN: { value: "check_in", name: "打卡" },
  DOCUMENT: { value: "document", name: "文档" },
  FLASH: { value: "flash", name: "闪念" },
  PLAN: { value: "plan", name: "计划" },
  MANUAL: { value: "manual", name: "手动录入" },
} as const;

export type SourceTypeKey = keyof typeof SourceType;
export type SourceTypeValue = typeof SourceType[SourceTypeKey]["value"];

/**
 * 根据value获取枚举项
 */
export function getSourceTypeByValue(value: string) {
  return Object.values(SourceType).find(item => item.value === value);
}

/**
 * 根据name获取枚举项
 */
export function getSourceTypeByName(name: string) {
  return Object.values(SourceType).find(item => item.name === name);
}

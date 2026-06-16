/**
 * 文档状态枚举
 */
export const DocumentStatus = {
  IN_PROGRESS: { value: "IN_PROGRESS", name: "进行中" },
  COMPLETED: { value: "COMPLETED", name: "完成" },
  DEPRECATED: { value: "DEPRECATED", name: "废弃" },
} as const;

export type DocumentStatusKey = keyof typeof DocumentStatus;
export type DocumentStatusValue = typeof DocumentStatus[DocumentStatusKey]["value"];

/**
 * 根据value获取枚举项
 */
export function getDocumentStatusByValue(value: string) {
  return Object.values(DocumentStatus).find(item => item.value === value);
}

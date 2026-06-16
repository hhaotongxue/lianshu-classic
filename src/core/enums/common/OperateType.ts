/**
 * 操作类型枚举
 */
export const OperateType = {
  ADD: { value: "ADD", name: "新增" },
  UPDATE: { value: "UPDATE", name: "修改" },
  DELETE: { value: "DELETE", name: "删除" },
  SELECT: { value: "SELECT", name: "查询" },
} as const;

export type OperateTypeKey = keyof typeof OperateType;
export type OperateTypeValue = typeof OperateType[OperateTypeKey]["value"];

/**
 * 根据value获取枚举项
 */
export function getOperateTypeByValue(value: string) {
  return Object.values(OperateType).find(item => item.value === value);
}

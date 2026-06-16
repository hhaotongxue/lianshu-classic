/**
 * 模块类型枚举
 * 统一使用大写英文单词作为模块标识（不使用复数形式）
 */
export const ModuleType = {
  GLOBAL: { value: "GLOBAL", name: "全局" },
  KNOWLEDGE_BASE: { value: "KNOWLEDGE_BASE", name: "知识库" },
  DOCUMENT: { value: "DOCUMENT", name: "文档" },
  FLASH: { value: "FLASH", name: "闪念" },
  PLAN: { value: "PLAN", name: "计划" },
  CHECK_IN: { value: "CHECK_IN", name: "打卡" },
  TRAJECTORY: { value: "TRAJECTORY", name: "轨迹" },
  READING: { value: "READING", name: "读书" },
  TAG: { value: "TAG", name: "标签" },
  FAVORITE: { value: "FAVORITE", name: "收藏" },
  WORLD_NEWS: { value: "WORLD_NEWS", name: "推送" },
  SELF_MEDIA: { value: "SELF_MEDIA", name: "自媒体" },
  MATERIAL: { value: "MATERIAL", name: "素材库" },
} as const;

export type ModuleTypeKey = keyof typeof ModuleType;
export type ModuleTypeValue = typeof ModuleType[ModuleTypeKey]["value"];

/**
 * 根据value获取枚举项
 */
export function getModuleTypeByValue(value: string) {
  return Object.values(ModuleType).find(item => item.value === value);
}

/**
 * 标准化模块类型
 * 将任意格式的模块 ID 转换为标准的大写格式
 */
export function normalizeModuleType(moduleType: string): string {
  // 如果已经是大写格式，直接返回
  if (moduleType === moduleType.toUpperCase() && ModuleType[moduleType as ModuleTypeKey]) {
    return moduleType;
  }

  // 如果找不到，转换为大写并用下划线替换连字符
  return moduleType.toUpperCase().replace(/-/g, '_');
}

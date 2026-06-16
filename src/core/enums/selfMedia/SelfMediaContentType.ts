/**
 * 自媒体内容类型枚举
 */
export const SelfMediaContentType = {
  NEWS: {
    value: "NEWS",
    name: "行业快讯",
    description: "大模型更新、重磅论文、科技巨头动态",
  },
  TOOL_REVIEW: {
    value: "TOOL_REVIEW",
    name: "工具测评",
    description: "AI绘图、编程助手、效率神器对比实测",
  },
  CASE_STUDY: {
    value: "CASE_STUDY",
    name: "应用案例",
    description: "AI实际落地场景、具体痛点解决方案",
  },
  AGENT_DEV: {
    value: "AGENT_DEV",
    name: "智能体开发",
    description: "自定义智能体、RAG、规划推理底层实现",
  },
  DEEP_INSIGHT: {
    value: "DEEP_INSIGHT",
    name: "深度洞察",
    description: "AI伦理、就业趋势、个人竞争力、Agent底层逻辑",
  },
  PERSONAL_IP: {
    value: "PERSONAL_IP",
    name: "个人IP/幕后",
    description: "项目进展、转型心路、开发环境与成长记录",
  },
} as const;

export type SelfMediaContentTypeKey = keyof typeof SelfMediaContentType;
export type SelfMediaContentTypeValue = typeof SelfMediaContentType[SelfMediaContentTypeKey]["value"];

/**
 * 根据value获取枚举项
 */
export function getSelfMediaContentTypeByValue(value: string) {
  return Object.values(SelfMediaContentType).find(item => item.value === value);
}

/**
 * 获取所有内容类型列表
 */
export function getAllSelfMediaContentTypes() {
  return Object.values(SelfMediaContentType);
}

/**
 * 工具审批配置
 * 控制哪些工具需要审批，以及如何显示
 */

export interface ToolApprovalConfig {
  /** 是否需要审批 */
  requireApproval: boolean;
  /** 工具显示名称（中文） */
  displayName: string;
  /** 是否在 UI 中显示详细参数 */
  showDetailedArgs: boolean;
  /** 是否在执行后自动折叠 */
  autoCollapseAfterExecution: boolean;
}

/**
 * 工具审批配置映射
 */
export const TOOL_APPROVAL_CONFIG: Record<string, ToolApprovalConfig> = {
  // Bash 命令执行
  execute: {
    requireApproval: true,
    displayName: 'Bash 命令',
    showDetailedArgs: true,
    autoCollapseAfterExecution: false,
  },

  // 文件写入
  write_file: {
    requireApproval: true,
    displayName: '写入文件',
    showDetailedArgs: false, // 不显示完整内容，只显示文件路径
    autoCollapseAfterExecution: true, // 执行后自动折叠
  },

  // 文件编辑
  edit_file: {
    requireApproval: true,
    displayName: '编辑文件',
    showDetailedArgs: false,
    autoCollapseAfterExecution: true,
  },

  // 文件读取（通常不需要审批）
  read_file: {
    requireApproval: false,
    displayName: '读取文件',
    showDetailedArgs: false,
    autoCollapseAfterExecution: true,
  },

  // 文件列表（不需要审批）
  ls: {
    requireApproval: false,
    displayName: '列出文件',
    showDetailedArgs: false,
    autoCollapseAfterExecution: true,
  },

  // 文件搜索（不需要审批）
  glob: {
    requireApproval: false,
    displayName: '搜索文件',
    showDetailedArgs: false,
    autoCollapseAfterExecution: true,
  },

  // 内容搜索（不需要审批）
  grep: {
    requireApproval: false,
    displayName: '搜索内容',
    showDetailedArgs: false,
    autoCollapseAfterExecution: true,
  },
};

/**
 * 获取工具审批配置
 */
export function getToolApprovalConfig(toolName: string): ToolApprovalConfig {
  return TOOL_APPROVAL_CONFIG[toolName] || {
    requireApproval: false,
    displayName: toolName,
    showDetailedArgs: true,
    autoCollapseAfterExecution: false,
  };
}

/**
 * 获取需要审批的工具配置（用于 createDeepAgent）
 */
export function getInterruptOnConfig(): Record<string, boolean> {
  const config: Record<string, boolean> = {};

  for (const [toolName, toolConfig] of Object.entries(TOOL_APPROVAL_CONFIG)) {
    if (toolConfig.requireApproval) {
      config[toolName] = true;
    }
  }

  return config;
}

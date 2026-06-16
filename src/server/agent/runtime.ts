/**
 * Agent Runtime 创建
 * 封装 Agent 创建的复杂性，参考 OpenAnyWork 架构
 */

import { createDeepAgent } from 'deepagents';
import { getModelInstance, type ModelConfig } from '../models/provider';
import { getCheckpointer } from '../checkpointer/service';
import { LocalSandbox } from '../sandbox/local-sandbox';
import { buildSystemPrompt } from './system-prompt';
import { createMessageModifier } from './message-modifier';
import { getInterruptOnConfig } from './tool-approval-config';

export interface AgentRuntimeOptions {
  /** 线程 ID（用于检查点管理） */
  threadId: string;
  /** 工作区路径 */
  workspace: string;
  /** 模型配置 */
  modelConfig: ModelConfig;
  /** 启用的 Skills 路径列表 */
  enabledSkills?: string[];
}

/**
 * 创建 Agent Runtime
 * 这是一个高层抽象，封装了所有 Agent 创建的复杂性
 *
 * 参考 OpenAnyWork 的设计：
 * 1. 创建模型实例
 * 2. 获取 Checkpointer
 * 3. 创建沙箱环境
 * 4. 生成系统提示词
 * 5. 创建消息修剪器
 * 6. 组装并返回 Agent
 */
export async function createAgentRuntime(options: AgentRuntimeOptions) {
  const { threadId, workspace, modelConfig, enabledSkills } = options;

  // 1. 创建模型实例
  const modelInstance = getModelInstance(modelConfig);

  // 2. 获取 Checkpointer（用于上下文记忆）
  const checkpointer = getCheckpointer();

  // 3. 创建沙箱环境
  const backend = new LocalSandbox({
    rootDir: workspace,
    virtualMode: false,  // 允许绝对路径
    timeout: 120_000,    // 2 分钟超时
    maxOutputBytes: 100_000  // ~100KB 输出限制
  });

  // 4. 生成系统提示词
  const systemPrompt = buildSystemPrompt({
    workspace,
    homeDir: require('os').homedir(),
    skillsDir: require('path').join(require('os').homedir(), '.lianshu', 'skills')
  });

  // 5. 组装并返回 Agent
  // 注意：需要同时传递 model（实例）和 modelProvider（字符串）
  // modelProvider 用于 summarizationMiddleware 等内部功能
  const agent = createDeepAgent({
    model: modelInstance,
    modelProvider: modelConfig.provider,
    backend,
    checkpointer,
    systemPrompt,
    skills: enabledSkills && enabledSkills.length > 0 ? enabledSkills : undefined,
    // 从配置文件获取需要审批的工具
    interruptOn: getInterruptOnConfig()
  } as any);

  return agent;
}

/**
 * Agent 流式处理
 * 处理 SSE (Server-Sent Events) 流式响应
 */

import { existsSync, readdirSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';
import { Command } from '@langchain/langgraph';
import { createAgentRuntime } from './runtime';
import { extractTextFromChunk } from '../utils/stream-parser';
import type { ModelConfig } from '../models/provider';

const homeDir = homedir();
const userSkillsBaseDir = join(homeDir, '.lianshu', 'skills');

// 活跃请求的 AbortController 管理
const activeRuns = new Map<string, AbortController>();

/**
 * 终止指定 threadId 的流式请求
 */
export function stopAgentRun(threadId: string): boolean {
  console.log(`[stream] stopAgentRun called threadId=${threadId}, activeRuns keys:`, [...activeRuns.keys()]);
  const controller = activeRuns.get(threadId);
  if (controller) {
    console.log(`[stream] 正在 abort threadId=${threadId}`);
    controller.abort();
    activeRuns.delete(threadId);
    console.log(`[stream] 已终止 threadId=${threadId}`);
    return true;
  }
  console.log(`[stream] 未找到活跃的 run threadId=${threadId}`);
  return false;
}

export interface StreamAgentOptions {
  message: string;
  threadId: string;
  modelConfig: ModelConfig;
  workspace: string;
}

/**
 * 加载启用的 Skills
 */
function loadEnabledSkills(): string[] {
  const enabledSkills: string[] = [];

  if (!existsSync(userSkillsBaseDir)) {
    return enabledSkills;
  }

  try {
    const folders = readdirSync(userSkillsBaseDir, { withFileTypes: true });

    for (const folder of folders) {
      if (!folder.isDirectory()) {
        continue;
      }
      const skillMdPath = join(userSkillsBaseDir, folder.name, 'SKILL.md');
      if (existsSync(skillMdPath)) {
        enabledSkills.push(skillMdPath);
      }
    }
  } catch (error) {
    console.error('[skills] 加载失败:', error);
  }

  return enabledSkills;
}

/**
 * 恢复被中断的 Agent 执行（审批后继续）
 */
export async function resumeAgentRun(options: StreamAgentOptions): Promise<ReadableStream> {
  const { threadId, modelConfig, workspace } = options;

  const abortController = new AbortController();
  const { signal } = abortController;
  activeRuns.set(threadId, abortController);

  const encoder = new TextEncoder();
  const startTime = Date.now();
  console.log(`[stream] 恢复执行 threadId=${threadId}`);

  return new ReadableStream({
    async start(controller) {
      let closed = false;

      const C = {
        reset: '\x1b[0m',
        green: '\x1b[32m',
        blue: '\x1b[34m',
        cyan: '\x1b[36m',
        yellow: '\x1b[33m',
        red: '\x1b[31m',
        magenta: '\x1b[35m',
        gray: '\x1b[90m',
      };

      const sendEvent = (event: string, data: any) => {
        if (closed) return;
        const color = C.green;
        console.log(`${color}[SSE] ${event}${C.reset}`);
        try {
          const sseData = `data: ${JSON.stringify({ event, ...data })}\n\n`;
          controller.enqueue(encoder.encode(sseData));
        } catch (e) {
          console.warn(`[stream] sendEvent failed: ${event}`);
          closed = true;
        }
      };

      const heartbeat = setInterval(() => {
        if (closed) { clearInterval(heartbeat); return; }
        try {
          controller.enqueue(encoder.encode(': ping\n\n'));
        } catch {
          closed = true;
          clearInterval(heartbeat);
        }
      }, 15_000);

      try {
        const enabledSkills = loadEnabledSkills();
        const agent = await createAgentRuntime({
          threadId,
          workspace,
          modelConfig,
          enabledSkills
        });

        const config = { configurable: { thread_id: threadId } };

        // 使用 Command 恢复执行，传递审批决策
        // HITL middleware 期望 { decisions: [{ type: 'approve' | 'reject' }] }
        const resumeValue = { decisions: [{ type: 'approve' }] };
        const agentStream = await agent.stream(new Command({ resume: resumeValue }), {
          configurable: { thread_id: threadId },
          signal,
          streamMode: ['messages', 'values'],
        });

        let fullResponse = '';
        let toolCallCount = 0;
        const sentToolCallIds = new Set<string>();
        const sentToolResultIds = new Set<string>();

        for await (const chunk of agentStream) {
          if (signal.aborted) {
            console.log(`[stream] signal.aborted=true, breaking loop threadId=${threadId}`);
            break;
          }

          const [mode, data] = chunk as [string, unknown];

          if (mode === 'messages') {
            const [chunkObj] = Array.isArray(data) ? data : [data];
            const content = extractTextFromChunk(data);
            if (content) {
              fullResponse = content;
              sendEvent('response_chunk', { content });
            }

            if (chunkObj?.tool_calls?.length) {
              for (const tc of chunkObj.tool_calls) {
                const tcId = tc.id;
                if (tcId && !sentToolCallIds.has(tcId)) {
                  sentToolCallIds.add(tcId);
                  toolCallCount++;
                  sendEvent('tool_call', {
                    toolId: tcId,
                    name: tc.name,
                    args: tc.args || {},
                    isLoading: true
                  });
                }
              }
            }
          } else if (mode === 'values') {
            const state = data as {
              messages?: unknown[];
              todos?: unknown[];
              __interrupt__?: Array<{
                value?: {
                  actionRequests?: Array<{
                    name: string;
                    id: string;
                    args: Record<string, unknown>
                  }>;
                  reviewConfigs?: Array<{
                    actionName: string;
                    allowedDecisions: string[]
                  }>;
                }
              }>;
            };

            // 检测中断（可能有多个需要审批的工具）
            if (state.__interrupt__?.length) {
              const interruptValue = state.__interrupt__[0]?.value;
              const actionRequests = interruptValue?.actionRequests;
              const reviewConfigs = interruptValue?.reviewConfigs;

              if (actionRequests?.length) {
                const firstAction = actionRequests[0];
                const reviewConfig = reviewConfigs?.find(
                  rc => rc.actionName === firstAction.name
                );

                console.log(`[stream] 检测到中断请求: ${firstAction.name}`);
                sendEvent('interrupt', {
                  id: firstAction.id,
                  tool_call: {
                    id: firstAction.id,
                    name: firstAction.name,
                    args: firstAction.args
                  },
                  allowed_decisions: reviewConfig?.allowedDecisions || ['approve', 'reject']
                });
              }
            }

            if (Array.isArray(state.todos)) {
              sendEvent('todos', { todos: state.todos });
            }

            if (Array.isArray(state.messages)) {
              for (const msg of state.messages as any[]) {
                if (!msg) continue;

                if (msg.tool_calls && msg.tool_calls.length > 0) {
                  for (const tc of msg.tool_calls) {
                    if (!sentToolCallIds.has(tc.id)) {
                      sentToolCallIds.add(tc.id);
                      toolCallCount++;
                      sendEvent('tool_call', {
                        toolId: tc.id,
                        name: tc.name,
                        args: tc.args,
                        isLoading: true
                      });
                    }
                  }
                }

                if (msg.type === 'tool' && msg.content) {
                  const resultId = msg.tool_call_id || msg.id;
                  if (!sentToolResultIds.has(resultId)) {
                    sentToolResultIds.add(resultId);
                    sendEvent('tool_result', {
                      toolId: msg.tool_call_id,
                      name: msg.name,
                      result: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content),
                      isLoading: false,
                      isError: false
                    });
                  }
                }
              }
            }
          }
        }

        const elapsed = Date.now() - startTime;
        console.log(`[stream] 恢复完成 tools=${toolCallCount} ${elapsed}ms`);
        sendEvent('end', { response: fullResponse });

      } catch (error: any) {
        if (signal.aborted) {
          console.log(`[stream] 恢复终止 threadId=${threadId}`);
          sendEvent('end', { response: '', aborted: true });
        } else {
          console.error(`[stream] 恢复错误:`, error);
          sendEvent('error', { message: error.message || 'Resume error' });
        }
      } finally {
        clearInterval(heartbeat);
        activeRuns.delete(threadId);
        if (!closed) {
          closed = true;
          controller.close();
        }
      }
    }
  });
}

export async function streamAgentRun(options: StreamAgentOptions): Promise<ReadableStream> {
  const { message, threadId, modelConfig, workspace } = options;

  const abortController = new AbortController();
  const { signal } = abortController;
  activeRuns.set(threadId, abortController);

  const encoder = new TextEncoder();
  const startTime = Date.now();
  console.log(`[stream] 开始 threadId=${threadId} model=${modelConfig.provider}/${modelConfig.model}`);

  return new ReadableStream({
    async start(controller) {
      let closed = false;

      // ANSI 颜色码
      const C = {
        reset: '\x1b[0m',
        green: '\x1b[32m',
        blue: '\x1b[34m',
        cyan: '\x1b[36m',
        yellow: '\x1b[33m',
        red: '\x1b[31m',
        magenta: '\x1b[35m',
        gray: '\x1b[90m',
      };
      const EVENT_COLORS: Record<string, string> = {
        start: C.green,
        response_chunk: C.gray,
        tool_call: C.cyan,
        tool_call_update: C.cyan,
        tool_result: C.blue,
        todos: C.magenta,
        end: C.green,
        error: C.red,
      };

      const sendEvent = (event: string, data: any) => {
        if (closed) return;
        // 彩色日志
        const color = EVENT_COLORS[event] || C.yellow;
        if (event === 'response_chunk') {
          // 文本流只打简短的
          const len = (data.content || '').length;
          if (len > 0) process.stdout.write(`${color}.${C.reset}`);
        } else if (event === 'tool_call') {
          console.log(`${color}[SSE] ▶ tool_call: ${data.name}${C.reset} ${C.gray}id=${data.toolId}${C.reset}`);
        } else if (event === 'tool_call_update') {
          console.log(`${color}[SSE] ▶ tool_call_update: ${data.name}${C.reset} ${C.gray}id=${data.toolId} args=${JSON.stringify(data.args).substring(0, 80)}${C.reset}`);
        } else if (event === 'tool_result') {
          const preview = typeof data.result === 'string' ? data.result.substring(0, 80) : '';
          console.log(`${color}[SSE] ◀ tool_result: ${data.name}${C.reset} ${C.gray}${preview}${preview.length >= 80 ? '...' : ''}${C.reset}`);
        } else if (event === 'todos') {
          const todos = data.todos || [];
          const done = todos.filter((t: any) => t.status === 'completed').length;
          console.log(`${color}[SSE] 📋 todos: ${done}/${todos.length} completed${C.reset}`);
        } else if (event === 'end') {
          console.log(`\n${color}[SSE] ✓ end${C.reset} ${C.gray}aborted=${!!data.aborted}${C.reset}`);
        } else if (event === 'error') {
          console.log(`${color}[SSE] ✗ error: ${data.message}${C.reset}`);
        } else {
          console.log(`${color}[SSE] ${event}${C.reset}`);
        }
        try {
          const sseData = `data: ${JSON.stringify({ event, ...data })}\n\n`;
          controller.enqueue(encoder.encode(sseData));
        } catch (e) {
          console.warn(`[stream] sendEvent failed (controller closed): ${event}`);
          closed = true;
        }
      };

      // 心跳：每 15 秒发一个 SSE 注释，防止连接被判定为空闲
      const heartbeat = setInterval(() => {
        if (closed) { clearInterval(heartbeat); return; }
        try {
          controller.enqueue(encoder.encode(': ping\n\n'));
        } catch {
          closed = true;
          clearInterval(heartbeat);
        }
      }, 15_000);

      try {
        // 发送开始事件
        sendEvent('start', {
          threadId,
          model: modelConfig.model,
          provider: modelConfig.provider
        });

        // 加载启用的 skills
        const enabledSkills = loadEnabledSkills();

        // 创建 Agent Runtime
        const agent = await createAgentRuntime({
          threadId,
          workspace,
          modelConfig,
          enabledSkills
        });

        // 准备消息（只发新消息，历史由 checkpointer 管理）
        const messagesToSend = [{ role: 'user', content: message }];

        // 打印发送给大模型的完整上下文
        const config = { configurable: { thread_id: threadId } };
        let checkpointMsgCount = 0;
        try {
          const state = await agent.getState(config) as any;
          const existingMessages = state?.values?.messages || [];
          checkpointMsgCount = existingMessages.length;
          console.log(`\n========== LLM 完整上下文 (threadId=${threadId}) ==========`);
          console.log(`[checkpoint 历史消息数]: ${existingMessages.length}`);
          for (const msg of existingMessages) {
            const role = msg._getType?.() || msg.constructor?.name || msg.type || 'unknown';
            const content = typeof msg.content === 'string'
              ? msg.content.substring(0, 200)
              : JSON.stringify(msg.content).substring(0, 200);
            const toolCalls = msg.tool_calls?.length ? ` [tool_calls: ${msg.tool_calls.map((t: any) => t.name).join(',')}]` : '';
            console.log(`  [${role}]${toolCalls} ${content}${content.length >= 200 ? '...' : ''}`);
          }
          console.log(`[新输入消息]: ${JSON.stringify(messagesToSend)}`);
          console.log(`==========================================================\n`);
        } catch (e) {
          console.log(`[stream] 获取 state 失败（可能是新会话）:`, (e as Error).message);
        }

        // 使用流式调用
        const agentStream = await agent.stream(
          { messages: messagesToSend },
          {
            configurable: { thread_id: threadId },
            streamMode: ['messages', 'values'],
            signal,
          }
        );

        let fullResponse = '';
        let toolCallCount = 0;
        const sentToolCallIds = new Set<string>();
        const sentToolResultIds = new Set<string>();
        let lastProcessedMsgCount = checkpointMsgCount; // 跳过 checkpoint 中的历史消息

        // 处理流式数据
        for await (const chunk of agentStream) {
          if (signal.aborted) {
            console.log(`[stream] signal.aborted=true, breaking loop threadId=${threadId}`);
            break;
          }

          const [mode, data] = chunk as [string, unknown];

          if (mode === 'messages') {
            // messages 模式：实时流式数据
            const [chunkObj] = Array.isArray(data) ? data : [data];

            // 提取文本内容
            const content = extractTextFromChunk(data);
            if (content) {
              fullResponse = content;
              sendEvent('response_chunk', { content });
            }

            // 实时检测 tool_calls（比 values 快照更早到达）
            if (chunkObj?.tool_calls?.length) {
              for (const tc of chunkObj.tool_calls) {
                const tcId = tc.id;
                if (tcId && !sentToolCallIds.has(tcId)) {
                  sentToolCallIds.add(tcId);
                  toolCallCount++;
                  sendEvent('tool_call', {
                    toolId: tcId,
                    name: tc.name,
                    args: tc.args || {},
                    isLoading: true
                  });
                }
              }
            }
          } else if (mode === 'values') {
            const state = data as {
              messages?: unknown[];
              todos?: unknown[];
              __interrupt__?: Array<{
                value?: {
                  actionRequests?: Array<{
                    name: string;
                    id: string;
                    args: Record<string, unknown>
                  }>;
                  reviewConfigs?: Array<{
                    actionName: string;
                    allowedDecisions: string[]
                  }>;
                }
              }>;
            };

            // 检测中断（工具执行审批）
            if (state.__interrupt__?.length) {
              const interruptValue = state.__interrupt__[0]?.value;
              const actionRequests = interruptValue?.actionRequests;
              const reviewConfigs = interruptValue?.reviewConfigs;

              if (actionRequests?.length) {
                const firstAction = actionRequests[0];
                const reviewConfig = reviewConfigs?.find(
                  rc => rc.actionName === firstAction.name
                );

                console.log(`[stream] 检测到中断请求: ${firstAction.name}`);
                sendEvent('interrupt', {
                  id: firstAction.id,
                  tool_call: {
                    id: firstAction.id,
                    name: firstAction.name,
                    args: firstAction.args
                  },
                  allowed_decisions: reviewConfig?.allowedDecisions || ['approve', 'reject']
                });
              }
            }

            // 发送 todos 更新
            if (Array.isArray(state.todos)) {
              sendEvent('todos', { todos: state.todos });
            }

            if (Array.isArray(state.messages)) {
              // 遍历所有新增的消息（而不是只看最后一条）
              const startIdx = lastProcessedMsgCount;
              lastProcessedMsgCount = state.messages.length;

              for (let i = startIdx; i < state.messages.length; i++) {
                const msg = state.messages[i] as any;
                if (!msg) continue;

                // tool_call：AIMessage 的 tool_calls
                if (msg.tool_calls && msg.tool_calls.length > 0) {
                  for (const tc of msg.tool_calls) {
                    if (sentToolCallIds.has(tc.id)) {
                      // 已从 messages 模式发送过，补发完整 args
                      sendEvent('tool_call_update', {
                        toolId: tc.id,
                        name: tc.name,
                        args: tc.args
                      });
                      continue;
                    }
                    sentToolCallIds.add(tc.id);
                    toolCallCount++;
                    sendEvent('tool_call', {
                      toolId: tc.id,
                      name: tc.name,
                      args: tc.args,
                      isLoading: true
                    });
                  }
                }

                // tool_result：ToolMessage
                if (msg.type === 'tool' && msg.content) {
                  const resultId = msg.tool_call_id || msg.id;
                  if (!sentToolResultIds.has(resultId)) {
                    sentToolResultIds.add(resultId);
                    sendEvent('tool_result', {
                      toolId: msg.tool_call_id,
                      name: msg.name,
                      result: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content),
                      isLoading: false,
                      isError: false
                    });
                  }
                }
              }
            }
          }
        }

        const elapsed = Date.now() - startTime;
        console.log(`[stream] 完成 tools=${toolCallCount} ${elapsed}ms`);

        // 发送完成事件
        sendEvent('end', { response: fullResponse });

      } catch (error: any) {
        if (signal.aborted) {
          console.log(`[stream] 终止完成 threadId=${threadId}`);
          sendEvent('end', { response: '', aborted: true });
        } else {
          console.error(`[stream] 错误 ${Date.now() - startTime}ms:`, error);
          sendEvent('error', { message: error.message || 'Stream error' });
        }
      } finally {
        clearInterval(heartbeat);
        activeRuns.delete(threadId);
        if (!closed) {
          closed = true;
          controller.close();
        }
      }
    }
  });
}

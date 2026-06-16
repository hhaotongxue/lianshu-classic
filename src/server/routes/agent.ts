/**
 * Agent 对话路由
 */

import { jsonResponse } from '../utils/response';
import { streamAgentRun, stopAgentRun, resumeAgentRun } from '../agent/stream';
import type { ModelConfig } from '../models/provider';

/**
 * POST /api/agent/stream - 流式对话接口（SSE）
 */
export async function handleAgentStream(request: Request): Promise<Response> {
  try {
    const { message, threadId, modelConfig, workspace } = await request.json() as {
      message: string;
      threadId?: string;
      workspace?: string | null;
      modelConfig?: ModelConfig;
    };

    console.log(`[agent/stream] ← threadId=${threadId} model=${modelConfig?.provider}/${modelConfig?.model}`);

    if (!message) {
      return jsonResponse({ success: false, error: 'Message is required' }, 400);
    }

    // 使用前端传来的配置
    if (!modelConfig || !modelConfig.apiKey) {
      return jsonResponse({ success: false, error: '未配置 API Key，请在设置中配置模型' }, 400);
    }

    // 创建流式响应
    const stream = await streamAgentRun({
      message,
      threadId: threadId || 'default',
      modelConfig,
      workspace: workspace || require('os').homedir(),
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      }
    });

  } catch (error: any) {
    console.error('[api/agent/stream] Error:', error);
    return jsonResponse({
      success: false,
      error: error.message
    }, 500);
  }
}

/**
 * POST /api/agent/stop - 终止对话流
 */
export async function handleAgentStop(request: Request): Promise<Response> {
  try {
    const { threadId } = await request.json() as { threadId: string };

    if (!threadId) {
      return jsonResponse({ success: false, error: 'threadId is required' }, 400);
    }

    const stopped = stopAgentRun(threadId);
    return jsonResponse({ success: true, stopped });
  } catch (error: any) {
    console.error('[api/agent/stop] Error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

/**
 * POST /api/agent/approve - 审批工具执行并继续
 */
export async function handleAgentApprove(request: Request): Promise<Response> {
  try {
    const { threadId, decision, modelConfig, workspace } = await request.json() as {
      threadId: string;
      decision: 'approve' | 'reject';
      modelConfig?: ModelConfig;
      workspace?: string | null;
    };

    console.log(`[agent/approve] ← threadId=${threadId} decision=${decision}`);

    if (!threadId) {
      return jsonResponse({ success: false, error: 'threadId is required' }, 400);
    }

    if (!modelConfig || !modelConfig.apiKey) {
      return jsonResponse({ success: false, error: '未配置 API Key' }, 400);
    }

    if (decision === 'reject') {
      // 拒绝：直接终止
      stopAgentRun(threadId);
      return jsonResponse({ success: true, rejected: true });
    }

    // 批准：恢复执行
    const stream = await resumeAgentRun({
      message: '', // 不需要新消息
      threadId,
      modelConfig,
      workspace: workspace || require('os').homedir(),
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      }
    });

  } catch (error: any) {
    console.error('[api/agent/approve] Error:', error);
    return jsonResponse({
      success: false,
      error: error.message
    }, 500);
  }
}

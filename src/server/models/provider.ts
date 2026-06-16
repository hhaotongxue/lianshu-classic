/**
 * 模型 Provider 管理
 * 根据 provider 类型创建模型实例
 */

import { ChatOpenAI } from '@langchain/openai';
import { ChatAnthropic } from '@langchain/anthropic';

export interface ModelConfig {
  provider: string;
  model: string;
  apiKey: string;
  baseURL?: string;
}

/**
 * 根据 provider 类型创建模型实例（参考 OpenAnyWork）
 * 支持：anthropic, openai, deepseek, ollama, openai-compatible
 */
export function getModelInstance(config: ModelConfig): ChatOpenAI | ChatAnthropic {
  const { provider, model, apiKey, baseURL } = config;

  // Anthropic 官方模型
  if (provider === 'anthropic') {
    return new ChatAnthropic({
      model,
      apiKey,
      ...(baseURL && { configuration: { baseURL } })
    });
  }

  // OpenAI 及其兼容的 API（包括 DeepSeek、Qwen 等）
  if (provider === 'openai' || provider === 'deepseek' || provider === 'openai-compatible') {
    return new ChatOpenAI({
      model,
      apiKey,
      ...(baseURL && { configuration: { baseURL } })
    });
  }

  // Ollama 本地模型
  if (provider === 'ollama') {
    const ollamaBaseURL = baseURL?.endsWith('/v1') ? baseURL : `${baseURL || 'http://localhost:11434'}/v1`;
    return new ChatOpenAI({
      model,
      apiKey: 'ollama', // Ollama 不需要真实 API key
      configuration: { baseURL: ollamaBaseURL }
    });
  }

  // 默认使用 OpenAI 兼容模式
  console.warn(`[getModelInstance] Unknown provider: ${provider}, using OpenAI-compatible mode`);
  return new ChatOpenAI({
    model,
    apiKey,
    ...(baseURL && { configuration: { baseURL } })
  });
}

/**
 * AI 服务 - 使用 Vercel AI SDK
 * 支持多个 AI 提供商
 */

import { createOpenAI } from '@ai-sdk/openai'
import { generateText, streamText, embed, type CoreMessage } from 'ai'
import { getModelByCapability, type AIModelConfig, type AIModelLists, loadAIConfigAsync, type AIProvider } from '../config/ai-model-config'

// ==========================================
// Core Interfaces for AI Capabilities
// ==========================================

/**
 * 获取指定能力的全局模型配置
 * 如果未配置，尝试降级或使用默认
 */
async function getGlobalModelConfig(capability: keyof AIModelLists): Promise<{ config: AIModelConfig, modelName: string }> {
  const store = await loadAIConfigAsync()

  // 1. 查找全局映射 (直接是 string)
  const targetModelName = store.globalConfig?.[capability]

  // 2. 如果没配置，抛出错误
  if (!targetModelName) {
    throw new Error(`未配置 ${capability} 的默认模型，请在设置中配置`)
  }

  // 3. 找到是由哪个 Provider 提供的
  // 遍历所有 provider 查找该 modelName
  let targetProviderConfig: AIModelConfig | null = null

  for (const providerKey in store.configs) {
    const config = store.configs[providerKey as AIProvider]
    const models = config.models[capability]
    // 检查该能力下的模型列表
    if (models && models.some(m => m.name === targetModelName)) {
      targetProviderConfig = config
      break
    }
  }

  if (!targetProviderConfig) {
    throw new Error(`找不到模型 ${targetModelName} 的配置信息，请检查是否已启用`)
  }

  return { config: targetProviderConfig, modelName: targetModelName }
}

/**
 * 核心：AI 文本对话接口
 * @param messages 对话历史
 */
export async function requestAIChat(messages: CoreMessage[]) {
  const { config, modelName } = await getGlobalModelConfig('chat')
  const client = createAIClient(config)

  return streamText({
    model: client(modelName),
    messages,
  })
}

/**
 * 核心：AI 图片生成接口
 * @param prompt 图片描述提示词
 */
export async function requestAIImageGenerate(prompt: string) {
  const { config, modelName } = await getGlobalModelConfig('image')

  // TODO: 使用各厂商的图片生成 API
  // Vercel AI SDK 提供了 experimental_generateImage，但需要适配器支持
  // 暂时抛出未实现，待对接具体厂商 (如 OpenAI DALL-E, Midjourney Proxy 等)
  console.log(`[Mock] Generating image with ${modelName} for: ${prompt} using config`, config.provider)
  throw new Error("图片生成接口暂未对接具体实现")
}

/**
 * 核心：AI 视频生成接口
 * @param prompt 视频描述提示词
 */
export async function requestAIVideoGenerate(prompt: string) {
  const { config, modelName } = await getGlobalModelConfig('video')

  // TODO: 使用各厂商的视频生成 API (如 Sora, Runway, etc)
  console.log(`[Mock] Generating video with ${modelName} for: ${prompt}`)
  throw new Error("视频生成接口暂未对接具体实现")
}

/**
 * 核心：AI 向量接口
 * @param value 需要嵌入的文本
 */
export async function requestAIEmbedding(value: string) {
  const { config, modelName } = await getGlobalModelConfig('embedding')
  const client = createAIClient(config)

  const { embedding } = await embed({
    model: client(modelName) as any, // 强转一下，因为 embed 签名可能略有不同
    value,
  })

  return embedding
}


/**
 * 创建 AI 客户端
 * 注意：AI SDK v6 默认使用 OpenAI 的 Responses API，但第三方服务商（DeepSeek, Qwen 等）
 * 只支持 Chat Completions API，所以需要显式使用 .chat() 方法
 */
function createAIClient(config: AIModelConfig) {
  const openai = createOpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseURL
  })

  // 返回一个函数，使用 .chat() 强制使用 Chat Completions API
  return (modelName: string) => openai.chat(modelName)
}

/**
 * 获取模型名称
 * @param config 模型配置
 * @param type 模型类型：chat, image, embedding
 */
function getModelName(config: AIModelConfig, type: keyof AIModelLists = 'chat'): string {
  const modelList = config.models[type]
  if (Array.isArray(modelList)) {
    const enabledModel = modelList.find(m => m.enabled)
    if (enabledModel) {
      return enabledModel.name
    }
    // 如果没有启用的，但列表不为空，返回第一个
    if (modelList.length > 0) {
      return modelList[0].name
    }
  }
  return 'gpt-3.5-turbo'
}

/**
 * 生成文本（非流式）
 */
export async function generateAIText(
  prompt: string,
  options?: {
    systemPrompt?: string
    temperature?: number
    maxTokens?: number
  }
): Promise<string> {
  const modelConfig = await getModelByCapability('chat')
  if (!modelConfig) {
    throw new Error('未配置可用的 AI 模型，请先在设置中配置')
  }

  const client = createAIClient(modelConfig)
  const modelName = getModelName(modelConfig, 'chat')

  const { text } = await generateText({
    model: client(modelName),
    prompt,
    system: options?.systemPrompt,
    temperature: options?.temperature ?? 0.7
  })

  return text
}

/**
 * 生成文本（流式）
 */
export async function* streamAIText(
  prompt: string,
  options?: {
    systemPrompt?: string
    temperature?: number
    maxTokens?: number
  }
): AsyncGenerator<string, void, unknown> {
  const modelConfig = await getModelByCapability('chat')
  if (!modelConfig) {
    throw new Error('未配置可用的 AI 模型，请先在设置中配置')
  }

  const client = createAIClient(modelConfig)
  const modelName = getModelName(modelConfig, 'chat')

  const { textStream } = await streamText({
    model: client(modelName),
    prompt,
    system: options?.systemPrompt,
    temperature: options?.temperature ?? 0.7
  })

  for await (const chunk of textStream) {
    yield chunk
  }
}

/**
 * 测试 AI 连接
 */
/**
 * AI 连接测试结果接口
 */
export interface AIConnectionTestResult {
  success: boolean
  message: string
  details?: any
  suggestion?: string
}

/**
 * 测试 AI 连接
 */
export async function testAIConnection(config: AIModelConfig, modelId?: string): Promise<AIConnectionTestResult> {
  // 1. 基础校验
  if (!config.apiKey?.trim()) {
    return {
      success: false,
      message: 'API Key 为空',
      suggestion: '请在配置中填写有效的 API Key'
    }
  }

  try {
    const client = createAIClient(config)
    // 如果指定了 modelId 则使用，否则尝试自动获取
    const modelName = modelId || getModelName(config, 'chat')

    // 2. 发起测试请求
    // 使用 generateText 进行简单的问答测试
    const { text } = await generateText({
      model: client(modelName),
      prompt: 'Hello, are you working?'
    })

    // 3. 成功返回
    return {
      success: true,
      message: `连接成功！`,
      details: {
        model: modelName,
        response: text,
        // 如果 SDK 支持返回 raw response，可以在这里添加
      }
    }
  } catch (error: any) {
    // 4. 错误诊断与处理
    const errorDetails = {
      name: error.name,
      message: error.message,
      stack: error.stack,
      data: error.data || error.response?.data, // 尝试获取原始响应数据
      status: error.status || error.response?.status,
    }

    let suggestion = ''
    let message = `连接失败: ${error.message}`

    // 常见错误状态码处理
    const status = errorDetails.status

    if (status === 401) {
      message = '认证失败 (401)'
      suggestion = '请检查您的 API Key 是否正确，或是否已过期。'
    } else if (status === 404) {
      message = '资源未找到 (404)'
      suggestion = '请检查 Base URL 是否正确，或者该模型名称是否存在。'
    } else if (status === 429) {
      message = '请求过多/额度不足 (429)'
      suggestion = '请检查您的 API 账户余额或请求频率限制。'
    } else if (error.message.includes('Network Error') || error.message.includes('fetch failed')) {
      message = '网络连接错误'
      suggestion = '请检查您的网络连接。如果是国内访问国外服务（如 OpenAI/Gemini），请确保已配置正确的系统代理或使用了可访问的中转地址。'
    } else if (error.message.includes('Load failed')) {
      message = '请求加载失败 (CORS/Network)'
      suggestion = '可能是跨域问题(CORS)或网络拦截。请检查是否需要代理，或者 Base URL 是否允许跨域请求。'
    }

    return {
      success: false,
      message,
      details: errorDetails,
      suggestion
    }
  }
}

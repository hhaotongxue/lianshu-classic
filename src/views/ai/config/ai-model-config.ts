/**
 * AI 模型配置管理
 * 支持多个AI模型提供商：DeepSeek, Qwen, GLM, OpenAI, Gemini
 * 数据存储在 SQLite 数据库中，使用 config_json 存储灵活配置
 */

import { aiModelConfigRepo } from '@/core/data/db/ai-model-config-repository'

export type AIProvider = 'deepseek' | 'qwen' | 'glm' | 'openai' | 'gemini'

/**
 * 模型能力定义
 */
export interface AIModelCapabilities {
  chat: boolean        // 文本对话
  image: boolean       // 图片生成 (原 vision)
  embedding: boolean   // 文本向量化
  video: boolean       // 视频生成
}

/**
 * 单个模型配置项
 */
export interface ModelConfigItem {
  name: string       // 模型名称 (原 id)
  enabled: boolean
  isCustom: boolean
  verified?: boolean   // 是否通过测试
}

/**
 * 不同用途的模型列表配置
 */
export interface AIModelLists {
  chat: ModelConfigItem[]        // 对话模型列表
  image: ModelConfigItem[]       // 图片/视觉模型列表 (原 vision)
  embedding: ModelConfigItem[]   // 向量模型列表
  video: ModelConfigItem[]       // 视频模型列表
}

/**
 * 全局默认模型配置（Capability -> Model ID）
 * 简化版：每个能力只对应一个默认模型
 */
export interface AIModelGlobalConfig {
  chat: string
  image: string
  video: string
  embedding: string
  router: string  // 路由模型，用于快速决策
}

/**
 * AI 模型配置（存储在 config_json 中的内容）
 */
export interface AIModelConfig {
  provider: AIProvider
  enabled: boolean
  // 以下字段存储在 config_json 中
  apiKey: string
  baseURL?: string
  models: AIModelLists                // 各用途对应的模型列表
  capabilities: AIModelCapabilities   // 该提供商支持的能力（开关）
}

export interface AIConfigStore {
  configs: Record<AIProvider, AIModelConfig>
  defaultProvider: AIProvider
  globalConfig: AIModelGlobalConfig // 全局默认配置
}

/**
 * 预设模型选项
 */
export interface PresetModel {
  value: string
  label: string
  type: 'chat' | 'image' | 'embedding' | 'video'
}

/**
 * 各提供商的预设模型列表
 */
export const PRESET_MODELS: Record<AIProvider, PresetModel[]> = {
  deepseek: [],
  qwen: [],
  glm: [],
  openai: [],
  gemini: [],
}

/**
 * 获取指定提供商和类型的预设模型
 */
export function getPresetModels(provider: AIProvider, type?: 'chat' | 'image' | 'embedding' | 'video'): PresetModel[] {
  const models = PRESET_MODELS[provider] || []
  if (type) {
    return models.filter(m => m.type === type)
  }
  return models
}

// 辅助函数：将预设模型转换为配置项
function createDefaultModelList(provider: AIProvider, type: 'chat' | 'image' | 'embedding' | 'video', defaultEnabledValues: string[] = []): ModelConfigItem[] {
  const presets = getPresetModels(provider, type)
  return presets.map(p => ({
    name: p.value,     // now strictly using name
    enabled: defaultEnabledValues.includes(p.value),
    isCustom: false
  }))
}

// 默认配置
export const DEFAULT_CONFIG: AIConfigStore = {
  configs: {
    deepseek: {
      provider: 'deepseek',
      enabled: false,
      apiKey: '',
      baseURL: 'https://api.deepseek.com/v1',
      models: {
        chat: createDefaultModelList('deepseek', 'chat', ['deepseek-chat']),
        image: [],
        embedding: [],
        video: []
      },
      capabilities: {
        chat: true,
        image: false,
        embedding: false,
        video: false
      }
    },
    qwen: {
      provider: 'qwen',
      enabled: false,
      apiKey: '',
      baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      models: {
        chat: createDefaultModelList('qwen', 'chat', ['qwen-turbo']),
        image: createDefaultModelList('qwen', 'image', ['qwen-vl-plus']),
        embedding: createDefaultModelList('qwen', 'embedding'),
        video: []
      },
      capabilities: {
        chat: true,
        image: true,
        embedding: true,
        video: false
      }
    },
    glm: {
      provider: 'glm',
      enabled: false,
      apiKey: '',
      baseURL: 'https://open.bigmodel.cn/api/paas/v4',
      models: {
        chat: createDefaultModelList('glm', 'chat', ['glm-4']),
        image: createDefaultModelList('glm', 'image', ['glm-4v']),
        embedding: [],
        video: createDefaultModelList('glm', 'video')
      },
      capabilities: {
        chat: true,
        image: true,
        embedding: true,
        video: true
      }
    },
    openai: {
      provider: 'openai',
      enabled: false,
      apiKey: '',
      baseURL: 'https://api.openai.com/v1',
      models: {
        chat: createDefaultModelList('openai', 'chat', ['gpt-3.5-turbo']),
        image: createDefaultModelList('openai', 'image'),
        embedding: createDefaultModelList('openai', 'embedding'),
        video: []
      },
      capabilities: {
        chat: true,
        image: true,
        embedding: true,
        video: false
      }
    },
    gemini: {
      provider: 'gemini',
      enabled: false,
      apiKey: '',
      baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
      models: {
        chat: createDefaultModelList('gemini', 'chat', ['gemini-1.5-flash']),
        image: createDefaultModelList('gemini', 'image', []),
        embedding: createDefaultModelList('gemini', 'embedding'),
        video: createDefaultModelList('gemini', 'video')
      },
      capabilities: {
        chat: true,
        image: true,
        embedding: true,
        video: true
      }
    }
  },
  defaultProvider: 'deepseek',
  globalConfig: {
    chat: '',
    image: '',
    video: '',
    embedding: '',
    router: ''
  }
}

/**
 * 迁移旧版配置到新版数据结构
 */
function migrateConfig(oldConfig: any, provider: AIProvider): AIModelConfig {
  const defaultConfig = DEFAULT_CONFIG.configs[provider]

  // 检查是否已经是新结构（通过 models.chat 是否为数组判断）
  if (Array.isArray(oldConfig.models?.chat)) {
    // 即使是新结构，也要确保所有字段都存在
    const models = { ...defaultConfig.models, ...oldConfig.models }
    // 迁移 vision -> image
    if (oldConfig.models?.vision && !models.image) {
      models.image = oldConfig.models.vision
      delete models.vision
    }

    const capabilities = { ...defaultConfig.capabilities, ...oldConfig.capabilities }
    // 迁移 vision -> image
    if (oldConfig.capabilities?.vision !== undefined && capabilities.image === undefined) {
      capabilities.image = oldConfig.capabilities.vision
      delete capabilities.vision
    }

    return {
      ...defaultConfig,
      ...oldConfig,
      models,
      capabilities
    }
  }

  // 旧结构迁移
  const newModels: AIModelLists = { ...defaultConfig.models }

  // 迁移 Chat
  if (typeof oldConfig.models?.chat === 'string' && oldConfig.models.chat) {
    const existing = newModels.chat.find(m => m.name === oldConfig.models.chat)
    if (existing) {
      existing.enabled = true
    } else {
      newModels.chat.push({
        name: oldConfig.models.chat,
        enabled: true,
        isCustom: true
      })
    }
  }

  // 迁移 Vision/Image
  const oldVision = oldConfig.models?.vision || oldConfig.models?.image
  if (typeof oldVision === 'string' && oldVision) {
    const existing = newModels.image.find(m => m.name === oldVision)
    if (existing) {
      existing.enabled = true
    } else {
      newModels.image.push({
        name: oldVision,
        enabled: true,
        isCustom: true
      })
    }
  }

  // 迁移 Embedding
  if (typeof oldConfig.models?.embedding === 'string' && oldConfig.models.embedding) {
    const existing = newModels.embedding.find(m => m.name === oldConfig.models.embedding)
    if (existing) {
      existing.enabled = true
    } else {
      newModels.embedding.push({
        name: oldConfig.models.embedding,
        enabled: true,
        isCustom: true
      })
    }
  }

  // 迁移 CustomModels
  if (oldConfig.customModels) {
    const types: (keyof AIModelLists)[] = ['chat', 'image', 'embedding']
    types.forEach(type => {
      // Handle legacy 'vision' key in customModels if exists
      const oldTypeKey = type === 'image' ? (oldConfig.customModels.vision ? 'vision' : 'image') : type

      if (Array.isArray(oldConfig.customModels[oldTypeKey])) {
        oldConfig.customModels[oldTypeKey].forEach((modelId: string) => {
          if (!newModels[type].find(m => m.name === modelId)) {
            newModels[type].push({
              name: modelId,
              enabled: false, // 默认不启用，除非上面已经启用了
              isCustom: true
            })
          }
        })
      }
    })
  }

  // Handle capabilities migration
  const newCapabilities = { ...defaultConfig.capabilities, ...(oldConfig.capabilities || {}) }
  if (oldConfig.capabilities?.vision !== undefined) {
    newCapabilities.image = oldConfig.capabilities.vision
    // delete newCapabilities.vision // Optional clean up
  }

  return {
    ...defaultConfig,
    enabled: oldConfig.enabled ?? defaultConfig.enabled,
    apiKey: oldConfig.apiKey ?? defaultConfig.apiKey,
    baseURL: oldConfig.baseURL ?? defaultConfig.baseURL,
    models: newModels,
    capabilities: newCapabilities
  }
}

/**
 * 初始化配置（包含迁移逻辑）
 */
export async function initAIModelConfig(): Promise<void> {
  await aiModelConfigRepo.initDefaultConfigs(DEFAULT_CONFIG.configs)
}

/**
 * 从数据库加载配置（异步）
 */
export async function loadAIConfigAsync(): Promise<AIConfigStore> {
  try {
    const result = await aiModelConfigRepo.getAllConfigs()

    // 合并配置并执行迁移
    const configs: Record<string, AIModelConfig> = {}

    for (const key of Object.keys(DEFAULT_CONFIG.configs) as AIProvider[]) {
      const savedConfig = result.configs[key]
      if (savedConfig) {
        configs[key] = migrateConfig(savedConfig, key)
      } else {
        configs[key] = { ...DEFAULT_CONFIG.configs[key] }
      }
    }

    // 简单处理全局配置迁移: 如果从数据库读出来的是旧结构(Record<Capability, Record<Level, string>>)，
    // 需要尽量提取其中一个作为默认值
    let loadedGlobalConfig: any = result.globalConfig || DEFAULT_CONFIG.globalConfig
    const sanitizedGlobalConfig: AIModelGlobalConfig = { ...DEFAULT_CONFIG.globalConfig }

    // 粗略的迁移尝试
    if (loadedGlobalConfig.chat && typeof loadedGlobalConfig.chat === 'object') {
      // 旧结构: { chat: { advanced: 'xxx' } }
      sanitizedGlobalConfig.chat = loadedGlobalConfig.chat.advanced || loadedGlobalConfig.chat.intermediate || loadedGlobalConfig.chat.primary || ''
    } else if (typeof loadedGlobalConfig.chat === 'string') {
      sanitizedGlobalConfig.chat = loadedGlobalConfig.chat
    }

    if (loadedGlobalConfig.image && typeof loadedGlobalConfig.image === 'object') {
      sanitizedGlobalConfig.image = loadedGlobalConfig.image.advanced || loadedGlobalConfig.image.intermediate || loadedGlobalConfig.image.primary || ''
    } else if (typeof loadedGlobalConfig.image === 'string') {
      sanitizedGlobalConfig.image = loadedGlobalConfig.image
    }

    if (loadedGlobalConfig.video && typeof loadedGlobalConfig.video === 'object') {
      sanitizedGlobalConfig.video = loadedGlobalConfig.video.advanced || loadedGlobalConfig.video.intermediate || loadedGlobalConfig.video.primary || ''
    } else if (typeof loadedGlobalConfig.video === 'string') {
      sanitizedGlobalConfig.video = loadedGlobalConfig.video
    }

    if (loadedGlobalConfig.embedding && typeof loadedGlobalConfig.embedding === 'object') {
      sanitizedGlobalConfig.embedding = loadedGlobalConfig.embedding.advanced || loadedGlobalConfig.embedding.intermediate || loadedGlobalConfig.embedding.primary || ''
    } else if (typeof loadedGlobalConfig.embedding === 'string') {
      sanitizedGlobalConfig.embedding = loadedGlobalConfig.embedding
    }

    if (loadedGlobalConfig.router && typeof loadedGlobalConfig.router === 'object') {
      sanitizedGlobalConfig.router = loadedGlobalConfig.router.advanced || loadedGlobalConfig.router.intermediate || loadedGlobalConfig.router.primary || ''
    } else if (typeof loadedGlobalConfig.router === 'string') {
      sanitizedGlobalConfig.router = loadedGlobalConfig.router
    }

    return {
      configs: configs as Record<AIProvider, AIModelConfig>,
      defaultProvider: result.defaultProvider,
      globalConfig: sanitizedGlobalConfig
    }
  } catch (error) {
    console.error('加载 AI 配置失败:', error)
    return DEFAULT_CONFIG
  }
}

/**
 * 同步版本（用于不支持 async 的场景，返回默认配置）
 * @deprecated 请使用 loadAIConfigAsync
 */
export function loadAIConfig(): AIConfigStore {
  console.warn('loadAIConfig 是同步函数，请改用 loadAIConfigAsync')
  return DEFAULT_CONFIG
}

/**
 * 保存配置到数据库（异步）
 */
export async function saveAIConfigAsync(store: AIConfigStore): Promise<void> {
  try {
    for (const provider of Object.keys(store.configs) as AIProvider[]) {
      const config = store.configs[provider]
      await aiModelConfigRepo.saveConfig(config)
    }
    await aiModelConfigRepo.setDefaultProvider(store.defaultProvider)

    // 保存全局配置
    if (store.globalConfig) {
      await aiModelConfigRepo.saveGlobalConfig(store.globalConfig as any) // 临时可转 any，或者更新 repo 类型
    }
  } catch (error) {
    console.error('保存 AI 配置失败:', error)
    throw error
  }
}

/**
 * 同步版本（向后兼容，实际不保存）
 * @deprecated 请使用 saveAIConfigAsync
 */
export function saveAIConfig(_config: AIConfigStore): void {
  console.warn('saveAIConfig 是同步函数，请改用 saveAIConfigAsync')
}

/**
 * 更新单个模型配置（异步）
 */
export async function updateModelConfigAsync(
  provider: AIProvider,
  config: Partial<AIModelConfig>
): Promise<void> {
  const currentConfig = await loadAIConfigAsync()
  const newConfig = {
    ...currentConfig.configs[provider],
    ...config
  }
  await aiModelConfigRepo.saveConfig(newConfig)
}

/**
 * 设置默认提供商（异步）
 */
export async function setDefaultProviderAsync(provider: AIProvider): Promise<void> {
  await aiModelConfigRepo.setDefaultProvider(provider)
}

/**
 * 获取当前启用的模型配置（异步）
 * 返回第一个启用的模型字符串
 */
export async function getEnabledModelIdAsync(capability: keyof AIModelLists = 'chat'): Promise<string | null> {
  const store = await loadAIConfigAsync()
  const defaultModel = store.configs[store.defaultProvider]

  if (defaultModel.enabled && defaultModel.apiKey && defaultModel.capabilities[capability]) {
    // 优先找启用的
    const enabledModel = defaultModel.models[capability].find(m => m.enabled)
    if (enabledModel) return enabledModel.name
  }

  // 如果默认模型未启用或未找到，查找其他提供商
  for (const provider of Object.keys(store.configs) as AIProvider[]) {
    const config = store.configs[provider]
    if (config.enabled && config.apiKey && config.capabilities[capability as keyof AIModelCapabilities]) {
      const enabledModel = config.models[capability].find(m => m.enabled)
      if (enabledModel) return enabledModel.name
    }
  }

  return null
}

/**
 * 根据能力获取可用的模型配置（完整对象）
 * @param capability 需要的能力：chat, image, embedding, video
 */
export async function getModelByCapability(
  capability: keyof AIModelCapabilities
): Promise<AIModelConfig | null> {
  const store = await loadAIConfigAsync()

  // 优先检查默认模型
  const defaultModel = store.configs[store.defaultProvider]
  // 检查是否启用能力且有至少一个启用的模型
  if (defaultModel.enabled && defaultModel.apiKey && defaultModel.capabilities[capability]) {
    if (defaultModel.models[capability as keyof AIModelLists].some(m => m.enabled)) {
      return defaultModel
    }
  }

  // 查找第一个支持该能力且已启用的模型
  for (const provider of Object.keys(store.configs) as AIProvider[]) {
    const config = store.configs[provider]
    if (config.enabled && config.apiKey && config.capabilities[capability]) {
      if (config.models[capability as keyof AIModelLists].some(m => m.enabled)) {
        return config
      }
    }
  }

  return null
}

/**
 * 验证配置是否有效
 */
export function validateModelConfig(config: AIModelConfig): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []

  if (!config.apiKey || config.apiKey.trim() === '') {
    errors.push('API Key 不能为空')
  }

  if (!config.baseURL || config.baseURL.trim() === '') {
    errors.push('Base URL 不能为空')
  }

  // 检查是否至少启用了一个模型
  let hasEnabledModel = false
  // 注意，这里的 image 原为 vision, 和 capability 里的 image 对应
  // types数组务必与 interface 中的 key 保持一致
  const types: (keyof AIModelLists)[] = ['chat', 'image', 'embedding', 'video']

  for (const type of types) {
    if (config.capabilities[type as keyof AIModelCapabilities]) {
      if (config.models[type].some(m => m.enabled)) {
        hasEnabledModel = true
        break
      }
    }
  }

  if (!hasEnabledModel) {
    errors.push('至少需要启用一个模型')
  }

  return {
    valid: errors.length === 0,
    errors
  }
}

/**
 * 重置为默认配置（异步）
 */
export async function resetAIConfigAsync(): Promise<void> {
  await saveAIConfigAsync(DEFAULT_CONFIG)
}

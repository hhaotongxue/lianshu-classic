import { imageHostRepo } from '@/core/data/db/image-host-repository'

export type ImageHostProvider = 'aliyun-oss' | 'qiniu' | 'tencent-cos' | 'custom'

export interface ImageHostConfig {
  provider: ImageHostProvider
  enabled: boolean
  // 阿里云 OSS
  ossAccessKeyId?: string
  ossAccessKeySecret?: string
  ossBucket?: string
  ossRegion?: string
  ossEndpoint?: string
  // 七牛云
  qiniuAccessKey?: string
  qiniuSecretKey?: string
  qiniuBucket?: string
  qiniuDomain?: string
  qiniuRegion?: string
  // 腾讯云 COS
  cosSecretId?: string
  cosSecretKey?: string
  cosBucket?: string
  cosRegion?: string
  cosDomain?: string
  // 自定义图床
  customUploadUrl?: string
  customHeaders?: Record<string, string>
}

export interface ImageHostConfigStore {
  configs: Record<ImageHostProvider, ImageHostConfig>
  defaultProvider: ImageHostProvider
}

// 默认配置
const DEFAULT_CONFIG: ImageHostConfigStore = {
  configs: {
    'aliyun-oss': {
      provider: 'aliyun-oss',
      enabled: false,
      ossAccessKeyId: '',
      ossAccessKeySecret: '',
      ossBucket: '',
      ossRegion: 'oss-cn-hangzhou',
      ossEndpoint: ''
    },
    'qiniu': {
      provider: 'qiniu',
      enabled: false,
      qiniuAccessKey: '',
      qiniuSecretKey: '',
      qiniuBucket: '',
      qiniuDomain: '',
      qiniuRegion: 'z0'
    },
    'tencent-cos': {
      provider: 'tencent-cos',
      enabled: false,
      cosSecretId: '',
      cosSecretKey: '',
      cosBucket: '',
      cosRegion: 'ap-guangzhou',
      cosDomain: ''
    },
    'custom': {
      provider: 'custom',
      enabled: false,
      customUploadUrl: '',
      customHeaders: {}
    }
  },
  defaultProvider: 'aliyun-oss'
}

const STORAGE_KEY = 'lianshu_image_host_config'

/**
 * 初始化配置（包含迁移逻辑）
 */
export async function initImageHostConfig(): Promise<void> {
  // 1. 尝试从 LocalStorage 读取旧配置
  const stored = localStorage.getItem(STORAGE_KEY)
  let initialConfigs = DEFAULT_CONFIG.configs

  if (stored) {
    try {
      const parsed = JSON.parse(stored)
      // 合并旧配置
      if (parsed.configs) {
        initialConfigs = {
          ...DEFAULT_CONFIG.configs,
          ...parsed.configs
        }
        console.log('📦 检测到旧的图床配置，准备迁移...', initialConfigs)
      }
    } catch (e) {
      console.error('解析旧配置失败', e)
    }
  }

  // 2. 初始化数据库 (如果数据库为空，会使用传入的 initialConfigs 进行初始化)
  await imageHostRepo.initDefaultConfigs(initialConfigs)

  // 3. 迁移完成后，可选：删除 localStorage 中的旧数据
  // localStorage.removeItem(STORAGE_KEY)
}

/**
 * 获取用户图床配置
 */
export async function getUserImageHostConfig(): Promise<ImageHostConfigStore> {
  const result = await imageHostRepo.getAllConfigs()

  // 确保合并默认结构，防止新字段缺失
  const configs: Record<string, ImageHostConfig> = {}

  for (const key of Object.keys(DEFAULT_CONFIG.configs) as ImageHostProvider[]) {
    configs[key] = {
      ...DEFAULT_CONFIG.configs[key],
      ...(result.configs[key] || {})
    }
  }

  return {
    configs: configs as Record<ImageHostProvider, ImageHostConfig>,
    defaultProvider: result.defaultProvider
  }
}

/**
 * 保存配置 (兼容旧接口，实际是更新单个provider)
 * 注意：UI层现在传递的是整个 store，我们需要遍历保存改变的项，或者简单地全部保存
 */
export async function saveImageHostConfig(store: ImageHostConfigStore): Promise<void> {
  // 保存所有配置项
  for (const key in store.configs) {
    const config = store.configs[key as ImageHostProvider]
    await imageHostRepo.saveConfig(config)
  }
  // 保存默认图床设置
  await imageHostRepo.setDefaultProvider(store.defaultProvider)
}

/**
 * 更新单个图床配置
 */
export async function updateImageHostConfig(
  provider: ImageHostProvider,
  config: Partial<ImageHostConfig>
): Promise<void> {
  const currentStore = await getUserImageHostConfig()
  const newConfig = {
    ...currentStore.configs[provider],
    ...config
  }
  await imageHostRepo.saveConfig(newConfig)
}

/**
 * 设置默认图床
 */
export async function setDefaultImageHost(provider: ImageHostProvider): Promise<void> {
  await imageHostRepo.setDefaultProvider(provider)
}

/**
 * 获取当前启用的图床配置
 */
export async function getEnabledImageHost(): Promise<ImageHostConfig | null> {
  const store = await getUserImageHostConfig()
  const defaultHost = store.configs[store.defaultProvider]

  if (defaultHost.enabled) {
    return defaultHost
  }

  // 如果默认图床未启用，查找第一个启用的图床
  for (const provider of Object.keys(store.configs) as ImageHostProvider[]) {
    const host = store.configs[provider]
    if (host.enabled) {
      return host
    }
  }

  return null
}

/**
 * 验证阿里云 OSS 配置
 */
function validateOSSConfig(config: ImageHostConfig): string[] {
  const errors: string[] = []
  if (!config.ossAccessKeyId) errors.push('AccessKeyId 不能为空')
  if (!config.ossAccessKeySecret) errors.push('AccessKeySecret 不能为空')
  if (!config.ossBucket) errors.push('Bucket 不能为空')
  if (!config.ossRegion) errors.push('Region 不能为空')
  return errors
}

/**
 * 验证七牛云配置
 */
function validateQiniuConfig(config: ImageHostConfig): string[] {
  const errors: string[] = []
  if (!config.qiniuAccessKey) errors.push('AccessKey 不能为空')
  if (!config.qiniuSecretKey) errors.push('SecretKey 不能为空')
  if (!config.qiniuBucket) errors.push('Bucket 不能为空')
  if (!config.qiniuDomain) errors.push('Domain 不能为空')
  return errors
}

/**
 * 验证腾讯云 COS 配置
 */
function validateCOSConfig(config: ImageHostConfig): string[] {
  const errors: string[] = []
  if (!config.cosSecretId) errors.push('SecretId 不能为空')
  if (!config.cosSecretKey) errors.push('SecretKey 不能为空')
  if (!config.cosBucket) errors.push('Bucket 不能为空')
  if (!config.cosRegion) errors.push('Region 不能为空')
  return errors
}

/**
 * 验证自定义图床配置
 */
function validateCustomConfig(config: ImageHostConfig): string[] {
  const errors: string[] = []
  if (!config.customUploadUrl) errors.push('上传 URL 不能为空')
  return errors
}

/**
 * 验证配置是否有效
 */
export function validateImageHostConfig(config: ImageHostConfig): {
  valid: boolean
  errors: string[]
} {
  let errors: string[] = []

  switch (config.provider) {
    case 'aliyun-oss':
      errors = validateOSSConfig(config)
      break
    case 'qiniu':
      errors = validateQiniuConfig(config)
      break
    case 'tencent-cos':
      errors = validateCOSConfig(config)
      break
    case 'custom':
      errors = validateCustomConfig(config)
      break
  }

  return {
    valid: errors.length === 0,
    errors
  }
}

/**
 * 重置为默认配置
 */
export async function resetImageHostConfig(): Promise<void> {
  await imageHostRepo.initDefaultConfigs(DEFAULT_CONFIG.configs)
}

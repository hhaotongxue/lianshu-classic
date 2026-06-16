/**
 * 自媒体内容类型默认平台配置
 * 存储在 localStorage 中
 */

import { SelfMediaContentType, getAllSelfMediaContentTypes } from '@/core/enums';

const STORAGE_KEY = 'self-media-content-type-platforms';

export interface ContentTypePlatformConfig {
  contentType: string;
  platforms: string[];
}

/**
 * 获取所有内容类型的默认平台配置
 */
export function getContentTypePlatformConfigs(): ContentTypePlatformConfig[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('加载内容类型平台配置失败:', error);
  }

  // 返回默认配置
  return getDefaultConfigs();
}

/**
 * 获取默认配置（从枚举中读取）
 */
function getDefaultConfigs(): ContentTypePlatformConfig[] {
  return getAllSelfMediaContentTypes().map(type => ({
    contentType: type.value,
    platforms: [...type.defaultPlatforms],
  }));
}

/**
 * 保存内容类型的默认平台配置
 */
export function saveContentTypePlatformConfigs(configs: ContentTypePlatformConfig[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(configs));
  } catch (error) {
    console.error('保存内容类型平台配置失败:', error);
  }
}

/**
 * 获取某个内容类型的默认平台列表
 */
export function getDefaultPlatformsForContentType(contentType: string): string[] {
  const configs = getContentTypePlatformConfigs();
  const config = configs.find(c => c.contentType === contentType);

  if (config) {
    return [...config.platforms];
  }

  // 如果没有配置，从枚举中获取默认值
  const typeInfo = getAllSelfMediaContentTypes().find(t => t.value === contentType);
  return typeInfo?.defaultPlatforms ? [...typeInfo.defaultPlatforms] : [];
}

/**
 * 更新某个内容类型的默认平台配置
 */
export function updateContentTypePlatforms(contentType: string, platforms: string[]): void {
  const configs = getContentTypePlatformConfigs();
  const index = configs.findIndex(c => c.contentType === contentType);

  if (index >= 0) {
    configs[index].platforms = platforms;
  } else {
    configs.push({ contentType, platforms });
  }

  saveContentTypePlatformConfigs(configs);
}

/**
 * 重置为默认配置
 */
export function resetContentTypePlatformConfigs(): void {
  localStorage.removeItem(STORAGE_KEY);
}

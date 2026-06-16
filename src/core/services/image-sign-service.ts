/**
 * 图床签名服务
 * 使用 MutationObserver 监听 DOM，自动为私有图床资源重新签名
 */

import { getUserImageHostConfig, type ImageHostConfig, type ImageHostProvider } from '@/views/ai/config/image-host-config';
import COS from 'cos-js-sdk-v5';
import { invoke } from '@tauri-apps/api/core';

// 图床配置缓存
let imageHostConfigs: Record<ImageHostProvider, ImageHostConfig> | null = null;

// MutationObserver 实例
let observer: MutationObserver | null = null;

// 已处理的 URL 记录（避免同一个 URL 在同一次 DOM 变化中重复处理）
const processingUrls = new Set<string>();

// 签名 URL 缓存接口
interface SignedUrlCache {
  signedUrl: string;
  expireTime: number; // 过期时间戳（毫秒）
}

// 缓存有效期：23小时（毫秒）
const CACHE_DURATION = 23 * 60 * 60 * 1000;

// 签名有效期：24小时（秒）
const SIGN_EXPIRES = 24 * 60 * 60;

// 缓存键名
const CACHE_KEY = 'lianshu_signed_url_cache';

/**
 * 从 localStorage 加载缓存
 */
function loadCache(): Map<string, SignedUrlCache> {
  try {
    const stored = localStorage.getItem(CACHE_KEY);
    if (!stored) return new Map();

    const obj = JSON.parse(stored);
    const cache = new Map<string, SignedUrlCache>();

    // 过滤掉已过期的缓存
    const now = Date.now();
    for (const [key, value] of Object.entries(obj)) {
      const item = value as SignedUrlCache;
      if (item.expireTime > now) {
        cache.set(key, item);
      }
    }

    return cache;
  } catch (e) {
    console.error('[ImageSign] 加载缓存失败:', e);
    return new Map();
  }
}

/**
 * 保存缓存到 localStorage
 */
function saveCache(cache: Map<string, SignedUrlCache>): void {
  try {
    const obj: Record<string, SignedUrlCache> = {};
    cache.forEach((value, key) => {
      obj[key] = value;
    });
    localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
  } catch (e) {
    console.error('[ImageSign] 保存缓存失败:', e);
  }
}

/**
 * 获取缓存的签名 URL
 */
function getCachedSignedUrl(url: string): string | null {
  const cache = loadCache();
  const cached = cache.get(url);

  if (cached && Date.now() < cached.expireTime) {
    return cached.signedUrl;
  }

  return null;
}

/**
 * 设置缓存的签名 URL
 */
function setCachedSignedUrl(url: string, signedUrl: string): void {
  const cache = loadCache();
  cache.set(url, {
    signedUrl,
    expireTime: Date.now() + CACHE_DURATION
  });
  saveCache(cache);
}

/**
 * 清除所有缓存
 */
function clearCache(): void {
  localStorage.removeItem(CACHE_KEY);
}

/**
 * 初始化图床签名服务
 */
export async function initImageSignService(): Promise<void> {
  try {
    await refreshConfig();
    startObserver();
    processExistingElements();
    console.log('[ImageSign] 图床签名服务已启动');
  } catch (error) {
    console.error('[ImageSign] 初始化失败:', error);
  }
}

/**
 * 刷新配置
 */
async function refreshConfig(): Promise<void> {
  const configStore = await getUserImageHostConfig();
  imageHostConfigs = configStore.configs;
}

/**
 * 配置变更通知
 */
export async function notifyConfigChanged(): Promise<void> {
  await refreshConfig();
  processingUrls.clear();
  clearCache();
  processExistingElements();
}

/**
 * 启动 MutationObserver
 */
function startObserver(): void {
  if (observer) return;

  observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'childList') {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof HTMLElement) {
            processElement(node);
            const elements = node.querySelectorAll('img, [style*="background"], video, source');
            elements.forEach(processElement);
          }
        });
      }
      else if (mutation.type === 'attributes') {
        if (mutation.target instanceof HTMLElement) {
          processElement(mutation.target);
        }
      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['src', 'style', 'poster']
  });
}

/**
 * 处理已存在的元素
 */
function processExistingElements(): void {
  const elements = document.querySelectorAll('img, [style*="background"], video, source');
  elements.forEach(processElement);
}

/**
 * 处理单个元素
 */
async function processElement(element: Element | Node): Promise<void> {
  if (!(element instanceof HTMLElement)) return;

  // 处理 img 标签
  if (element instanceof HTMLImageElement && element.src) {
    const newSrc = await getSignedUrl(element.src);
    if (newSrc && newSrc !== element.src) {
      element.src = newSrc;
    }
  }

  // 处理 video poster
  if (element instanceof HTMLVideoElement && element.poster) {
    const newPoster = await getSignedUrl(element.poster);
    if (newPoster && newPoster !== element.poster) {
      element.poster = newPoster;
    }
  }

  // 处理 source 标签
  if (element instanceof HTMLSourceElement && element.src) {
    const newSrc = await getSignedUrl(element.src);
    if (newSrc && newSrc !== element.src) {
      element.src = newSrc;
    }
  }

  // 处理 background-image 样式
  const style = element.style.backgroundImage;
  if (style && style.includes('url(')) {
    const urlMatch = style.match(/url\(['"]?([^'"]+)['"]?\)/);
    if (urlMatch) {
      const newUrl = await getSignedUrl(urlMatch[1]);
      if (newUrl && newUrl !== urlMatch[1]) {
        element.style.backgroundImage = style.replace(urlMatch[1], newUrl);
      }
    }
  }
}

/**
 * 获取签名后的 URL
 */
async function getSignedUrl(originalUrl: string): Promise<string | null> {
  if (!originalUrl || !imageHostConfigs) {
    return null;
  }

  // 检查缓存
  const cached = getCachedSignedUrl(originalUrl);
  if (cached) {
    return cached;
  }

  // 避免同一个 URL 在同一次处理中重复签名
  if (processingUrls.has(originalUrl)) {
    return null;
  }

  processingUrls.add(originalUrl);

  // 匹配图床
  const matchResult = matchImageHost(originalUrl);
  if (!matchResult) {
    processingUrls.delete(originalUrl);
    return null;
  }

  try {
    // 剥离旧签名
    const cleanUrl = stripOldSignature(originalUrl);

    // 生成新签名（只支持腾讯云 COS）
    const signedUrl = await signTencentCOS(cleanUrl, matchResult.config);

    // 存入缓存（23小时有效期，持久化到 localStorage）
    setCachedSignedUrl(originalUrl, signedUrl);

    // 处理完成后移除记录，允许下次重新签名
    setTimeout(() => {
      processingUrls.delete(originalUrl);
    }, 100);

    return signedUrl;
  } catch (error) {
    console.error('[ImageSign] 签名失败:', error);
    processingUrls.delete(originalUrl);
    return null;
  }
}

/**
 * 匹配图床（只支持腾讯云 COS）
 */
function matchImageHost(url: string): { provider: ImageHostProvider; config: ImageHostConfig } | null {
  if (!imageHostConfigs) return null;

  try {
    const urlObj = new URL(url);
    const host = urlObj.host;

    // 腾讯云 COS
    const cosConfig = imageHostConfigs['tencent-cos'];
    if (cosConfig?.enabled && cosConfig.cosDomain) {
      const cosDomain = cosConfig.cosDomain.replace(/^https?:\/\//, '');
      if (host === cosDomain || host.endsWith('.' + cosDomain)) {
        return { provider: 'tencent-cos', config: cosConfig };
      }
    }
  } catch (error) {
    // URL 解析失败，忽略
  }

  return null;
}

/**
 * 剥离旧签名参数（只处理腾讯云 COS）
 */
function stripOldSignature(url: string): string {
  const urlObj = new URL(url);
  const params = urlObj.searchParams;

  // 腾讯云 COS 签名参数
  const cosParams = ['q-sign-algorithm', 'q-ak', 'q-sign-time', 'q-key-time', 'q-header-list', 'q-url-param-list', 'q-signature'];

  // sign 参数（用于包装所有签名参数的情况）
  const wrapperParams = ['sign'];

  const allSignParams = [...cosParams, ...wrapperParams];

  for (const param of allSignParams) {
    params.delete(param);
  }

  return urlObj.toString();
}

// ============== 腾讯云 COS 签名 ==============

async function signTencentCOS(url: string, config: ImageHostConfig): Promise<string> {
  const { cosSecretId, cosSecretKey, cosBucket, cosRegion, cosDomain } = config;

  if (!cosSecretId || !cosSecretKey) {
    throw new Error('腾讯云 COS 配置不完整：缺少 SecretId 或 SecretKey');
  }

  if (!cosBucket || !cosRegion) {
    throw new Error('腾讯云 COS 配置不完整：缺少 Bucket 或 Region');
  }

  // 验证 Bucket 格式（必须是 bucketname-appid 格式）
  if (!cosBucket.match(/^[a-z0-9-]+-\d+$/)) {
    console.error('[ImageSign] ❌ Bucket 格式错误:', cosBucket);
    throw new Error(`Bucket 格式错误。应该是 "bucketname-appid" 格式，例如 "my-bucket-1250000000"。当前值：${cosBucket}`);
  }

  try {
    // 从 URL 中提取对象路径（Key）
    const urlObj = new URL(url);
    const key = urlObj.pathname.startsWith('/') ? urlObj.pathname.substring(1) : urlObj.pathname;

    // 创建 COS 实例
    const cos = new COS({
      SecretId: cosSecretId,
      SecretKey: cosSecretKey
    });

    // 生成预签名 URL（使用 Promise 方式）
    return new Promise((resolve, reject) => {
      cos.getObjectUrl({
        Bucket: cosBucket,
        Region: cosRegion,
        Key: key,
        Sign: true,
        Expires: SIGN_EXPIRES, // 24小时有效期
      }, (err, data) => {
        if (err) {
          console.error('[ImageSign] SDK 生成签名失败:', err);
          reject(err);
          return;
        }

        let signedUrl = data.Url;

        // 如果配置了自定义域名，替换域名部分
        if (cosDomain) {
          try {
            const signedUrlObj = new URL(signedUrl);
            const customDomain = cosDomain.replace(/^https?:\/\//, '');
            signedUrlObj.host = customDomain;
            signedUrl = signedUrlObj.toString();
          } catch (e) {
            console.error('[ImageSign] 替换自定义域名失败:', e);
          }
        }

        resolve(signedUrl);
      });
    });
  } catch (error) {
    console.error('[ImageSign] 签名过程出错:', error);
    throw error;
  }
}

/**
 * 停止服务
 */
export function stopImageSignService(): void {
  if (observer) {
    observer.disconnect();
    observer = null;
  }
  processingUrls.clear();
  clearCache();
}

/**
 * 手动获取 URL 的签名（供外部调用）
 * @param url 原始 URL
 * @returns 签名后的 URL
 */
export async function getSignedUrlManually(url: string): Promise<string | null> {
  if (!imageHostConfigs) {
    await refreshConfig();
  }
  return await getSignedUrl(url);
}

/**
 * 上传文件到腾讯云 COS（使用 Tauri Command，绕过 CORS）
 * @param file 文件
 * @param folder 文件夹路径
 * @returns 带签名的临时URL（24小时有效期）
 */
export async function uploadFileToCOS(file: File, folder: string = 'document'): Promise<string> {
  if (!imageHostConfigs) {
    await refreshConfig();
  }

  const cosConfig = imageHostConfigs?.['tencent-cos'];
  if (!cosConfig?.enabled) {
    throw new Error('腾讯云 COS 未启用，请先在图床配置中启用');
  }

  const { cosSecretId, cosSecretKey, cosBucket, cosRegion, cosDomain } = cosConfig;

  if (!cosSecretId || !cosSecretKey) {
    throw new Error('腾讯云 COS 配置不完整：缺少 SecretId 或 SecretKey');
  }

  if (!cosBucket || !cosRegion) {
    throw new Error('腾讯云 COS 配置不完整：缺少 Bucket 或 Region');
  }

  // 验证 Bucket 格式
  if (!cosBucket.match(/^[a-z0-9-]+-\d+$/)) {
    throw new Error(`Bucket 格式错误。应该是 "bucketname-appid" 格式，例如 "my-bucket-1250000000"。当前值：${cosBucket}`);
  }

  try {
    // 将文件读取为 ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    const fileData = Array.from(new Uint8Array(arrayBuffer));

    // 调用 Rust 侧的上传命令
    const result = await invoke<{ url: string; key: string }>('upload_to_cos', {
      fileData,
      fileName: file.name,
      folder,
      config: {
        secret_id: cosSecretId,
        secret_key: cosSecretKey,
        bucket: cosBucket,
        region: cosRegion,
        domain: cosDomain || null
      }
    });

    // 构建原始 URL（不带签名）用于缓存 key
    const originalUrl = cosDomain
      ? `https://${cosDomain.replace(/^https?:\/\//, '')}/${result.key}`
      : `https://${cosBucket}.cos.${cosRegion}.myqcloud.com/${result.key}`;

    // 存入缓存（23小时有效期），这样 MutationObserver 检测到时会直接使用缓存
    setCachedSignedUrl(originalUrl, result.url);

    return result.url;
  } catch (error) {
    console.error('[ImageSign] ❌ 上传失败:', error);
    throw error;
  }
}

/**
 * 下载图片并转换为 Base64 (使用 Tauri Command，绕过 CORS)
 * @param url 图片地址
 * @returns Base64 字符串
 */
export async function downloadImageBase64(url: string): Promise<string> {
  try {
    const base64 = await invoke<string>('fetch_image', { url });
    return base64;
  } catch (error) {
    console.error('[ImageSign] ❌ 下载图片失败:', error);
    throw error;
  }
}

/**
 * 后端服务连接管理
 * 参考 MyAgents 的实现方式
 */

// 缓存的服务器 URL
let cachedServerUrl: string | null = null;

/**
 * 检查是否在 Tauri 环境
 */
function isTauri(): boolean {
  return typeof window !== 'undefined' && window.__TAURI__ !== undefined;
}

/**
 * 获取后端端口
 */
async function getBackendPort(): Promise<number> {
  if (!isTauri()) {
    return 31415; // 浏览器模式默认端口
  }

  try {
    const { invoke } = window.__TAURI__.core;
    const port = await invoke<number | null>('cmd_get_sidecar_port');
    return port || 31415;
  } catch (error) {
    console.warn('⚠️ 无法获取后端端口，使用默认端口');
    return 31415;
  }
}

/**
 * 获取后端服务器 URL
 * 使用缓存避免重复 IPC 调用
 */
export async function getServerUrl(): Promise<string> {
  // 浏览器模式：返回空字符串，使用相对路径
  if (!isTauri()) {
    return '';
  }

  // 返回缓存的 URL
  if (cachedServerUrl) {
    return cachedServerUrl;
  }

  try {
    const port = await getBackendPort();
    const url = `http://127.0.0.1:${port}`;
    cachedServerUrl = url;
    return url;
  } catch (error) {
    console.warn('⚠️ 后端服务未就绪:', error);
    throw new Error('Backend service is not running');
  }
}

/**
 * 清除缓存的 URL（用于重启后端时）
 */
export function clearServerUrlCache() {
  cachedServerUrl = null;
}

/**
 * 等待指定时间
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 异步配置后端数据库（不阻塞应用启动）
 * 使用重试机制等待后端就绪
 */
export async function configureBackendAsync(dbPath: string) {
  const maxRetries = 10;
  const initialDelay = 100; // 初始延迟 100ms

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const serverUrl = await getServerUrl();
      const response = await fetch(`${serverUrl}/api/config/database`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dbPath })
      });

      if (response.ok) {
        console.log('✅ 后端数据库路径配置成功');
        return;
      }
    } catch (error) {
      // 后端未就绪，等待后重试
      if (attempt < maxRetries - 1) {
        const delay = initialDelay * Math.pow(1.5, attempt); // 指数退避
        await sleep(delay);
        continue;
      }
    }
  }

  // 所有重试都失败，静默失败（不影响应用启动）
  console.warn('⚠️ 后端服务未就绪，跳过数据库配置');
}

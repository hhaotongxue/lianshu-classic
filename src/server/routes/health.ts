/**
 * 健康检查路由
 */

import { jsonResponse } from '../utils/response';

/**
 * GET /health - 健康检查
 */
export function handleHealthCheck(env?: string): Response {
  return jsonResponse({ status: 'ok', timestamp: Date.now(), env: env || 'unknown' });
}

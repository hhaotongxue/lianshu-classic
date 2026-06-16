/**
 * 配置管理路由
 */

import { jsonResponse } from '../utils/response';
import { setCheckpointerDbPath } from '../checkpointer/service';

/**
 * POST /api/config/database - 配置数据库路径
 */
export async function handleConfigDatabase(request: Request): Promise<Response> {
  try {
    const { dbPath } = await request.json() as { dbPath: string };

    if (!dbPath) {
      return jsonResponse({ success: false, error: 'dbPath is required' }, 400);
    }

    console.log(`[api/config/database] 设置数据库路径: ${dbPath}`);
    setCheckpointerDbPath(dbPath);

    return jsonResponse({ success: true, dbPath });
  } catch (error: any) {
    console.error('[api/config/database] Error:', error);
    return jsonResponse(
      { success: false, error: error.message },
      500
    );
  }
}

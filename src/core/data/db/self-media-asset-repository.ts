import { getDb } from './index';
import { generateUUIDv7 } from '../../utils/uuid';
import { getCurrentDateTime } from '../../utils/dateUtils';

/**
 * 平台发布状态
 */
export interface PlatformPublishStatus {
  platform: string;           // 平台代码
  publishUrl?: string | null; // 发布链接
  publishedTime?: string | null; // 发布时间
  title?: string | null;      // 平台标题
}

/**
 * 自媒体资源实体
 */
export interface SelfMediaAsset {
  id: string;
  source_id: string;                    // 资源ID（如文档ID）
  source_type: string;                  // 资源类型，默认 DOCUMENT
  platforms_json: string;               // 分发平台JSON数组 [{ platform, published }]
  content_type: string;                 // 内容类型
  status: string;                       // 状态（用户手动选择：PENDING/PUBLISHING/PUBLISHED）
  title_at_platform: string | null;     // 标题
  content_json: string | null;          // 内容JSON（已废弃，使用 content_md）
  content_md: string | null;            // 内容Markdown
  sort: number;                         // 排序序号
  hotspot_type: string | null;          // 热度类型：EVERGREEN(常青) | TRENDING(热点)
  deleted: number;                      // 是否删除: 0 | 1
  delete_time: string | null;           // 删除时间
  create_time: string;                  // 创建时间
  update_time: string;                  // 更新时间
}

/**
 * 解析平台JSON
 */
export function parsePlatformsJson(json: string | null): PlatformPublishStatus[] {
  if (!json) return [];
  try {
    return JSON.parse(json);
  } catch {
    return [];
  }
}

/**
 * 初始化自媒体资源表
 */
export async function initSelfMediaAssetDb() {
  const db = await getDb();
  await db.execute(`
    CREATE TABLE IF NOT EXISTS self_media_asset (
      id TEXT PRIMARY KEY,
      source_id TEXT NOT NULL,
      source_type TEXT NOT NULL DEFAULT 'DOCUMENT',
      platforms_json TEXT NOT NULL,
      content_type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      title_at_platform TEXT,
      content_json TEXT,
      content_md TEXT,
      sort INTEGER NOT NULL DEFAULT 0,
      hotspot_type TEXT DEFAULT 'EVERGREEN',
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    )
  `);

  // 兼容已有数据库：添加 sort 字段
  try {
    await db.execute(`ALTER TABLE self_media_asset ADD COLUMN sort INTEGER NOT NULL DEFAULT 0`);
  } catch (_) {
    // 字段已存在，忽略
  }

  // 兼容已有数据库：添加 hotspot_type 字段（替换 hotspot_config）
  try {
    await db.execute(`ALTER TABLE self_media_asset ADD COLUMN hotspot_type TEXT DEFAULT 'EVERGREEN'`);
  } catch (_) {
    // 字段已存在，忽略
  }

  // 兼容已有数据库：添加 content_json 字段
  try {
    await db.execute(`ALTER TABLE self_media_asset ADD COLUMN content_json TEXT`);
  } catch (_) {
    // 字段已存在，忽略
  }

  // 兼容已有数据库：添加 content_md 字段
  try {
    await db.execute(`ALTER TABLE self_media_asset ADD COLUMN content_md TEXT`);
  } catch (_) {
    // 字段已存在，忽略
  }

  // 创建索引
  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_self_media_asset_source ON self_media_asset(source_id, source_type);
  `);
  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_self_media_asset_status ON self_media_asset(status);
  `);
  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_self_media_asset_content_type ON self_media_asset(content_type);
  `);
}

/**
 * 插入自媒体资源
 */
export async function insertSelfMediaAsset(asset: {
  id?: string;
  source_id?: string;
  source_type?: string;
  platforms: PlatformPublishStatus[];
  content_type?: string;
  status?: string;
  title_at_platform?: string | null;
  content_json?: string | null;
  content_md?: string | null;
  hotspot_type?: string | null;
}): Promise<string> {
  const db = await getDb();
  const now = getCurrentDateTime();
  const id = asset.id || generateUUIDv7();
  const platformsJson = JSON.stringify(asset.platforms);
  const status = asset.status || 'PENDING'; // 默认待发布

  // 获取当前最大 sort 值
  const maxSortResult = await db.select<{ max_sort: number | null }[]>(
    'SELECT MAX(sort) as max_sort FROM self_media_asset WHERE deleted = 0'
  );
  const nextSort = (maxSortResult[0]?.max_sort ?? -1) + 1;

  await db.execute(
    `INSERT INTO self_media_asset (
      id, source_id, source_type, platforms_json, content_type, status,
      title_at_platform, content_json, content_md, sort, hotspot_type,
      deleted, delete_time, create_time, update_time
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 0, NULL, $12, $12)`,
    [
      id,
      asset.source_id || '',
      asset.source_type || 'DOCUMENT',
      platformsJson,
      asset.content_type || 'SHORT_VIDEO',
      status,
      asset.title_at_platform || null,
      asset.content_json || null,
      asset.content_md || null,
      nextSort,
      asset.hotspot_type || null,
      now,
    ]
  );

  return id;
}

/**
 * 批量更新排序
 */
export async function updateSelfMediaAssetSort(items: { id: string; sort: number }[]): Promise<void> {
  const db = await getDb();
  for (const item of items) {
    await db.execute(
      'UPDATE self_media_asset SET sort = $1 WHERE id = $2',
      [item.sort, item.id]
    );
  }
}

/**
 * 更新自媒体资源
 */
export async function updateSelfMediaAsset(id: string, asset: {
  platforms?: PlatformPublishStatus[];
  content_type?: string;
  status?: string;
  title_at_platform?: string | null;
  content_json?: string | null;
  content_md?: string | null;
  source_id?: string;
  hotspot_type?: string | null;
}): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();

  const fields: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;

  if (asset.platforms !== undefined) {
    fields.push(`platforms_json = $${paramIndex++}`);
    values.push(JSON.stringify(asset.platforms));
  }
  if (asset.status !== undefined) {
    fields.push(`status = $${paramIndex++}`);
    values.push(asset.status);
  }
  if (asset.content_type !== undefined) {
    fields.push(`content_type = $${paramIndex++}`);
    values.push(asset.content_type);
  }
  if (asset.title_at_platform !== undefined) {
    fields.push(`title_at_platform = $${paramIndex++}`);
    values.push(asset.title_at_platform);
  }
  if (asset.content_json !== undefined) {
    fields.push(`content_json = $${paramIndex++}`);
    values.push(asset.content_json);
  }
  if (asset.content_md !== undefined) {
    fields.push(`content_md = $${paramIndex++}`);
    values.push(asset.content_md);
  }
  if (asset.source_id !== undefined) {
    fields.push(`source_id = $${paramIndex++}`);
    values.push(asset.source_id);
  }
  if (asset.hotspot_type !== undefined) {
    fields.push(`hotspot_type = $${paramIndex++}`);
    values.push(asset.hotspot_type);
  }

  if (fields.length === 0) return;

  fields.push(`update_time = $${paramIndex++}`);
  values.push(now);

  values.push(id);

  await db.execute(
    `UPDATE self_media_asset SET ${fields.join(', ')} WHERE id = $${paramIndex}`,
    values
  );
}

/**
 * 根据ID获取自媒体资源
 */
export async function getSelfMediaAssetById(id: string): Promise<SelfMediaAsset | null> {
  const db = await getDb();
  const results = await db.select<SelfMediaAsset[]>(
    'SELECT * FROM self_media_asset WHERE id = $1 AND deleted = 0',
    [id]
  );
  return results.length > 0 ? results[0] : null;
}

/**
 * 根据资源获取自媒体资源列表
 */
export async function getSelfMediaAssetsBySource(
  sourceId: string,
  sourceType: string = 'DOCUMENT'
): Promise<SelfMediaAsset[]> {
  const db = await getDb();
  return await db.select<SelfMediaAsset[]>(
    'SELECT * FROM self_media_asset WHERE source_id = $1 AND source_type = $2 AND deleted = 0 ORDER BY create_time DESC',
    [sourceId, sourceType]
  );
}

/**
 * 获取未关联文档的自媒体资源列表
 */
export async function getUnlinkedSelfMediaAssets(): Promise<SelfMediaAsset[]> {
  const db = await getDb();
  return await db.select<SelfMediaAsset[]>(
    "SELECT * FROM self_media_asset WHERE (source_id IS NULL OR source_id = '') AND deleted = 0 ORDER BY create_time DESC"
  );
}

/**
 * 获取自媒体资源列表
 */
export async function getSelfMediaAssets(options?: {
  status?: string; // 整体发布状态：'PUBLISHING' | 'PUBLISHED'
  content_type?: string;
  platform?: string; // 指定平台
  platformStatus?: 'published' | 'unpublished'; // 该平台的发布状态
  globalPublishFilter?: 'published' | 'unpublished'; // 全局：已发布(至少一个) / 未发布(一个都没有)
  limit?: number;
  offset?: number;
}): Promise<SelfMediaAsset[]> {
  const db = await getDb();
  let sql = 'SELECT * FROM self_media_asset WHERE deleted = 0';
  const params: any[] = [];

  // 整体发布状态筛选
  if (options?.status) {
    sql += ' AND status = $' + (params.length + 1);
    params.push(options.status);
  }

  if (options?.content_type) {
    sql += ' AND content_type = $' + (params.length + 1);
    params.push(options.content_type);
  }

  // 全局发布状态筛选（不限平台）
  if (options?.globalPublishFilter === 'published') {
    // 至少有一个平台已发布
    sql += ` AND EXISTS (
      SELECT 1 FROM json_each(platforms_json)
      WHERE json_extract(value, '$.published') = 1
    )`;
  } else if (options?.globalPublishFilter === 'unpublished') {
    // 没有任何平台已发布
    sql += ` AND NOT EXISTS (
      SELECT 1 FROM json_each(platforms_json)
      WHERE json_extract(value, '$.published') = 1
    )`;
  }

  // 指定平台 + 该平台状态的组合筛选
  if (options?.platform) {
    if (options?.platformStatus === 'published') {
      // 筛选：该平台存在且已发布
      sql += ` AND EXISTS (
        SELECT 1 FROM json_each(platforms_json)
        WHERE json_extract(value, '$.platform') = $${params.length + 1}
          AND json_extract(value, '$.published') = 1
      )`;
      params.push(options.platform);
    } else if (options?.platformStatus === 'unpublished') {
      // 筛选：该平台存在且未发布
      sql += ` AND EXISTS (
        SELECT 1 FROM json_each(platforms_json)
        WHERE json_extract(value, '$.platform') = $${params.length + 1}
          AND json_extract(value, '$.published') = 0
      )`;
      params.push(options.platform);
    } else {
      // 只筛选平台，不限状态
      sql += ` AND EXISTS (
        SELECT 1 FROM json_each(platforms_json)
        WHERE json_extract(value, '$.platform') = $${params.length + 1}
      )`;
      params.push(options.platform);
    }
  }

  sql += ' ORDER BY sort ASC, create_time DESC';

  if (options?.limit) {
    sql += ' LIMIT $' + (params.length + 1);
    params.push(options.limit);
  }

  if (options?.offset) {
    sql += ' OFFSET $' + (params.length + 1);
    params.push(options.offset);
  }

  return await db.select<SelfMediaAsset[]>(sql, params);
}

/**
 * 软删除自媒体资源
 */
export async function deleteSelfMediaAsset(id: string): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();
  await db.execute(
    'UPDATE self_media_asset SET deleted = 1, delete_time = $1 WHERE id = $2',
    [now, id]
  );
}

/**
 * 根据资源删除所有自媒体资源
 */
export async function deleteSelfMediaAssetsBySource(
  sourceId: string,
  sourceType: string = 'DOCUMENT'
): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();
  await db.execute(
    'UPDATE self_media_asset SET deleted = 1, delete_time = $1 WHERE source_id = $2 AND source_type = $3',
    [now, sourceId, sourceType]
  );
}

/**
 * 统计各状态数量
 */
export async function getSelfMediaAssetStats(): Promise<{
  total: number;
  pending: number;
  publishing: number;
  published: number;
}> {
  const db = await getDb();

  const totalResult = await db.select<{ count: number }[]>(
    'SELECT COUNT(*) as count FROM self_media_asset WHERE deleted = 0'
  );
  const pendingResult = await db.select<{ count: number }[]>(
    "SELECT COUNT(*) as count FROM self_media_asset WHERE deleted = 0 AND status = 'PENDING'"
  );
  const publishingResult = await db.select<{ count: number }[]>(
    "SELECT COUNT(*) as count FROM self_media_asset WHERE deleted = 0 AND status = 'PUBLISHING'"
  );
  const publishedResult = await db.select<{ count: number }[]>(
    "SELECT COUNT(*) as count FROM self_media_asset WHERE deleted = 0 AND status = 'PUBLISHED'"
  );

  return {
    total: totalResult[0]?.count || 0,
    pending: pendingResult[0]?.count || 0,
    publishing: publishingResult[0]?.count || 0,
    published: publishedResult[0]?.count || 0,
  };
}

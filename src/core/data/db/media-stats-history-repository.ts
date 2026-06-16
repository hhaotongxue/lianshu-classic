/**
 * 自媒体统计快照表 Repository
 * 用于记录各平台账号的粉丝数、播放量等统计数据
 */

import { getDb } from './index';
import { generateUUIDv7 } from '../../utils/uuid';
import { getCurrentDateTime } from '../../utils/dateUtils';

/**
 * 自媒体统计快照实体
 */
export interface MediaStatsHistory {
  id: string;
  platform: string;                     // 平台名称
  followers: number;                    // 粉丝数
  total_likes: number;                  // 总获赞数
  total_views: number;                  // 总播放/阅读量
  total_comments: number;               // 总评论数
  total_shares: number;                 // 总分享数
  total_favorites: number;              // 总收藏数
  extra_json: string | null;            // 额外数据JSON（预留扩展）
  recorded_time: string;                // 记录日期 (YYYY-MM-DD)
  deleted: number;                      // 是否删除: 0 | 1
  delete_time: string | null;           // 删除时间
  create_time: string;                  // 创建时间
  update_time: string;                  // 更新时间
}

/**
 * 插入统计快照
 */
export async function insertMediaStatsHistory(stats: Partial<MediaStatsHistory>): Promise<string> {
  const db = await getDb();
  const now = getCurrentDateTime();
  const id = stats.id || generateUUIDv7();

  await db.execute(
    `INSERT INTO media_stats_history (
      id, platform, followers, total_likes, total_views, total_comments,
      total_shares, total_favorites, extra_json, recorded_time,
      deleted, delete_time, create_time, update_time
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 0, NULL, $11, $11)`,
    [
      id,
      stats.platform,
      stats.followers || 0,
      stats.total_likes || 0,
      stats.total_views || 0,
      stats.total_comments || 0,
      stats.total_shares || 0,
      stats.total_favorites || 0,
      stats.extra_json || null,
      stats.recorded_time || now.split('T')[0],
      now,
    ]
  );

  return id;
}

/**
 * 更新统计快照
 */
export async function updateMediaStatsHistory(id: string, stats: Partial<MediaStatsHistory>): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();

  const fields: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;

  if (stats.followers !== undefined) {
    fields.push(`followers = $${paramIndex++}`);
    values.push(stats.followers);
  }
  if (stats.total_likes !== undefined) {
    fields.push(`total_likes = $${paramIndex++}`);
    values.push(stats.total_likes);
  }
  if (stats.total_views !== undefined) {
    fields.push(`total_views = $${paramIndex++}`);
    values.push(stats.total_views);
  }
  if (stats.total_comments !== undefined) {
    fields.push(`total_comments = $${paramIndex++}`);
    values.push(stats.total_comments);
  }
  if (stats.total_shares !== undefined) {
    fields.push(`total_shares = $${paramIndex++}`);
    values.push(stats.total_shares);
  }
  if (stats.total_favorites !== undefined) {
    fields.push(`total_favorites = $${paramIndex++}`);
    values.push(stats.total_favorites);
  }
  if (stats.extra_json !== undefined) {
    fields.push(`extra_json = $${paramIndex++}`);
    values.push(stats.extra_json);
  }
  if (stats.recorded_time !== undefined) {
    fields.push(`recorded_time = $${paramIndex++}`);
    values.push(stats.recorded_time);
  }

  if (fields.length === 0) return;

  fields.push(`update_time = $${paramIndex++}`);
  values.push(now);

  values.push(id);

  await db.execute(
    `UPDATE media_stats_history SET ${fields.join(', ')} WHERE id = $${paramIndex}`,
    values
  );
}

/**
 * 根据ID获取统计快照
 */
export async function getMediaStatsHistoryById(id: string): Promise<MediaStatsHistory | null> {
  const db = await getDb();
  const results = await db.select<MediaStatsHistory[]>(
    'SELECT * FROM media_stats_history WHERE id = $1 AND deleted = 0',
    [id]
  );
  return results.length > 0 ? results[0] : null;
}

/**
 * 获取某平台的统计历史
 */
export async function getMediaStatsHistoryByPlatform(
  platform: string,
  options?: { limit?: number; offset?: number }
): Promise<MediaStatsHistory[]> {
  const db = await getDb();
  let sql = 'SELECT * FROM media_stats_history WHERE platform = $1 AND deleted = 0 ORDER BY recorded_time DESC';
  const params: any[] = [platform];

  if (options?.limit) {
    sql += ' LIMIT $' + (params.length + 1);
    params.push(options.limit);
  }

  if (options?.offset) {
    sql += ' OFFSET $' + (params.length + 1);
    params.push(options.offset);
  }

  return await db.select<MediaStatsHistory[]>(sql, params);
}

/**
 * 获取所有平台最新的统计数据
 */
export async function getLatestStatsAllPlatforms(): Promise<MediaStatsHistory[]> {
  const db = await getDb();
  return await db.select<MediaStatsHistory[]>(`
    SELECT m1.* FROM media_stats_history m1
    INNER JOIN (
      SELECT platform, MAX(recorded_time) as max_date
      FROM media_stats_history
      WHERE deleted = 0
      GROUP BY platform
    ) m2 ON m1.platform = m2.platform AND m1.recorded_time = m2.max_date
    WHERE m1.deleted = 0
    ORDER BY m1.followers DESC
  `);
}

/**
 * 获取某平台某日期的统计
 */
export async function getMediaStatsByPlatformAndDate(
  platform: string,
  recordedTime: string
): Promise<MediaStatsHistory | null> {
  const db = await getDb();
  const results = await db.select<MediaStatsHistory[]>(
    'SELECT * FROM media_stats_history WHERE platform = $1 AND recorded_time = $2 AND deleted = 0',
    [platform, recordedTime]
  );
  return results.length > 0 ? results[0] : null;
}

/**
 * 获取统计列表
 */
export async function getMediaStatsHistoryList(options?: {
  platform?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}): Promise<MediaStatsHistory[]> {
  const db = await getDb();
  let sql = 'SELECT * FROM media_stats_history WHERE deleted = 0';
  const params: any[] = [];

  if (options?.platform) {
    sql += ' AND platform = $' + (params.length + 1);
    params.push(options.platform);
  }

  if (options?.startDate) {
    sql += ' AND recorded_time >= $' + (params.length + 1);
    params.push(options.startDate);
  }

  if (options?.endDate) {
    sql += ' AND recorded_time <= $' + (params.length + 1);
    params.push(options.endDate);
  }

  sql += ' ORDER BY recorded_time DESC, platform ASC';

  if (options?.limit) {
    sql += ' LIMIT $' + (params.length + 1);
    params.push(options.limit);
  }

  if (options?.offset) {
    sql += ' OFFSET $' + (params.length + 1);
    params.push(options.offset);
  }

  return await db.select<MediaStatsHistory[]>(sql, params);
}

/**
 * 软删除统计快照
 */
export async function deleteMediaStatsHistory(id: string): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();
  await db.execute(
    'UPDATE media_stats_history SET deleted = 1, delete_time = $1 WHERE id = $2',
    [now, id]
  );
}

/**
 * 获取粉丝总数（所有平台最新数据之和）
 */
export async function getTotalFollowers(): Promise<number> {
  const latestStats = await getLatestStatsAllPlatforms();
  return latestStats.reduce((sum, stat) => sum + (stat.followers || 0), 0);
}

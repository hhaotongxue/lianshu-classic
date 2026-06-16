/**
 * KnowledgeBase 数据库操作层（使用原生 Tauri SQL）
 * 集成文件系统操作
 */

import { generateUUIDv7 } from '@/core/utils/uuid';
import { getCurrentDateTime } from '../../utils/dateUtils';
import { getDb } from './database';

// ============ 类型定义 ============

export interface DbKnowledgeBase {
  id: string;
  cultivate_type: string | null;
  name: string;
  description: string | null;
  cover: string | null;
  knowledge_base_status: string; // 'IN_PROGRESS' | 'COMPLETED' | 'DEPRECATED'
  sort: number;
  frequent: number; // 0=不常用, 1=常用
  create_time: string;
  update_time: string;
  deleted: number; // SQLite boolean: 0 | 1
  delete_time: string | null;
  group_type?: string | null; // 权限类型：PUBLIC, PRIVATE, AUDIENCE
  file_path: string | null; // 文件系统路径
  content_hash: string | null; // 内容Hash，用于检测文件变化
}

export interface KnowledgeBaseInput {
  id?: string;
  cultivateType?: string | null;
  name?: string;
  description?: string | null;
  cover?: string | null;
  knowledgeBaseStatus?: string | null;
  sort?: number | null;
  frequent?: number | null; // 0 or 1
}

// ============ 数据转换工具 ============

/**
 * 生成新增数据的完整记录
 */
export function toInsertData(input: KnowledgeBaseInput): Omit<DbKnowledgeBase, 'id'> & { id: string } {
  const now = getCurrentDateTime();
  return {
    id: input.id || generateUUIDv7(),
    cultivate_type: input.cultivateType ?? null,
    name: input.name || '未命名知识库',
    description: input.description ?? null,
    cover: input.cover ?? null,
    knowledge_base_status: input.knowledgeBaseStatus ?? 'IN_PROGRESS', // 默认IN_PROGRESS
    sort: input.sort ?? 0,
    frequent: input.frequent ?? 1, // 默认1=常用
    create_time: now,
    update_time: now,
    deleted: 0,
    delete_time: null,
  };
}

/**
 * 生成更新数据（只包含需要更新的字段）
 */
export function toUpdateData(input: KnowledgeBaseInput): Record<string, any> {
  const data: Record<string, any> = {
    update_time: getCurrentDateTime(),
  };

  if (input.cultivateType !== undefined) data.cultivate_type = input.cultivateType;
  if (input.name !== undefined) data.name = input.name;
  if (input.description !== undefined) data.description = input.description;
  if (input.cover !== undefined) data.cover = input.cover;
  if (input.knowledgeBaseStatus !== undefined) data.knowledge_base_status = input.knowledgeBaseStatus;
  if (input.sort !== undefined) data.sort = input.sort;
  if (input.frequent !== undefined) data.frequent = input.frequent;

  return data;
}

// ============ 查询操作 ============

/**
 * 获取知识库列表
 */
export async function queryKnowledgeBases(options?: {
  deleted?: boolean | null;
  knowledgeBaseStatus?: string | null;
  frequent?: number | null;
}): Promise<DbKnowledgeBase[]> {
  const db = await getDb();

  const conditions: string[] = [];
  const params: any[] = [];

  if (options?.deleted === true || options?.deleted === false) {
    conditions.push('kb.deleted = ?');
    params.push(options.deleted ? 1 : 0);
  }

  if (options?.knowledgeBaseStatus !== undefined && options?.knowledgeBaseStatus !== null) {
    conditions.push('kb.knowledge_base_status = ?');
    params.push(options.knowledgeBaseStatus);
  }

  if (options?.frequent !== undefined && options?.frequent !== null) {
    conditions.push('kb.frequent = ?');
    params.push(options.frequent);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const sql = `
    SELECT
      kb.*,
      rag.group_type
    FROM knowledge_base kb
    LEFT JOIN resource_audience_group rag
      ON rag.resource_type = 'KNOWLEDGE_BASE'
      AND rag.resource_id = kb.id
      AND rag.deleted = 0
    ${whereClause}
    ORDER BY kb.frequent DESC, kb.sort ASC, kb.create_time DESC
  `;

  const results = await db.select(sql, params) as DbKnowledgeBase[];
  return results;
}

/**
 * 根据 ID 获取知识库
 */
export async function queryKnowledgeBaseById(id: string): Promise<DbKnowledgeBase | null> {
  const db = await getDb();
  const results = await db.select('SELECT * FROM knowledge_base WHERE id = ?', [id]) as DbKnowledgeBase[];
  const result = results[0] || null;
  return result ? result : null;
}

// ============ 写入操作 ============

/**
 * 插入知识库
 */
export async function insertKnowledgeBase(input: KnowledgeBaseInput): Promise<string> {
  const db = await getDb();
  const data = toInsertData(input);

  const columns = Object.keys(data);
  const placeholders = columns.map(() => '?').join(', ');
  const values = Object.values(data);

  // 写入数据库
  await db.execute(
    `INSERT INTO knowledge_base (${columns.join(', ')}) VALUES (${placeholders})`,
    values
  );

  return data.id;
}

/**
 * 更新知识库
 */
export async function updateKnowledgeBase(id: string, input: KnowledgeBaseInput): Promise<void> {
  const db = await getDb();
  const data = toUpdateData(input);

  const setClause = Object.keys(data).map(key => `${key} = ?`).join(', ');
  const values = [...Object.values(data), id];

  // 更新数据库
  await db.execute(`UPDATE knowledge_base SET ${setClause} WHERE id = ?`, values);
}

/**
 * 软删除知识库
 */
export async function deleteKnowledgeBase(id: string): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();

  // 软删除数据库记录
  await db.execute(
    'UPDATE knowledge_base SET deleted = 1, delete_time = ?, update_time = ? WHERE id = ?',
    [now, now, id]
  );
}

/**
 * 切换常用状态
 */
export async function toggleKnowledgeBaseFrequent(id: string, frequent: number): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();
  await db.execute(
    'UPDATE knowledge_base SET frequent = ?, update_time = ? WHERE id = ?',
    [frequent, now, id]
  );
}

/**
 * 批量更新排序
 */
export async function updateKnowledgeBaseSorts(updates: { id: string; sort: number }[]): Promise<void> {
  const db = await getDb();

  // 仅更新排序，不刷新 update_time（排序不算内容变更）
  for (const { id, sort } of updates) {
    await db.execute(
      'UPDATE knowledge_base SET sort = ? WHERE id = ?',
      [sort, id]
    );
  }
}

/**
 * 查询公开的知识库列表
 * 根据 resource_audience_group 表的 group_type = 'PUBLIC' 来判断
 */
export async function queryPublicKnowledgeBases(): Promise<DbKnowledgeBase[]> {
  const db = await getDb();

  const sql = `
    SELECT kb.*
    FROM knowledge_base kb
    INNER JOIN resource_audience_group rag
      ON kb.id = rag.resource_id
      AND rag.resource_type = 'KNOWLEDGE_BASE'
      AND rag.deleted = 0
      AND rag.group_type = 'PUBLIC'
    WHERE kb.deleted = 0
    ORDER BY kb.update_time DESC
  `;

  const results = await db.select(sql) as DbKnowledgeBase[];
  return results;
}

/**
 * 检查知识库是否公开
 */
export async function isKnowledgeBasePublic(knowledgeBaseId: string): Promise<boolean> {
  const db = await getDb();

  const sql = `
    SELECT COUNT(*) as count
    FROM knowledge_base kb
    LEFT JOIN resource_audience_group rag
      ON kb.id = rag.resource_id
      AND rag.resource_type = 'KNOWLEDGE_BASE'
      AND rag.deleted = 0
    WHERE kb.id = ?
      AND kb.deleted = 0
      AND (rag.group_type = 'PUBLIC' OR rag.group_type IS NULL)
  `;

  const results = await db.select(sql, [knowledgeBaseId]) as { count: number }[];
  return results.length > 0 && results[0].count > 0;
}

// ============ Indexer 专用方法 ============

export interface KnowledgeBaseIndexData {
  id: string;
  name: string;
  cultivate_type: string | null;
  description: string | null;
  cover: string | null;
  knowledge_base_status: string;
  sort: number;
  frequent: number;
  create_time: string;
  update_time: string;
  deleted: number;
  delete_time: string | null;
  file_path: string;
  content_hash: string;
}

/**
 * Indexer 专用 upsert：INSERT OR REPLACE 元数据到 DB
 */
export async function upsertKnowledgeBaseForIndex(data: KnowledgeBaseIndexData): Promise<void> {
  const db = await getDb();

  await db.execute(
    `INSERT INTO knowledge_base (id, cultivate_type, name, description, cover, knowledge_base_status, sort, frequent, create_time, update_time, deleted, delete_time, file_path, content_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       cultivate_type = excluded.cultivate_type,
       name = excluded.name,
       description = excluded.description,
       cover = excluded.cover,
       knowledge_base_status = excluded.knowledge_base_status,
       sort = excluded.sort,
       frequent = excluded.frequent,
       create_time = excluded.create_time,
       update_time = excluded.update_time,
       deleted = excluded.deleted,
       delete_time = excluded.delete_time,
       file_path = excluded.file_path,
       content_hash = excluded.content_hash`,
    [
      data.id, data.cultivate_type, data.name, data.description,
      data.cover, data.knowledge_base_status, data.sort, data.frequent,
      data.create_time, data.update_time, data.deleted, data.delete_time,
      data.file_path, data.content_hash
    ]
  );
}

/**
 * Indexer 专用：标记知识库为已删除
 */
export async function markKnowledgeBaseDeletedForIndex(kbId: string): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();
  await db.execute(
    'UPDATE knowledge_base SET deleted = 1, delete_time = ? WHERE id = ?',
    [now, kbId]
  );
}

// ============ 回收站方法 ============

/**
 * 查询已删除的知识库（回收站）
 */
export async function queryDeletedKnowledgeBases(): Promise<DbKnowledgeBase[]> {
  const db = await getDb();
  const results = await db.select(
    'SELECT * FROM knowledge_base WHERE deleted = 1 ORDER BY delete_time DESC'
  ) as DbKnowledgeBase[];
  return results;
}

/**
 * 恢复知识库（从回收站恢复）
 * 只恢复知识库本身，不自动恢复其下被删除的文档
 */
export async function restoreKnowledgeBase(id: string): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();
  await db.execute(
    'UPDATE knowledge_base SET deleted = 0, delete_time = NULL, update_time = ? WHERE id = ?',
    [now, id]
  );
}

/**
 * 彻底删除知识库（物理删除）
 * 会同时删除该知识库下所有文档
 */
export async function permanentlyDeleteKnowledgeBase(id: string): Promise<void> {
  const db = await getDb();
  // 物理删除该知识库下所有文档
  await db.execute('DELETE FROM document WHERE knowledge_base_id = ?', [id]);
  // 删除知识库权限配置
  await db.execute(
    "DELETE FROM resource_audience_group WHERE resource_type = 'KNOWLEDGE_BASE' AND resource_id = ?",
    [id]
  );
  // 物理删除知识库
  await db.execute('DELETE FROM knowledge_base WHERE id = ?', [id]);
}

/**
 * 彻底删除所有已删除的知识库（清空回收站）
 */
export async function permanentlyDeleteAllKnowledgeBases(): Promise<void> {
  const db = await getDb();
  const deleted = await db.select(
    'SELECT id FROM knowledge_base WHERE deleted = 1'
  ) as { id: string }[];

  for (const { id } of deleted) {
    await db.execute('DELETE FROM document WHERE knowledge_base_id = ?', [id]);
    await db.execute(
      "DELETE FROM resource_audience_group WHERE resource_type = 'KNOWLEDGE_BASE' AND resource_id = ?",
      [id]
    );
  }
  await db.execute('DELETE FROM knowledge_base WHERE deleted = 1');
}

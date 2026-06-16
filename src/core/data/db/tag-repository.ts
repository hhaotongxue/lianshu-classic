import Database from '@tauri-apps/plugin-sql';
import { generateUUIDv7 } from '../../utils/uuid';
import { getCurrentDateTime } from '../../utils/dateUtils';
import { getDb } from './database';

// ============ 数据结构定义 ============

export interface DbTag {
  id: string;
  name: string;
  color: string | null;
  tag_type: string | null;
  sort: number | null;
  description: string | null;
  deleted: number;
  delete_time: string | null;
  create_time: string;
  update_time: string;
}

export interface TagInput {
  id?: string;
  name?: string;
  color?: string;
  tagType?: string | null;
  sort?: number | null;
  description?: string;
}

export interface DbTagRelation {
  id: string;
  tag_id: string;
  relation_id: string;
  relation_type: string;
  create_time: string;
  deleted: number; // 0=未删除 1=已删除
  delete_time: string | null;
  update_time: string; // 更新时间
}

// ============ Tag CRUD ============

export async function saveTag(input: TagInput): Promise<string> {
  const db = await getDb();
  const now = getCurrentDateTime();

  if (input.id) {
    // Check if exists
    const exists = await db.select<any[]>('SELECT id FROM tag WHERE id = ?', [input.id]);

    if (exists.length > 0) {
      // Update
      const updates: string[] = [];
      const params: any[] = [];

      updates.push('update_time = ?');
      params.push(now);

      if (input.name !== undefined) { updates.push('name = ?'); params.push(input.name); }
      if (input.color !== undefined) { updates.push('color = ?'); params.push(input.color); }
      if (input.tagType !== undefined) { updates.push('tag_type = ?'); params.push(input.tagType); }
      if (input.sort !== undefined) { updates.push('sort = ?'); params.push(input.sort); }
      if (input.description !== undefined) { updates.push('description = ?'); params.push(input.description); }

      params.push(input.id);

      await db.execute(
        `UPDATE tag SET ${updates.join(', ')} WHERE id = ?`,
        params
      );
      return input.id;
    }
  }

  // Insert
  const id = input.id || generateUUIDv7();
  await db.execute(
    `INSERT INTO tag (
      id, name, color, tag_type, sort, description,
      deleted, create_time, update_time
    ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    [
      id,
      input.name || '',
      input.color || null,
      input.tagType || 'GLOBAL',
      input.sort || 0,
      input.description || null,
      now,
      now
    ]
  );
  return id;
}

export async function deleteTag(id: string): Promise<boolean> {
  const db = await getDb();
  const now = getCurrentDateTime();
  await db.execute(
    'UPDATE tag SET deleted = 1, delete_time = ?, update_time = ? WHERE id = ?',
    [now, now, id]
  );
  await db.execute(
    'UPDATE tag_relation SET deleted = 1, delete_time = ?, update_time = ? WHERE tag_id = ? AND deleted = 0',
    [now, now, id]
  );
  return true;
}

export async function getTagById(id: string): Promise<DbTag | null> {
  const db = await getDb();
  const results = await db.select<DbTag[]>('SELECT * FROM tag WHERE id = ? AND deleted = 0', [id]);
  return results.length > 0 ? results[0] : null;
}

export async function getTagList(query?: { tagType?: string | null }): Promise<DbTag[]> {
  const db = await getDb();
  let sql = 'SELECT * FROM tag WHERE deleted = 0';
  const params: any[] = [];

  if (query?.tagType !== undefined && query.tagType !== null) {
    sql += ' AND tag_type = ?';
    params.push(query.tagType);
  }

  sql += ' ORDER BY sort ASC, create_time DESC';

  const results = await db.select<DbTag[]>(sql, params);
  return results;
}

// ============ Tag Relations ============

export async function addRelationTag(relationType: string, relationId: string, tagId: string): Promise<boolean> {
  const db = await getDb();

  // Check if an active (non-deleted) relation already exists
  const active = await db.select<any[]>(
    'SELECT id FROM tag_relation WHERE tag_id = ? AND relation_id = ? AND relation_type = ? AND deleted = 0',
    [tagId, relationId, relationType]
  );

  if (active.length > 0) return true;

  const now = getCurrentDateTime();

  // If a soft-deleted record exists, restore it instead of inserting a new one
  const deleted = await db.select<any[]>(
    'SELECT id FROM tag_relation WHERE tag_id = ? AND relation_id = ? AND relation_type = ? AND deleted = 1',
    [tagId, relationId, relationType]
  );

  if (deleted.length > 0) {
    await db.execute(
      'UPDATE tag_relation SET deleted = 0, delete_time = NULL, update_time = ? WHERE id = ?',
      [now, deleted[0].id]
    );
    return true;
  }

  const id = generateUUIDv7();

  await db.execute(
    'INSERT INTO tag_relation (id, tag_id, relation_id, relation_type, create_time, update_time, deleted) VALUES (?, ?, ?, ?, ?, ?, 0)',
    [id, tagId, relationId, relationType, now, now]
  );

  return true;
}

export async function removeRelationTag(relationType: string, relationId: string, tagId: string): Promise<boolean> {
  const db = await getDb();
  const now = getCurrentDateTime();

  // 逻辑删除：设置 deleted = 1, delete_time, update_time
  await db.execute(
    'UPDATE tag_relation SET deleted = 1, delete_time = ?, update_time = ? WHERE tag_id = ? AND relation_id = ? AND relation_type = ?',
    [now, now, tagId, relationId, relationType]
  );
  return true;
}

export async function getRelationTags(relationType: string, relationId: string): Promise<DbTag[]> {
  const db = await getDb();
  const sql = `
    SELECT t.*
    FROM tag t
    JOIN tag_relation tr ON t.id = tr.tag_id
    WHERE tr.relation_id = ? AND tr.relation_type = ? AND t.deleted = 0 AND tr.deleted = 0
    ORDER BY t.sort ASC
  `;
  const results = await db.select<DbTag[]>(sql, [relationId, relationType]);
  return results;
}

// 获取某个标签关联的所有内容（简单实现：分别查三张表）
// 注意：这可能效率不高，而且需要其他Repository的配合来获取Entity详情
// 这里我们只返回ID列表，或者简单的JOIN查询，但因为跨表，可能需要手动聚合
export async function getTagContent(tagId: string): Promise<{
  flashIds: string[],
  knowledgeBaseIds: string[],
  documentIds: string[],
  materialFileIds: string[]
}> {
  const db = await getDb();
  const relations = await db.select<DbTagRelation[]>(
    'SELECT * FROM tag_relation WHERE tag_id = ? AND deleted = 0',
    [tagId]
  );

  const flashIds = relations.filter(r => r.relation_type === 'FLASH').map(r => r.relation_id);
  const knowledgeBaseIds = relations.filter(r => r.relation_type === 'KNOWLEDGE_BASE').map(r => r.relation_id);
  const documentIds = relations.filter(r => r.relation_type === 'DOCUMENT').map(r => r.relation_id);
  const materialFileIds = relations.filter(r => r.relation_type === 'MATERIAL_FILE').map(r => r.relation_id);

  return { flashIds, knowledgeBaseIds, documentIds, materialFileIds };
}

// ============ 回收站方法 ============

/**
 * 查询已删除的标签（回收站）
 */
export async function queryDeletedTags(): Promise<DbTag[]> {
  const db = await getDb();
  const results = await db.select<DbTag[]>(
    'SELECT * FROM tag WHERE deleted = 1 ORDER BY delete_time DESC'
  );
  return results;
}

/**
 * 恢复标签（从回收站恢复）
 * 同时恢复该标签关联的 tag_relation
 */
export async function restoreTag(id: string): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();
  // 恢复标签
  await db.execute(
    'UPDATE tag SET deleted = 0, delete_time = NULL, update_time = ? WHERE id = ?',
    [now, id]
  );
  // 恢复关联关系
  await db.execute(
    'UPDATE tag_relation SET deleted = 0, delete_time = NULL, update_time = ? WHERE tag_id = ? AND deleted = 1',
    [now, id]
  );
}

/**
 * 彻底删除标签（物理删除）
 */
export async function permanentlyDeleteTag(id: string): Promise<void> {
  const db = await getDb();
  // 物理删除关联关系
  await db.execute('DELETE FROM tag_relation WHERE tag_id = ?', [id]);
  // 物理删除标签
  await db.execute('DELETE FROM tag WHERE id = ?', [id]);
}

/**
 * 彻底删除所有已删除的标签（清空回收站）
 */
export async function permanentlyDeleteAllTags(): Promise<void> {
  const db = await getDb();
  const deleted = await db.select<{ id: string }[]>(
    'SELECT id FROM tag WHERE deleted = 1'
  );

  for (const { id } of deleted) {
    await db.execute('DELETE FROM tag_relation WHERE tag_id = ?', [id]);
  }
  await db.execute('DELETE FROM tag WHERE deleted = 1');
}

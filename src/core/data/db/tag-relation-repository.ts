import { getDb } from './index';
import { generateUUIDv7 } from '../../utils/uuid';
import { getCurrentDateTime } from '../../utils/dateUtils';

export interface TagRelation {
  id: string;
  tag_id: string;
  relation_type: string;
  relation_id: string;
  create_time: string;
}

/**
 * 初始化标签关系表
 */
export async function initTagRelationDb() {
  const db = await getDb();
  await db.execute(`
    CREATE TABLE IF NOT EXISTS tag_relation (
      id VARCHAR(32) NOT NULL PRIMARY KEY,
      tag_id VARCHAR(32) NOT NULL,
      relation_type VARCHAR(50) NOT NULL,
      relation_id VARCHAR(64) NOT NULL,
      create_time DATETIME NOT NULL
    )
  `);
}

/**
 * 插入标签关系
 */
export async function insertTagRelation(relation: Partial<TagRelation>) {
  const db = await getDb();
  const now = getCurrentDateTime();

  return await db.execute(
    `INSERT INTO tag_relation (
      id, tag_id, relation_type, relation_id, create_time
    ) VALUES ($1, $2, $3, $4, $5)`,
    [
      relation.id,
      relation.tag_id,
      relation.relation_type,
      relation.relation_id,
      relation.create_time ?? now,
    ]
  );
}

/**
 * 获取标签关系列表
 */
export async function getTagRelations(options?: {
  tag_id?: string;
  relation_type?: string;
  relation_id?: string;
}) {
  const db = await getDb();
  let sql = 'SELECT * FROM tag_relation WHERE 1=1';
  const params: any[] = [];

  if (options?.tag_id) {
    sql += ' AND tag_id = $' + (params.length + 1);
    params.push(options.tag_id);
  }

  if (options?.relation_type) {
    sql += ' AND relation_type = $' + (params.length + 1);
    params.push(options.relation_type);
  }

  if (options?.relation_id) {
    sql += ' AND relation_id = $' + (params.length + 1);
    params.push(options.relation_id);
  }

  sql += ' ORDER BY create_time DESC';

  return await db.select<TagRelation[]>(sql, params);
}

/**
 * 根据资源获取标签关系
 */
export async function getTagRelationsByResource(relationType: string, relationId: string) {
  const db = await getDb();
  return await db.select<TagRelation[]>(
    'SELECT * FROM tag_relation WHERE relation_type = $1 AND relation_id = $2',
    [relationType, relationId]
  );
}

/**
 * 根据标签获取资源
 */
export async function getResourcesByTag(tagId: string, resourceType?: string) {
  const db = await getDb();
  let sql = 'SELECT * FROM tag_relation WHERE tag_id = $1';
  const params: any[] = [tagId];

  if (resourceType) {
    sql += ' AND relation_type = $2';
    params.push(resourceType);
  }

  return await db.select<TagRelation[]>(sql, params);
}

/**
 * 删除标签关系
 */
export async function deleteTagRelation(id: string) {
  const db = await getDb();
  return await db.execute('DELETE FROM tag_relation WHERE id = $1', [id]);
}

/**
 * 删除资源的所有标签关系
 */
export async function deleteTagRelationsByResource(relationType: string, relationId: string) {
  const db = await getDb();
  return await db.execute(
    'DELETE FROM tag_relation WHERE relation_type = $1 AND relation_id = $2',
    [relationType, relationId]
  );
}

/**
 * 删除标签的所有关系
 */
export async function deleteTagRelationsByTag(tagId: string) {
  const db = await getDb();
  return await db.execute('DELETE FROM tag_relation WHERE tag_id = $1', [tagId]);
}

/**
 * 批量插入标签关系
 */
export async function insertTagRelations(relations: Partial<TagRelation>[]) {
  const promises = relations.map((relation) => insertTagRelation(relation));
  return await Promise.all(promises);
}

/**
 * 为资源设置标签（先删除旧的，再添加新的）
 */
export async function setResourceTags(
  relationType: string,
  relationId: string,
  tagIds: string[]
) {
  // 先删除旧的标签关系
  await deleteTagRelationsByResource(relationType, relationId);

  // 添加新的标签关系
  const relations = tagIds.map((tagId) => ({
    id: generateUUIDv7(), // 使用标准 UUID v7
    tag_id: tagId,
    relation_type: relationType,
    relation_id: relationId,
  }));

  return await insertTagRelations(relations);
}

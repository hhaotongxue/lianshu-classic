import { getDb } from './index';
import { getCurrentDateTime } from '../../utils/dateUtils';
import { generateUUIDv7 } from '../../utils/uuid';

export interface ResourceAudienceGroup {
  id: string;
  resource_type: string;
  resource_id: string;
  group_type: string;
  group_value?: string;
  recommend: number;
  create_time: string;
  update_time: string;
  deleted: number;
  delete_time?: string;
}

/**
 * 初始化资源受众组表
 */
export async function initResourceAudienceGroupDb() {
  const db = await getDb();
  await db.execute(`
    CREATE TABLE IF NOT EXISTS resource_audience_group (
      id VARCHAR(32) NOT NULL PRIMARY KEY,
      resource_type VARCHAR(50) NOT NULL,
      resource_id VARCHAR(32) NOT NULL,
      group_type VARCHAR(20) NOT NULL,
      group_value VARCHAR(100),
      recommend INTEGER DEFAULT 0 NOT NULL,
      create_time DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
      update_time DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT
    )
  `);
}

/**
 * 插入资源受众组
 */
export async function insertResourceAudienceGroup(group: Partial<ResourceAudienceGroup>) {
  const db = await getDb();
  const now = getCurrentDateTime();

  return await db.execute(
    `INSERT INTO resource_audience_group (
      id, resource_type, resource_id, group_type, group_value, recommend, create_time,
      deleted, delete_time
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      group.id,
      group.resource_type,
      group.resource_id,
      group.group_type,
      group.group_value,
      group.recommend ?? 0,
      group.create_time ?? now,
      group.deleted ?? 0,
      group.delete_time ?? null,
    ]
  );
}

/**
 * 获取资源受众组列表
 */
export async function getResourceAudienceGroups(options?: {
  resource_type?: string;
  resource_id?: string;
  group_type?: string;
  recommend?: number;
}) {
  const db = await getDb();
  let sql = 'SELECT * FROM resource_audience_group WHERE deleted = 0';
  const params: any[] = [];

  if (options?.resource_type) {
    sql += ' AND resource_type = $' + (params.length + 1);
    params.push(options.resource_type);
  }

  if (options?.resource_id) {
    sql += ' AND resource_id = $' + (params.length + 1);
    params.push(options.resource_id);
  }

  if (options?.group_type) {
    sql += ' AND group_type = $' + (params.length + 1);
    params.push(options.group_type);
  }

  if (options?.recommend !== undefined) {
    sql += ' AND recommend = $' + (params.length + 1);
    params.push(options.recommend);
  }

  sql += ' ORDER BY recommend DESC, create_time DESC';

  return await db.select<ResourceAudienceGroup[]>(sql, params);
}

/**
 * 根据资源获取受众组
 */
export async function getResourceAudienceGroupsByResource(
  resourceType: string,
  resourceId: string
) {
  const db = await getDb();
  return await db.select<ResourceAudienceGroup[]>(
    'SELECT * FROM resource_audience_group WHERE resource_type = $1 AND resource_id = $2 AND deleted = 0',
    [resourceType, resourceId]
  );
}

/**
 * 更新推荐状态
 */
export async function updateResourceAudienceGroupRecommend(id: string, recommend: number) {
  const db = await getDb();
  const now = getCurrentDateTime();

  return await db.execute(
    'UPDATE resource_audience_group SET recommend = $1, update_time = $2 WHERE id = $3',
    [recommend, now, id]
  );
}

/**
 * 删除资源受众组
 */
export async function deleteResourceAudienceGroup(id: string) {
  const db = await getDb();
  return await db.execute('DELETE FROM resource_audience_group WHERE id = $1', [id]);
}

/**
 * 逻辑删除资源的所有受众组
 */
export async function softDeleteResourceAudienceGroupsByResource(
  resourceType: string,
  resourceId: string
) {
  const db = await getDb();
  const now = getCurrentDateTime();

  console.log('🗑️ 逻辑删除受众组:', { resourceType, resourceId, now });

  const result = await db.execute(
    'UPDATE resource_audience_group SET deleted = 1, delete_time = $1, update_time = $2 WHERE resource_type = $3 AND resource_id = $4 AND deleted = 0',
    [now, now, resourceType, resourceId]
  );

  console.log('✅ 逻辑删除结果:', result);

  return result;
}

/**
 * 删除资源的所有受众组（物理删除，保留用于兼容）
 */
export async function deleteResourceAudienceGroupsByResource(
  resourceType: string,
  resourceId: string
) {
  const db = await getDb();
  return await db.execute(
    'DELETE FROM resource_audience_group WHERE resource_type = $1 AND resource_id = $2',
    [resourceType, resourceId]
  );
}

/**
 * 更新或插入资源受众组（用于切换可见性类型）
 */
export async function upsertResourceAudienceGroup(
  resourceType: string,
  resourceId: string,
  groupType: string
) {
  const db = await getDb();
  const now = getCurrentDateTime();

  console.log('🔄 更新或插入受众组:', { resourceType, resourceId, groupType });

  // 先查询是否已存在
  const existing = await db.select<ResourceAudienceGroup[]>(
    'SELECT * FROM resource_audience_group WHERE resource_type = $1 AND resource_id = $2 AND deleted = 0 LIMIT 1',
    [resourceType, resourceId]
  );

  if (existing && existing.length > 0) {
    // 存在则更新
    console.log('✏️ 更新现有记录');
    await db.execute(
      'UPDATE resource_audience_group SET group_type = $1, update_time = $2 WHERE resource_type = $3 AND resource_id = $4 AND deleted = 0',
      [groupType, now, resourceType, resourceId]
    );
  } else {
    // 不存在则插入
    console.log('➕ 插入新记录');
    const id = generateUUIDv7();
    await db.execute(
      `INSERT INTO resource_audience_group (
        id, resource_type, resource_id, group_type, group_value, recommend, create_time,
        deleted, delete_time, update_time
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [id, resourceType, resourceId, groupType, null, 0, now, 0, null, now]
    );
  }

  console.log('✅ 受众组更新完成');
}

/**
 * 批量插入资源受众组
 */
export async function insertResourceAudienceGroups(groups: Partial<ResourceAudienceGroup>[]) {
  const promises = groups.map((group) => insertResourceAudienceGroup(group));
  return await Promise.all(promises);
}

/**
 * 批量逻辑删除知识库下所有文档的权限记录
 */
export async function softDeleteDocumentAudienceByKnowledgeBase(knowledgeBaseId: string) {
  const db = await getDb();
  const now = getCurrentDateTime();

  console.log('🗑️ 批量逻辑删除知识库下所有文档的权限记录:', knowledgeBaseId);

  const result = await db.execute(
    `UPDATE resource_audience_group
     SET deleted = 1, delete_time = $1, update_time = $2
     WHERE resource_type = 'DOCUMENT'
       AND deleted = 0
       AND resource_id IN (
         SELECT id FROM document WHERE knowledge_base_id = $3 AND deleted = 0
       )`,
    [now, now, knowledgeBaseId]
  );

  console.log('✅ 批量逻辑删除结果:', result);
  return result;
}

/**
 * 批量更新或插入知识库下所有文档的权限记录
 */
export async function batchUpsertDocumentAudienceByKnowledgeBase(
  knowledgeBaseId: string,
  groupType: string
) {
  const db = await getDb();
  const now = getCurrentDateTime();

  console.log('🔄 批量更新知识库下所有文档的权限:', { knowledgeBaseId, groupType });

  // 1. 查询该知识库下所有未删除的文档
  const documents = await db.select<{ id: string }[]>(
    'SELECT id FROM document WHERE knowledge_base_id = $1 AND deleted = 0',
    [knowledgeBaseId]
  );

  console.log(`📄 找到 ${documents.length} 个文档需要更新权限`);

  // 2. 对每个文档执行 upsert
  for (const doc of documents) {
    await upsertResourceAudienceGroup('DOCUMENT', doc.id, groupType);
  }

  console.log('✅ 批量更新完成');
}

/**
 * 获取资源的权限记录（单条）
 */
export async function getResourceAudienceGroup(
  resourceType: string,
  resourceId: string
): Promise<ResourceAudienceGroup | null> {
  const db = await getDb();
  const results = await db.select<ResourceAudienceGroup[]>(
    'SELECT * FROM resource_audience_group WHERE resource_type = $1 AND resource_id = $2 AND deleted = 0 LIMIT 1',
    [resourceType, resourceId]
  );
  return results.length > 0 ? results[0] : null;
}


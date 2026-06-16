/**
 * Document 数据库操作层（使用原生 Tauri SQL）
 * 集成文件系统操作
 */

import Database from '@tauri-apps/plugin-sql';
import { generateUUIDv7 } from '@/core/utils/uuid';
import { getCurrentDateTime } from '../../utils/dateUtils';
import { getDb } from './database';
import { queryKnowledgeBaseById } from './knowledge-base-repository';
import { upsertDocumentFts, removeDocumentFts } from './search-repository';

// ============ 类型定义 ============

export interface DbDocument {
  id: string;
  cultivate_type: string | null;
  knowledge_base_id: string; // 对应后端 bookId / knowledgeBaseId
  parent_id: string | null;
  title: string;
  cover: string | null;
  summary: string | null;
  content: string | null;
  content_json: string | null;
  content_md: string | null;
  word_count: number;
  document_status: string; // 'IN_PROGRESS' | 'COMPLETED' | 'DEPRECATED'
  sort: number;
  inherit_parent: number; // 0 | 1
  deleted: number; // 0 | 1
  delete_time: string | null;
  create_time: string;
  update_time: string;
  file_path: string | null; // 文件系统路径（相对于workspace根目录）
  content_hash: string | null; // 内容Hash，用于检测文件变化
}

export interface DocumentInput {
  id?: string;
  cultivateType?: string | null;
  knowledgeBaseId?: string;
  parentId?: string | null;
  title?: string;
  cover?: string | null;
  summary?: string | null;
  content?: string | null;
  contentJson?: any; // JSON Object
  contentMd?: string | null;
  wordCount?: number | null;
  documentStatus?: string | null;
  sort?: number | null;
  inheritParent?: boolean | null;
}

// ============ 数据转换工具 ============

export function toInsertData(input: DocumentInput): Omit<DbDocument, 'id'> & { id: string } {
  const now = getCurrentDateTime();
  return {
    id: input.id || generateUUIDv7(),
    cultivate_type: input.cultivateType ?? null,
    knowledge_base_id: input.knowledgeBaseId || '', // 映射 input.knowledgeBaseId -> db.knowledge_base_id
    parent_id: input.parentId || null,
    title: input.title || '未命名文档',
    cover: input.cover ?? null,
    summary: input.summary ?? null,
    content: input.content ?? null,
    content_json: input.contentJson ? JSON.stringify(input.contentJson) : null,
    content_md: input.contentMd ?? null,
    word_count: input.wordCount ?? 0,
    document_status: input.documentStatus ?? 'IN_PROGRESS', // 默认进行中
    sort: input.sort ?? 0,
    inherit_parent: input.inheritParent ? 1 : 0,
    deleted: 0,
    delete_time: null,
    create_time: now,
    update_time: now,
  };
}

export function toUpdateData(input: DocumentInput): Record<string, any> {
  const data: Record<string, any> = {
    update_time: getCurrentDateTime(),
  };

  if (input.cultivateType !== undefined) data.cultivate_type = input.cultivateType;
  if (input.knowledgeBaseId !== undefined) data.knowledge_base_id = input.knowledgeBaseId;
  if (input.parentId !== undefined) data.parent_id = input.parentId;
  if (input.title !== undefined) data.title = input.title;
  if (input.cover !== undefined) data.cover = input.cover;
  if (input.summary !== undefined) data.summary = input.summary;
  if (input.content !== undefined) data.content = input.content;
  if (input.contentJson !== undefined) {
    data.content_json = input.contentJson ? JSON.stringify(input.contentJson) : null;
  }
  if (input.contentMd !== undefined) data.content_md = input.contentMd;
  if (input.wordCount !== undefined) data.word_count = input.wordCount;
  if (input.documentStatus !== undefined) data.document_status = input.documentStatus;
  if (input.sort !== undefined) data.sort = input.sort;
  if (input.inheritParent !== undefined) data.inherit_parent = input.inheritParent ? 1 : 0;

  return data;
}

// ============ 查询操作 ============

export async function queryDocuments(options?: {
  knowledgeBaseId?: string; // 对应 knowledge_base_id
  parentId?: string | null;
  deleted?: boolean | null;
}): Promise<DbDocument[]> {
  const db = await getDb();

  const conditions: string[] = [];
  const params: any[] = [];

  if (options?.knowledgeBaseId) {
    conditions.push('knowledge_base_id = ?');
    params.push(options.knowledgeBaseId);
  }

  if (options?.parentId !== undefined) {
    if (options.parentId === null) {
      conditions.push('parent_id IS NULL');
    } else {
      conditions.push('parent_id = ?');
      params.push(options.parentId);
    }
  }

  if (options?.deleted === true || options?.deleted === false) {
    conditions.push('deleted = ?');
    params.push(options.deleted ? 1 : 0);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const sql = `
    SELECT * FROM document 
    ${whereClause}
    ORDER BY sort ASC, create_time DESC
  `;

  const results = await db.select(sql, params) as DbDocument[];
  return results;
}

export async function queryDocumentById(id: string): Promise<DbDocument | null> {
  const db = await getDb();
  const results = await db.select('SELECT * FROM document WHERE id = ?', [id]) as DbDocument[];
  const result = results[0] || null;
  return result ? result : null;
}

// ============ 写入操作 ============

export async function insertDocument(input: DocumentInput): Promise<string> {
  const db = await getDb();
  const data = toInsertData(input);

  const columns = Object.keys(data);
  const placeholders = columns.map(() => '?').join(', ');
  const values = Object.values(data);

  // 写入数据库
  await db.execute(
    `INSERT INTO document (${columns.join(', ')}) VALUES (${placeholders})`,
    values
  );

  // 同步 FTS 索引
  await upsertDocumentFts(data.id, data.knowledge_base_id, data.title, data.content_md);

  return data.id;
}

export async function updateDocument(id: string, input: DocumentInput): Promise<void> {
  const db = await getDb();
  const data = toUpdateData(input);

  const setClause = Object.keys(data).map(key => `${key} = ?`).join(', ');
  const values = [...Object.values(data), id];

  // 更新数据库
  await db.execute(`UPDATE document SET ${setClause} WHERE id = ?`, values);

  // 同步 FTS 索引（仅当内容相关字段变化时）
  if (input.title !== undefined || input.contentMd !== undefined || input.knowledgeBaseId !== undefined) {
    const updated = await queryDocumentById(id);
    if (updated && !updated.deleted) {
      await upsertDocumentFts(id, updated.knowledge_base_id, updated.title, updated.content_md);
    }
  }
}

export async function deleteDocument(id: string): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();

  // 软删除数据库记录
  await db.execute(
    'UPDATE document SET deleted = 1, delete_time = ?, update_time = ? WHERE id = ?',
    [now, now, id]
  );

  // 从 FTS 索引中移除
  await removeDocumentFts(id);
}


/**
 * 更新文档的排序和父级（拖拽树形重排专用），不刷新 update_time
 */
export async function updateDocumentSortAndParent(
  id: string,
  sort: number | null,
  parentId: string | null
): Promise<void> {
  const db = await getDb();
  await db.execute(
    'UPDATE document SET sort = ?, parent_id = ? WHERE id = ?',
    [sort, parentId, id]
  );
}

/**
 * 递归查询当前文档及其所有子文档（构建树形结构）
 */
export async function queryDocumentWithChildren(documentId: string): Promise<DbDocument | null> {
  const db = await getDb();

  // 查询当前文档
  const currentDoc = await queryDocumentById(documentId);
  if (!currentDoc) return null;

  // 递归查询子文档
  const buildTree = async (doc: DbDocument): Promise<DbDocument & { children?: DbDocument[] }> => {
    // 查询直接子文档
    const children = await db.select(
      'SELECT * FROM document WHERE parent_id = ? AND deleted = 0 ORDER BY sort ASC, create_time DESC',
      [doc.id]
    ) as DbDocument[];

    // 递归构建子文档树
    const childrenWithSubChildren = await Promise.all(
      children.map(child => buildTree(child))
    );

    return {
      ...doc,
      children: childrenWithSubChildren.length > 0 ? childrenWithSubChildren : undefined
    };
  };

  return await buildTree(currentDoc);
}

/**
 * 查询公开的文档列表（根据知识库ID）
 * 新逻辑：直接查询 resource_audience_group 表中 group_type = 'PUBLIC' 的文档
 */
export async function queryPublicDocuments(knowledgeBaseId: string): Promise<DbDocument[]> {
  const db = await getDb();

  const sql = `
    SELECT d.*
    FROM document d
    INNER JOIN resource_audience_group rag
      ON d.id = rag.resource_id
      AND rag.resource_type = 'DOCUMENT'
      AND rag.deleted = 0
      AND rag.group_type = 'PUBLIC'
    WHERE d.knowledge_base_id = ?
      AND d.deleted = 0
    ORDER BY d.update_time DESC
  `;

  const results = await db.select(sql, [knowledgeBaseId]) as DbDocument[];
  return results;
}

/**
 * 查询所有公开的文档列表（不限知识库）
 * 新逻辑：直接查询 resource_audience_group 表中 group_type = 'PUBLIC' 的文档
 */
export async function queryAllPublicDocuments(): Promise<DbDocument[]> {
  const db = await getDb();

  const sql = `
    SELECT d.*
    FROM document d
    INNER JOIN resource_audience_group rag
      ON d.id = rag.resource_id
      AND rag.resource_type = 'DOCUMENT'
      AND rag.deleted = 0
      AND rag.group_type = 'PUBLIC'
    WHERE d.deleted = 0
    ORDER BY d.update_time DESC
  `;

  const results = await db.select(sql) as DbDocument[];
  return results;
}

/**
 * 检查文档是否公开
 * 新逻辑：直接查询 resource_audience_group 表
 */
export async function isDocumentPublic(documentId: string): Promise<boolean> {
  const db = await getDb();

  const sql = `
    SELECT COUNT(*) as count
    FROM document d
    INNER JOIN resource_audience_group rag
      ON d.id = rag.resource_id
      AND rag.resource_type = 'DOCUMENT'
      AND rag.deleted = 0
      AND rag.group_type = 'PUBLIC'
    WHERE d.id = ?
      AND d.deleted = 0
  `;

  const results = await db.select(sql, [documentId]) as { count: number }[];
  return results.length > 0 && results[0].count > 0;
}

// ============ Indexer 专用方法 ============

export interface DocumentIndexData {
  id: string;
  knowledge_base_id: string;
  cultivate_type: string | null;
  parent_id: string | null;
  title: string;
  cover: string | null;
  summary: string | null;
  word_count: number;
  document_status: string;
  sort: number;
  inherit_parent: number;
  deleted: number;
  delete_time: string | null;
  create_time: string;
  update_time: string;
  file_path: string;
  content_hash: string;
  content_md?: string | null;
}

/**
 * Indexer 专用 upsert：INSERT OR REPLACE 元数据 + content_md 到 DB
 */
export async function upsertDocumentForIndex(data: DocumentIndexData): Promise<void> {
  const db = await getDb();

  await db.execute(
    `INSERT INTO document (id, knowledge_base_id, cultivate_type, parent_id, title, cover, summary, word_count, document_status, sort, inherit_parent, deleted, delete_time, create_time, update_time, file_path, content_hash, content_md)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       knowledge_base_id = excluded.knowledge_base_id,
       cultivate_type = excluded.cultivate_type,
       parent_id = excluded.parent_id,
       title = excluded.title,
       cover = excluded.cover,
       summary = excluded.summary,
       word_count = excluded.word_count,
       document_status = excluded.document_status,
       sort = excluded.sort,
       inherit_parent = excluded.inherit_parent,
       deleted = excluded.deleted,
       delete_time = excluded.delete_time,
       create_time = excluded.create_time,
       update_time = excluded.update_time,
       file_path = excluded.file_path,
       content_hash = excluded.content_hash,
       content_md = excluded.content_md`,
    [
      data.id, data.knowledge_base_id, data.cultivate_type, data.parent_id,
      data.title, data.cover, data.summary, data.word_count,
      data.document_status, data.sort, data.inherit_parent,
      data.deleted, data.delete_time, data.create_time, data.update_time,
      data.file_path, data.content_hash, data.content_md ?? null
    ]
  );
}

/**
 * Indexer 专用：标记文档为已删除
 */
export async function markDocumentDeletedForIndex(docId: string): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();
  await db.execute(
    'UPDATE document SET deleted = 1, delete_time = ? WHERE id = ?',
    [now, docId]
  );
}

// ============ 回收站方法 ============

/**
 * 查询已删除的文档（回收站），JOIN knowledge_base 获取归属知识库名
 */
export async function queryDeletedDocuments(): Promise<(DbDocument & { knowledge_base_name?: string })[]> {
  const db = await getDb();
  const results = await db.select(
    `SELECT d.*, kb.name as knowledge_base_name
     FROM document d
     LEFT JOIN knowledge_base kb ON d.knowledge_base_id = kb.id
     WHERE d.deleted = 1
     ORDER BY d.delete_time DESC`
  ) as (DbDocument & { knowledge_base_name?: string })[];
  return results;
}

/**
 * 恢复文档（从回收站恢复）
 */
export async function restoreDocument(id: string): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();
  await db.execute(
    'UPDATE document SET deleted = 0, delete_time = NULL, update_time = ? WHERE id = ?',
    [now, id]
  );

  // 重建 FTS 索引
  const doc = await queryDocumentById(id);
  if (doc) {
    await upsertDocumentFts(id, doc.knowledge_base_id, doc.title, doc.content_md);
  }
}

/**
 * 彻底删除文档（物理删除）
 */
export async function permanentlyDeleteDocument(id: string): Promise<void> {
  const db = await getDb();
  // 删除关联的反向链接
  await db.execute('DELETE FROM document_backlink WHERE source_id = ? OR target_id = ?', [id, id]);
  // 从 FTS 中移除
  await removeDocumentFts(id);
  // 物理删除文档
  await db.execute('DELETE FROM document WHERE id = ?', [id]);
}

/**
 * 彻底删除所有已删除的文档（清空回收站）
 */
export async function permanentlyDeleteAllDocuments(): Promise<void> {
  const db = await getDb();
  const deleted = await db.select(
    'SELECT id FROM document WHERE deleted = 1'
  ) as { id: string }[];

  for (const { id } of deleted) {
    await db.execute('DELETE FROM document_backlink WHERE source_id = ? OR target_id = ?', [id, id]);
    await removeDocumentFts(id);
  }
  await db.execute('DELETE FROM document WHERE deleted = 1');
}

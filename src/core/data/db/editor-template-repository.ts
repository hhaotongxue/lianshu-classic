/**
 * 编辑器模板 Repository
 * 存储用户保存的编辑器内容模板
 */
import { generateUUIDv7 } from '../../utils/uuid';
import { getCurrentDateTime } from '../../utils/dateUtils';
import { getDb } from './database';

// ============ 数据结构定义 ============

export interface DbEditorTemplate {
  id: string;
  title: string;
  content_json: string;
  deleted: number;
  delete_time: string | null;
  create_time: string;
  update_time: string;
}

export interface EditorTemplateInput {
  id?: string;
  title: string;
  contentJson: any;
}

// ============ Helper Functions ============

function toEditorTemplate(row: DbEditorTemplate) {
  return {
    id: row.id,
    title: row.title,
    contentJson: JSON.parse(row.content_json),
    createTime: row.create_time,
    updateTime: row.update_time,
  };
}

// ============ CRUD ============

export async function getTemplateList() {
  const db = await getDb();
  const results = await db.select<DbEditorTemplate[]>(
    `SELECT * FROM editor_template WHERE deleted = 0 ORDER BY create_time DESC`
  );
  return results.map(toEditorTemplate);
}

export async function getTemplateById(id: string) {
  const db = await getDb();
  const results = await db.select<DbEditorTemplate[]>(
    `SELECT * FROM editor_template WHERE id = ? AND deleted = 0`,
    [id]
  );
  return results.length > 0 ? toEditorTemplate(results[0]) : null;
}

export async function createTemplate(input: EditorTemplateInput) {
  const db = await getDb();
  const now = getCurrentDateTime();
  const id = input.id || generateUUIDv7();

  await db.execute(
    `INSERT INTO editor_template (id, title, content_json, deleted, create_time, update_time)
     VALUES (?, ?, ?, 0, ?, ?)`,
    [id, input.title, JSON.stringify(input.contentJson), now, now]
  );

  return getTemplateById(id);
}

export async function updateTemplate(id: string, title: string, contentJson: any) {
  const db = await getDb();
  const now = getCurrentDateTime();

  await db.execute(
    `UPDATE editor_template SET title = ?, content_json = ?, update_time = ? WHERE id = ?`,
    [title, JSON.stringify(contentJson), now, id]
  );

  return getTemplateById(id);
}

export async function deleteTemplate(id: string) {
  const db = await getDb();
  const now = getCurrentDateTime();
  await db.execute(
    `UPDATE editor_template SET deleted = 1, delete_time = ? WHERE id = ?`,
    [now, id]
  );
}

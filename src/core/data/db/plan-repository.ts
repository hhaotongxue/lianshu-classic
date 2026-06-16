import Database from '@tauri-apps/plugin-sql';
import { generateUUIDv7 } from '../../utils/uuid';
import { getCurrentDateTime } from '../../utils/dateUtils';
import { getDb } from './database';

// ============ 数据结构定义 ============

export interface DbPlan {
  id: string;
  cultivate_type: string | null;
  title: string | null;
  content: string | null;
  content_json: string | null;
  done: number;
  sort: number;
  status: string;
  begin_time: string | null;
  end_time: string | null;
  create_time: string;
  update_time: string;
  deleted: number;
  delete_time: string | null;
}

export interface PlanInput {
  id?: string;
  cultivateType?: string | null;
  title?: string;
  content?: string;
  contentJson?: any;
  done?: boolean;
  sort?: number;
  status?: string;
  beginTime?: string;
  endTime?: string;
}

// ============ Helper Functions ============

function toPlan(dbPlan: DbPlan): any {
  return {
    id: dbPlan.id,
    cultivateType: dbPlan.cultivate_type,
    title: dbPlan.title,
    content: dbPlan.content,
    contentJson: (dbPlan.content_json && typeof dbPlan.content_json === 'string')
      ? JSON.parse(dbPlan.content_json)
      : null,
    done: dbPlan.done === 1,
    sort: dbPlan.sort,
    status: dbPlan.status,
    beginTime: dbPlan.begin_time,
    endTime: dbPlan.end_time,
    createTime: dbPlan.create_time,
    updateTime: dbPlan.update_time,
  };
}

function toInsertData(input: PlanInput): Omit<DbPlan, 'id'> & { id: string } {
  const now = getCurrentDateTime();
  return {
    id: input.id || generateUUIDv7(),
    cultivate_type: input.cultivateType ?? null,
    title: input.title ?? null,
    content: input.content ?? null,
    content_json: input.contentJson ? JSON.stringify(input.contentJson) : null,
    done: input.done ? 1 : 0,
    sort: input.sort ?? 0,
    status: input.status ?? 'ACTIVE',
    begin_time: input.beginTime ?? null,
    end_time: input.endTime ?? null,
    create_time: now,
    update_time: now,
    deleted: 0,
    delete_time: null,
  };
}

function toUpdateData(input: PlanInput): Record<string, any> {
  const data: Record<string, any> = {
    update_time: getCurrentDateTime(),
  };

  if (input.cultivateType !== undefined) data.cultivate_type = input.cultivateType;
  if (input.title !== undefined) data.title = input.title;
  if (input.content !== undefined) data.content = input.content;
  if (input.contentJson !== undefined) data.content_json = input.contentJson ? JSON.stringify(input.contentJson) : null;
  if (input.done !== undefined) data.done = input.done ? 1 : 0;
  if (input.sort !== undefined) data.sort = input.sort;
  if (input.status !== undefined) data.status = input.status;
  if (input.beginTime !== undefined) data.begin_time = input.beginTime;
  if (input.endTime !== undefined) data.end_time = input.endTime;

  return data;
}

// ============ CRUD ============

export async function savePlan(input: PlanInput): Promise<string> {
  const db = await getDb();

  if (input.id) {
    // Check if exists
    const exists = await db.select<any[]>('SELECT id FROM plan WHERE id = ?', [input.id]);
    if (exists.length > 0) {
      // Update
      const data = toUpdateData(input);
      const setClause = Object.keys(data).map(key => `${key} = ?`).join(', ');
      const values = [...Object.values(data), input.id];
      await db.execute(`UPDATE plan SET ${setClause} WHERE id = ?`, values);
      return input.id;
    }
  }

  // Insert
  const data = toInsertData(input);
  const columns = Object.keys(data);
  const placeholders = columns.map(() => '?').join(', ');
  const values = Object.values(data);
  await db.execute(`INSERT INTO plan (${columns.join(', ')}) VALUES (${placeholders})`, values);
  return data.id;
}

export async function getPlanById(id: string): Promise<any | null> {
  const db = await getDb();
  const results = await db.select<DbPlan[]>('SELECT * FROM plan WHERE id = ? AND deleted = 0', [id]);
  return results.length > 0 ? toPlan(results[0]) : null;
}

export async function getPlanList(query?: {
  cultivateType?: string | null;
  status?: string | null;
  done?: boolean | null;
}): Promise<any[]> {
  const db = await getDb();
  const conditions: string[] = ['deleted = 0'];
  const params: any[] = [];

  if (query?.cultivateType !== undefined && query.cultivateType !== null) {
    conditions.push('cultivate_type = ?');
    params.push(query.cultivateType);
  }
  if (query?.status !== undefined && query.status !== null) {
    conditions.push('status = ?');
    params.push(query.status);
  }
  if (query?.done !== undefined && query.done !== null) {
    conditions.push('done = ?');
    params.push(query.done ? 1 : 0);
  }

  const sql = `SELECT * FROM plan WHERE ${conditions.join(' AND ')} ORDER BY sort ASC, create_time DESC`;
  const results = await db.select<DbPlan[]>(sql, params);
  return results.map(toPlan);
}

export async function deletePlan(id: string): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();
  await db.execute('UPDATE plan SET deleted = 1, delete_time = ?, update_time = ? WHERE id = ?', [now, now, id]);
}

export async function deletePlanById(id: string): Promise<void> {
  return deletePlan(id);
}

export async function savePlanListSort(ids: string[]): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();

  // Batch update sort in pure SQL loop or individual updates
  // SQLite doesn't support complex bulk update easily without CASE WHEN
  for (let i = 0; i < ids.length; i++) {
    await db.execute('UPDATE plan SET sort = ?, update_time = ? WHERE id = ?', [i, now, ids[i]]);
  }
}

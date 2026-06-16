import Database from '@tauri-apps/plugin-sql';
import { generateUUIDv7 } from '../../utils/uuid';
import { getCurrentDateTime } from '../../utils/dateUtils';
import { getDb } from './database';
import { CheckInStatus, calculateCheckInStatus } from '../../enums/checkIn';

// ============ 数据结构定义 ============

export interface DbCheckIn {
  id: string;
  template_key: string | null;
  cultivate_type: string | null;
  title: string | null;
  content: string | null;
  content_json: string | null;
  check_in_type: string | null;
  numbers: string | null; // JSON [1,2,3]
  tags: string | null; // JSON ["tag1"]
  begin_time: string | null;
  end_time: string | null;
  status: string | null;
  sort: number;
  deleted: number;
  delete_time: string | null;
  create_time: string;
  update_time: string;
}

export interface CheckInInput {
  id?: string;
  templateKey?: string;
  cultivateType?: string | null;
  title?: string;
  content?: string;
  contentJson?: any;
  checkInType?: string | null;
  numbers?: number[];
  tags?: string[];
  beginTime?: string;
  endTime?: string;
  status?: string | null;
  sort?: number;
}

// ============ Helper Functions ============

function toCheckIn(dbCheckIn: DbCheckIn): any {
  return {
    id: dbCheckIn.id,
    templateKey: dbCheckIn.template_key,
    cultivateType: dbCheckIn.cultivate_type,
    title: dbCheckIn.title,
    content: dbCheckIn.content,
    contentJson: (dbCheckIn.content_json && typeof dbCheckIn.content_json === 'string')
      ? JSON.parse(dbCheckIn.content_json)
      : null,
    checkInType: dbCheckIn.check_in_type,
    numbers: (dbCheckIn.numbers && typeof dbCheckIn.numbers === 'string')
      ? JSON.parse(dbCheckIn.numbers)
      : [],
    tags: (dbCheckIn.tags && typeof dbCheckIn.tags === 'string')
      ? JSON.parse(dbCheckIn.tags)
      : [],
    beginTime: dbCheckIn.begin_time,
    endTime: dbCheckIn.end_time,
    status: dbCheckIn.status,
    sort: dbCheckIn.sort ?? 0,
    createTime: dbCheckIn.create_time,
    updateTime: dbCheckIn.update_time,
  };
}

function toInsertData(input: CheckInInput): Omit<DbCheckIn, 'id'> & { id: string } {
  const now = getCurrentDateTime();
  // 计算打卡状态
  const status = calculateCheckInStatus(input.beginTime, input.endTime);

  return {
    id: input.id || generateUUIDv7(),
    template_key: input.templateKey ?? null,
    cultivate_type: input.cultivateType ?? null,
    title: input.title ?? null,
    content: input.content ?? null,
    content_json: input.contentJson ? JSON.stringify(input.contentJson) : null,
    check_in_type: input.checkInType ?? null,
    numbers: input.numbers ? JSON.stringify(input.numbers) : '[]',
    tags: input.tags ? JSON.stringify(input.tags) : '[]',
    begin_time: input.beginTime ?? null,
    end_time: input.endTime ?? null,
    status: input.status ?? status,
    sort: input.sort ?? 0,
    deleted: 0,
    delete_time: null,
    create_time: now,
    update_time: now,
  };
}

function toUpdateData(input: CheckInInput): Record<string, any> {
  const data: Record<string, any> = {
    update_time: getCurrentDateTime(),
  };

  if (input.templateKey !== undefined) data.template_key = input.templateKey;
  if (input.cultivateType !== undefined) data.cultivate_type = input.cultivateType;
  if (input.title !== undefined) data.title = input.title;
  if (input.content !== undefined) data.content = input.content;
  if (input.contentJson !== undefined) data.content_json = input.contentJson ? JSON.stringify(input.contentJson) : null;
  if (input.checkInType !== undefined) data.check_in_type = input.checkInType;
  if (input.numbers !== undefined) data.numbers = input.numbers ? JSON.stringify(input.numbers) : '[]';
  if (input.tags !== undefined) data.tags = input.tags ? JSON.stringify(input.tags) : '[]';
  if (input.beginTime !== undefined) data.begin_time = input.beginTime;
  if (input.endTime !== undefined) data.end_time = input.endTime;
  if (input.status !== undefined) data.status = input.status;
  if (input.sort !== undefined) data.sort = input.sort;

  return data;
}

// ============ CRUD ============

export async function saveCheckIn(input: CheckInInput): Promise<string> {
  const db = await getDb();

  if (input.id) {
    // Check if exists
    const exists = await db.select<any[]>('SELECT id, status FROM check_in WHERE id = ?', [input.id]);
    if (exists.length > 0) {
      // Update — preserve PAUSED status unless explicitly overriding
      const currentStatus = exists[0].status;
      if (currentStatus === 'PAUSED' && input.status === undefined) {
        input = { ...input, status: 'PAUSED' };
      }
      const data = toUpdateData(input);
      const setClause = Object.keys(data).map(key => `${key} = ?`).join(', ');
      const values = [...Object.values(data), input.id];
      await db.execute(`UPDATE check_in SET ${setClause} WHERE id = ?`, values);
      return input.id;
    }
  }

  // Insert
  const data = toInsertData(input);
  // 新建时排最前：将所有现有记录的 sort +1，新记录 sort=0
  await db.execute('UPDATE check_in SET sort = sort + 1 WHERE deleted = 0');
  data.sort = 0;
  const columns = Object.keys(data);
  const placeholders = columns.map(() => '?').join(', ');
  const values = Object.values(data);
  await db.execute(`INSERT INTO check_in (${columns.join(', ')}) VALUES (${placeholders})`, values);
  return data.id;
}

export async function getCheckInById(id: string): Promise<any | null> {
  const db = await getDb();
  const results = await db.select<DbCheckIn[]>('SELECT * FROM check_in WHERE id = ? AND deleted = 0', [id]);
  return results.length > 0 ? toCheckIn(results[0]) : null;
}

export async function getCheckInList(): Promise<any[]> {
  const db = await getDb();
  const sql = `SELECT * FROM check_in WHERE deleted = 0 ORDER BY sort ASC, create_time DESC`;
  const results = await db.select<DbCheckIn[]>(sql);
  return results.map(toCheckIn);
}

/**
 * 根据状态筛选打卡列表
 * @param status 状态：null-全部，IN_PROGRESS-进行中，ENDED-已结束，NOT_STARTED-未开始
 */
export async function getCheckInListByStatus(status?: string | null): Promise<any[]> {
  const db = await getDb();
  const sql = `SELECT * FROM check_in WHERE deleted = 0 ORDER BY sort ASC, create_time DESC`;
  const results = await db.select<DbCheckIn[]>(sql);

  let filteredResults = results;

  // 如果指定了状态，则进行筛选
  if (status) {
    filteredResults = results.filter(item => {
      // 计算当前打卡的实际状态
      const actualStatus = calculateCheckInStatus(item.begin_time, item.end_time);
      return actualStatus === status;
    });
  }

  return filteredResults.map(toCheckIn);
}

/**
 * 更新打卡状态（根据当前时间自动计算）
 * @param id 打卡ID
 */
export async function updateCheckInStatus(id: string): Promise<void> {
  const checkIn = await getCheckInById(id);
  if (!checkIn) {
    throw new Error('打卡不存在');
  }

  const newStatus = calculateCheckInStatus(checkIn.beginTime, checkIn.endTime);

  const db = await getDb();
  const now = getCurrentDateTime();
  await db.execute(
    'UPDATE check_in SET status = ?, update_time = ? WHERE id = ?',
    [newStatus, now, id]
  );
}

export async function deleteCheckIn(id: string): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();
  await db.execute('UPDATE check_in SET deleted = 1, delete_time = ?, update_time = ? WHERE id = ?', [now, now, id]);
}

/**
 * 批量更新排序
 */
export async function updateCheckInSorts(updates: { id: string; sort: number }[]): Promise<void> {
  const db = await getDb();
  for (const { id, sort } of updates) {
    await db.execute('UPDATE check_in SET sort = ? WHERE id = ?', [sort, id]);
  }
}

// ============ 回收站方法 ============

/**
 * 查询已删除的打卡设置（回收站）
 */
export async function queryDeletedCheckIns(): Promise<any[]> {
  const db = await getDb();
  const results = await db.select<DbCheckIn[]>(
    'SELECT * FROM check_in WHERE deleted = 1 ORDER BY delete_time DESC'
  );
  return results.map(toCheckIn);
}

/**
 * 恢复打卡设置（从回收站恢复）
 */
export async function restoreCheckIn(id: string): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();
  await db.execute(
    'UPDATE check_in SET deleted = 0, delete_time = NULL, update_time = ? WHERE id = ?',
    [now, id]
  );
}

/**
 * 彻底删除打卡设置（物理删除）
 * 会同时删除关联的 check_in_daily 数据
 */
export async function permanentlyDeleteCheckIn(id: string): Promise<void> {
  const db = await getDb();
  // 物理删除关联的每日打卡记录
  await db.execute('DELETE FROM check_in_daily WHERE check_in_id = ?', [id]);
  // 物理删除打卡设置
  await db.execute('DELETE FROM check_in WHERE id = ?', [id]);
}

/**
 * 彻底删除所有已删除的打卡设置（清空回收站）
 */
export async function permanentlyDeleteAllCheckIns(): Promise<void> {
  const db = await getDb();
  const deleted = await db.select<{ id: string }[]>(
    'SELECT id FROM check_in WHERE deleted = 1'
  );

  for (const { id } of deleted) {
    await db.execute('DELETE FROM check_in_daily WHERE check_in_id = ?', [id]);
  }
  await db.execute('DELETE FROM check_in WHERE deleted = 1');
}


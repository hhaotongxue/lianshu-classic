import Database from '@tauri-apps/plugin-sql';
import { generateUUIDv7 } from '../../utils/uuid';
import { getCurrentDateTime } from '../../utils/dateUtils';
import { getDb } from './database';

// ============ 数据结构定义 ============

export interface DbCheckInDaily {
  id: string;
  template_key: string | null;
  check_in_id: string;
  check_in_type: string | null;
  cultivate_type: string | null;
  content: string | null;
  content_json: string | null;
  document_id: string | null;
  done: number;
  date: string | null; // YYYY-MM-DD
  enabled: number;
  deleted: number;
  delete_time: string | null;
  create_time: string;
  update_time: string;
}

export interface CheckInDailyInput {
  id?: string;
  templateKey?: string;
  checkInId?: string;
  checkInType?: string | null;
  cultivateType?: string | null;
  content?: string;
  contentJson?: any;
  documentId?: string;
  done?: boolean;
  date?: string;
  enabled?: boolean;
}

// ============ Helper Functions ============

function toCheckInDaily(dbDaily: DbCheckInDaily): any {
  return {
    id: dbDaily.id,
    templateKey: dbDaily.template_key,
    checkInId: dbDaily.check_in_id,
    checkInType: dbDaily.check_in_type,
    cultivateType: dbDaily.cultivate_type,
    title: (dbDaily as any).title, // 从 JOIN 查询中获取
    content: dbDaily.content,
    contentJson: (dbDaily.content_json && typeof dbDaily.content_json === 'string')
      ? JSON.parse(dbDaily.content_json)
      : null,
    documentId: dbDaily.document_id,
    done: dbDaily.done === 1,
    date: dbDaily.date,
    enabled: dbDaily.enabled === 1,
    createTime: dbDaily.create_time,
    updateTime: dbDaily.update_time,
  };
}

function toInsertData(input: CheckInDailyInput): Omit<DbCheckInDaily, 'id'> & { id: string } {
  const now = getCurrentDateTime();
  return {
    id: input.id || generateUUIDv7(),
    template_key: input.templateKey ?? null,
    check_in_id: input.checkInId ?? '',
    check_in_type: input.checkInType ?? null,
    cultivate_type: input.cultivateType ?? null,
    content: input.content ?? null,
    content_json: input.contentJson ? JSON.stringify(input.contentJson) : null,
    document_id: input.documentId ?? null,
    done: input.done ? 1 : 0,
    date: input.date ?? null,
    enabled: input.enabled === false ? 0 : 1, // Default to true (1)
    deleted: 0,
    delete_time: null,
    create_time: now,
    update_time: now,
  };
}

function toUpdateData(input: CheckInDailyInput): Record<string, any> {
  const data: Record<string, any> = {
    update_time: getCurrentDateTime(),
  };

  if (input.templateKey !== undefined) data.template_key = input.templateKey;
  if (input.checkInId !== undefined) data.check_in_id = input.checkInId;
  if (input.checkInType !== undefined) data.check_in_type = input.checkInType;
  if (input.cultivateType !== undefined) data.cultivate_type = input.cultivateType;
  if (input.content !== undefined) data.content = input.content;
  if (input.contentJson !== undefined) data.content_json = input.contentJson ? JSON.stringify(input.contentJson) : null;
  if (input.documentId !== undefined) data.document_id = input.documentId;
  if (input.done !== undefined) data.done = input.done ? 1 : 0;
  if (input.date !== undefined) data.date = input.date;
  if (input.enabled !== undefined) data.enabled = input.enabled ? 1 : 0;

  return data;
}

// ============ CRUD ============

export async function saveCheckInDaily(input: CheckInDailyInput): Promise<string> {
  const db = await getDb();

  if (input.id) {
    // Check if exists
    const exists = await db.select<any[]>('SELECT id FROM check_in_daily WHERE id = ?', [input.id]);
    if (exists.length > 0) {
      // Update
      const data = toUpdateData(input);
      const setClause = Object.keys(data).map(key => `${key} = ?`).join(', ');
      const values = [...Object.values(data), input.id];
      await db.execute(`UPDATE check_in_daily SET ${setClause} WHERE id = ?`, values);
      return input.id;
    }
  }

  // Insert
  const data = toInsertData(input);
  const columns = Object.keys(data);
  const placeholders = columns.map(() => '?').join(', ');
  const values = Object.values(data);
  await db.execute(`INSERT INTO check_in_daily (${columns.join(', ')}) VALUES (${placeholders})`, values);
  return data.id;
}

export async function getCheckInDailyList(query: { checkInId?: string; checkInIds?: string[]; startDate?: string; endDate?: string }): Promise<any[]> {
  const db = await getDb();
  const conditions: string[] = ['check_in_daily.deleted = 0'];
  const params: any[] = [];

  if (query.checkInId) {
    conditions.push('check_in_daily.check_in_id = ?');
    params.push(query.checkInId);
  } else if (query.checkInIds && query.checkInIds.length > 0) {
    // In clause
    const placeholders = query.checkInIds.map(() => '?').join(', ');
    conditions.push(`check_in_daily.check_in_id IN (${placeholders})`);
    params.push(...query.checkInIds);
  }

  if (query.startDate) {
    conditions.push('check_in_daily.date >= ?');
    params.push(query.startDate);
  }
  if (query.endDate) {
    conditions.push('check_in_daily.date <= ?');
    params.push(query.endDate);
  }

  // 使用 LEFT JOIN 关联 check_in 表获取 title
  const sql = `
    SELECT
      check_in_daily.*,
      check_in.title as title,
      check_in.sort as check_in_sort
    FROM check_in_daily
    LEFT JOIN check_in ON check_in_daily.check_in_id = check_in.id AND check_in.deleted = 0
    WHERE ${conditions.join(' AND ')}
    ORDER BY check_in.sort ASC, check_in_daily.date DESC
  `;

  const results = await db.select<DbCheckInDaily[]>(sql, params);
  return results.map(toCheckInDaily);
}

export async function changeChecked(id: string, done: boolean): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();
  await db.execute('UPDATE check_in_daily SET done = ?, update_time = ? WHERE id = ?', [done ? 1 : 0, now, id]);
}

export async function getCheckInDoneRate(checkInId: string): Promise<{ rate: number, doneTotal: number, total: number }> {
  const db = await getDb();
  const result = await db.select<any[]>('SELECT COUNT(*) as total, SUM(done) as doneCount FROM check_in_daily WHERE check_in_id = ? AND enabled = 1 AND deleted = 0', [checkInId]);
  const { total, doneCount } = result[0] || { total: 0, doneCount: 0 };
  return {
    rate: total > 0 ? (doneCount || 0) / total : 0,
    doneTotal: doneCount || 0,
    total: total || 0
  };
}

export async function getCheckInDailyById(id: string): Promise<any | null> {
  const db = await getDb();
  const results = await db.select<DbCheckInDaily[]>('SELECT * FROM check_in_daily WHERE id = ? AND deleted = 0', [id]);
  return results.length > 0 ? toCheckInDaily(results[0]) : null;
}

/**
 * 根据 checkInId 和 date 查询每日打卡记录
 */
export async function getCheckInDailyByCheckInIdAndDate(checkInId: string, date: string): Promise<any | null> {
  const db = await getDb();
  const results = await db.select<DbCheckInDaily[]>(
    'SELECT * FROM check_in_daily WHERE check_in_id = ? AND date = ? AND deleted = 0',
    [checkInId, date]
  );
  return results.length > 0 ? toCheckInDaily(results[0]) : null;
}

/**
 * 删除每日打卡记录（逻辑删除）
 */
export async function deleteCheckInDaily(id: string): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();
  await db.execute(
    'UPDATE check_in_daily SET deleted = 1, delete_time = ?, update_time = ? WHERE id = ?',
    [now, now, id]
  );
}

/**
 * 初始化今日打卡列表
 * 根据打卡设置自动生成今日的打卡数据，支持离线模式
 * 每个打卡设置每天都会产生一条数据，通过 enabled 字段标记是否需要打卡
 * 只有在有效时间范围内（beginTime 到 endTime）才会产生数据
 */
export async function initTodayCheckInList(date: string): Promise<void> {
  // 动态导入以避免循环依赖
  const { getCheckInList } = await import('./check-in-repository');
  const { isDateTask } = await import('../../utils/check-in-utils');

  try {
    // 1. 获取所有打卡设置
    const checkInList = await getCheckInList();
    const targetDate = new Date(date);

    // 2. 遍历每个打卡设置
    for (const checkIn of checkInList) {
      if (!checkIn.id) continue;

      // 检查是否已暂停
      if (checkIn.status === 'PAUSED') {
        const existing = await getCheckInDailyByCheckInIdAndDate(checkIn.id, date);
        if (existing && existing.enabled) {
          await saveCheckInDaily({ id: existing.id, enabled: false });
          console.log(`⏸️ 已暂停打卡，禁用今日记录: ${checkIn.title} (${date})`);
        }
        continue;
      }

      // 检查是否在有效时间范围内
      if (checkIn.beginTime) {
        const beginDate = new Date(checkIn.beginTime);
        if (targetDate < beginDate) {
          console.log(`⏭️ 跳过未开始的打卡: ${checkIn.title} (开始时间: ${checkIn.beginTime})`);
          continue; // 还没开始，跳过
        }
      }

      if (checkIn.endTime) {
        const endDate = new Date(checkIn.endTime);
        if (targetDate > endDate) {
          console.log(`⏭️ 跳过已结束的打卡: ${checkIn.title} (结束时间: ${checkIn.endTime})`);
          continue; // 已经结束，跳过
        }
      }

      // 判断今日是否需要打卡
      const shouldCheckIn = isDateTask(checkIn, date);

      // 3. 查询今日是否已有记录
      const existing = await getCheckInDailyByCheckInIdAndDate(checkIn.id, date);

      if (!existing) {
        // 没有记录 -> 创建（无论是否需要打卡，都创建记录）
        await saveCheckInDaily({
          checkInId: checkIn.id,
          checkInType: checkIn.checkInType,
          cultivateType: checkIn.cultivateType,
          date: date,
          enabled: shouldCheckIn,
          done: false,
        });
        console.log(`✅ 已创建打卡记录: ${checkIn.title} (${date}) - enabled: ${shouldCheckIn}`);
      } else {
        // 已有记录 -> 更新 enabled 状态
        if (existing.enabled !== shouldCheckIn) {
          await saveCheckInDaily({
            id: existing.id,
            enabled: shouldCheckIn,
          });
          console.log(`✅ 已更新打卡记录: ${checkIn.title} (${date}) - enabled: ${shouldCheckIn}`);
        }
      }
    }

    console.log('✅ 今日打卡列表初始化完成:', date);
  } catch (error) {
    console.error('❌ 初始化今日打卡列表失败:', error);
    throw error;
  }
}



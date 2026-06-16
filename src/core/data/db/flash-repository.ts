/**
 * Flash 数据库操作层（使用原生 Tauri SQL 查询 + Drizzle 写入）
 * 
 * 注意：Drizzle sqlite-proxy 在查询时与 Tauri SQL 存在兼容性问题，
 * 会导致返回的数据丢失字段。因此查询操作直接使用 Tauri SQL。
 * 写入操作（INSERT/UPDATE/DELETE）使用 Drizzle，因为这部分工作正常。
 */

import Database from '@tauri-apps/plugin-sql';
import { generateUUIDv7 } from '@/core/utils/uuid';
import { getCurrentDateTime } from '../../utils/dateUtils';
import { getDb } from './database';
import { upsertFlashFts, removeFlashFts } from './search-repository';

// ============ 类型定义 ============

export interface DbFlash {
    id: string;
    cultivate_type: string | null;
    title: string | null;
    content: string | null;
    content_md: string | null;
    content_json: string | null;
    sort: number;
    status: string; // 'todo' | 'in_progress' | 'done'
    done: number; // SQLite boolean: 0 | 1 (@deprecated, kept for compatibility)
    done_date: string | null;
    task_date: string | null; // YYYY-MM-DD
    pinned: number; // SQLite boolean: 0 | 1
    pinned_time: string | null;
    priority: number;
    plan_id: string | null;
    deleted: number; // SQLite boolean: 0 | 1
    delete_time: string | null;
    create_time: string;
    update_time: string;
    file_path: string | null; // 文件系统路径
    content_hash: string | null; // 内容Hash，用于检测文件变化
}

export interface FlashInput {
    id?: string;
    cultivateType?: string | null;
    title?: string | null;
    content?: string | null;
    contentMd?: string | null;
    contentJson?: any;
    sort?: number | null;
    status?: string | null; // 'todo' | 'in_progress' | 'done'
    done?: boolean | null;
    doneDate?: string | null;
    taskDate?: string | null; // YYYY-MM-DD
    pinned?: boolean | null;
    pinnedTime?: string | null;
    priority?: number | null;
    planId?: string | null;
}

// ============ 数据转换工具 ============

/**
 * 生成新增数据的完整记录
 */
export function toInsertData(input: FlashInput): Omit<DbFlash, 'id'> & { id: string } {
    const now = getCurrentDateTime();
    // 从 status 推断 done 值，保持向后兼容
    const status = input.status || 'todo';
    const isDone = status === 'done';
    return {
        id: input.id || generateUUIDv7(),
        cultivate_type: input.cultivateType ?? null,
        title: input.title ?? null,
        content: input.content ?? null,
        content_md: input.contentMd ?? null,
        content_json: input.contentJson ? JSON.stringify(input.contentJson) : null,
        sort: input.sort ?? 0,
        status: status,
        done: isDone ? 1 : 0,
        done_date: input.doneDate ?? (isDone ? now : null),
        task_date: input.taskDate ?? null,
        pinned: input.pinned ? 1 : 0,
        pinned_time: input.pinnedTime ?? null,
        priority: input.priority ?? 2,
        plan_id: input.planId ?? null,
        deleted: 0,
        delete_time: null,
        create_time: now,
        update_time: now,
    };
}

/**
 * 生成更新数据（只包含需要更新的字段）
 */
export function toUpdateData(input: FlashInput): Record<string, any> {
    const data: Record<string, any> = {
        update_time: getCurrentDateTime(),
    };

    if (input.cultivateType !== undefined) data.cultivate_type = input.cultivateType;
    if (input.title !== undefined) data.title = input.title;
    if (input.content !== undefined) data.content = input.content;
    if (input.contentMd !== undefined) data.content_md = input.contentMd;
    if (input.contentJson !== undefined) {
        data.content_json = input.contentJson ? JSON.stringify(input.contentJson) : null;
    }
    if (input.sort !== undefined) data.sort = input.sort;
    if (input.status !== undefined) {
        data.status = input.status;
        // 同步更新 done 字段保持兼容
        data.done = input.status === 'done' ? 1 : 0;
        if (input.status === 'done') {
            data.done_date = data.done_date ?? getCurrentDateTime();
        }
    }
    if (input.done !== undefined) data.done = input.done ? 1 : 0;
    if (input.doneDate !== undefined) data.done_date = input.doneDate;
    if (input.taskDate !== undefined) data.task_date = input.taskDate;
    if (input.pinned !== undefined) data.pinned = input.pinned ? 1 : 0;
    if (input.pinnedTime !== undefined) data.pinned_time = input.pinnedTime;
    if (input.priority !== undefined) data.priority = input.priority;
    if (input.planId !== undefined) data.plan_id = input.planId;

    return data;
}

// ============ 查询操作（使用原生 Tauri SQL）============

/**
 * 获取闪念列表
 */
export async function queryFlashes(options?: {
    status?: string | null; // 'todo' | 'in_progress' | 'done'
    pinned?: boolean | null;
    deleted?: boolean | null;
    planId?: string;
    pageNum?: number;
    pageSize?: number;
    tagId?: string;
    taskDateStart?: string;
    taskDateEnd?: string;
    hasTaskDate?: boolean;
    orderBySort?: boolean;
}): Promise<DbFlash[]> {
    const db = await getDb();

    const conditions: string[] = [];
    const params: any[] = [];

    if (options?.status) {
        conditions.push('flash.status = ?');
        params.push(options.status);
    }

    if (options?.pinned === true || options?.pinned === false) {
        conditions.push('flash.pinned = ?');
        params.push(options.pinned ? 1 : 0);
    }

    if (options?.deleted === true || options?.deleted === false) {
        conditions.push('flash.deleted = ?');
        params.push(options.deleted ? 1 : 0);
    }

    if (options?.planId) {
        conditions.push('flash.plan_id = ?');
        params.push(options.planId);
    }

    // 任务日期范围筛选（用于看板）
    if (options?.taskDateStart && options?.taskDateEnd) {
        conditions.push('flash.task_date >= ? AND flash.task_date <= ?');
        params.push(options.taskDateStart, options.taskDateEnd);
    } else if (options?.taskDateStart) {
        conditions.push('flash.task_date >= ?');
        params.push(options.taskDateStart);
    } else if (options?.taskDateEnd) {
        conditions.push('flash.task_date <= ?');
        params.push(options.taskDateEnd);
    } else if (options?.hasTaskDate) {
        conditions.push('flash.task_date IS NOT NULL AND flash.task_date != ""');
    }

    let joinClause = '';
    if (options?.tagId) {
        joinClause = `INNER JOIN tag_relation tr ON tr.relation_id = flash.id AND tr.relation_type = 'FLASH' AND tr.deleted = 0`;
        conditions.push('tr.tag_id = ?');
        params.push(options.tagId);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // 分页逻辑
    let limitClause = '';
    if (options?.pageNum !== undefined && options?.pageSize !== undefined) {
        const offset = (options.pageNum - 1) * options.pageSize;
        limitClause = `LIMIT ? OFFSET ?`;
        params.push(options.pageSize, offset);
    }

    const sortOrder = options?.orderBySort 
        ? 'flash.sort ASC, flash.create_time DESC' 
        : 'flash.create_time DESC';

    const sql = `
    SELECT flash.* FROM flash
    ${joinClause}
    ${whereClause}
    ORDER BY flash.pinned DESC, flash.pinned_time DESC, flash.priority DESC, ${sortOrder}
    ${limitClause}
  `;

    const results = await db.select(sql, params) as DbFlash[];
    return results;
}

/**
 * 根据 ID 获取闪念
 */
export async function queryFlashById(id: string): Promise<DbFlash | null> {
    const db = await getDb();
    const results = await db.select('SELECT * FROM flash WHERE id = ?', [id]) as DbFlash[];
    const result = results[0] || null;
    return result ? result : null;
}

/**
 * 聚合查询不同标签的闪念数量
 */
export async function queryFlashTagCounts(options?: { status?: string | null }): Promise<Record<string, number>> {
    const db = await getDb();
    
    let whereStatus = '';
    const params = [];
    if (options?.status) {
        whereStatus = 'AND f.status = ?';
        params.push(options.status);
    }
    
    const sql = `
        SELECT tr.tag_id, COUNT(f.id) as count
        FROM tag_relation tr
        INNER JOIN flash f ON f.id = tr.relation_id
        WHERE tr.relation_type = 'FLASH' 
          AND tr.deleted = 0 
          AND f.deleted = 0
          ${whereStatus}
        GROUP BY tr.tag_id
    `;
    
    const results = await db.select(sql, params) as any[];
    const counts: Record<string, number> = {};
    for (const r of results) {
        counts[r.tag_id] = r.count;
    }
    return counts;
}

// ============ 写入操作 ============

/**
 * 插入闪念
 */
export async function insertFlash(input: FlashInput): Promise<string> {
    const db = await getDb();
    const data = toInsertData(input);

    const columns = Object.keys(data);
    const placeholders = columns.map(() => '?').join(', ');
    const values = Object.values(data);

    await db.execute(
        `INSERT INTO flash (${columns.join(', ')}) VALUES (${placeholders})`,
        values
    );

    // 同步 FTS 索引
    await upsertFlashFts(data.id, data.title, data.content_md);

    return data.id;
}

/**
 * 更新闪念
 */
export async function updateFlash(id: string, input: FlashInput): Promise<void> {
    const db = await getDb();
    const data = toUpdateData(input);

    const setClause = Object.keys(data).map(key => `${key} = ?`).join(', ');
    const values = [...Object.values(data), id];

    await db.execute(`UPDATE flash SET ${setClause} WHERE id = ?`, values);

    // 同步 FTS 索引（仅当 title 或 content 变化时）
    if (input.title !== undefined || input.content !== undefined) {
        const updated = await queryFlashById(id);
        if (updated && !updated.deleted) {
            await upsertFlashFts(id, updated.title, updated.content_md);
        }
    }
}

/**
 * 软删除闪念
 */
export async function deleteFlash(id: string): Promise<void> {
    const db = await getDb();
    const now = getCurrentDateTime();
    await db.execute(
        'UPDATE flash SET deleted = 1, delete_time = ?, update_time = ? WHERE id = ?',
        [now, now, id]
    );

    // 从 FTS 索引中移除
    await removeFlashFts(id);
}

/**
 * 更新闪念状态（新版三态切换）
 */
export async function updateFlashStatus(id: string, status: string): Promise<void> {
    const db = await getDb();
    const now = getCurrentDateTime();
    const isDone = status === 'done';
    await db.execute(
        'UPDATE flash SET status = ?, done = ?, done_date = ?, update_time = ? WHERE id = ?',
        [status, isDone ? 1 : 0, isDone ? now : null, now, id]
    );
}

/**
 * 批量更新排序
 */
export async function updateFlashSorts(updates: { id: string; sort: number }[]): Promise<void> {
    const db = await getDb();
    const now = getCurrentDateTime();

    for (const { id, sort } of updates) {
        await db.execute(
            'UPDATE flash SET sort = ?, update_time = ? WHERE id = ?',
            [sort, now, id]
        );
    }
}

// ============ 标签关联操作 ============

export async function getFlashTagIds(flashId: string): Promise<string[]> {
    const db = await getDb();
    const results = await db.select(
        "SELECT tag_id FROM tag_relation WHERE relation_type = 'FLASH' AND relation_id = ?",
        [flashId]
    ) as { tag_id: string }[];
    return results.map(r => r.tag_id);
}

export async function batchGetFlashTags(flashIds: string[]): Promise<Map<string, string[]>> {
    const db = await getDb();
    const tagMap = new Map<string, string[]>();

    if (flashIds.length === 0) return tagMap;

    const results = await db.select(
        "SELECT relation_id, tag_id FROM tag_relation WHERE relation_type = 'FLASH' AND deleted = 0"
    ) as { relation_id: string; tag_id: string }[];

    for (const { relation_id, tag_id } of results) {
        if (flashIds.includes(relation_id)) {
            if (!tagMap.has(relation_id)) {
                tagMap.set(relation_id, []);
            }
            tagMap.get(relation_id)!.push(tag_id);
        }
    }

    return tagMap;
}

export async function setFlashTags(flashId: string, tagIds: string[]): Promise<void> {
    const db = await getDb();
    const now = getCurrentDateTime();

    // 逻辑删除旧的标签关联（而不是物理删除）
    await db.execute(
        "UPDATE tag_relation SET deleted = 1, delete_time = ?, update_time = ? WHERE relation_type = 'FLASH' AND relation_id = ? AND deleted = 0",
        [now, now, flashId]
    );

    // 插入新的标签关联
    if (tagIds.length > 0) {
        for (const tagId of tagIds) {
            const relationId = generateUUIDv7();
            await db.execute(
                'INSERT INTO tag_relation (id, tag_id, relation_type, relation_id, create_time, update_time, deleted) VALUES (?, ?, ?, ?, ?, ?, 0)',
                [relationId, tagId, 'FLASH', flashId, now, now]
            );
        }
    }
}

export async function deleteFlashTags(flashId: string): Promise<void> {
    const db = await getDb();
    const now = getCurrentDateTime();
    // 逻辑删除（而不是物理删除）
    await db.execute(
        "UPDATE tag_relation SET deleted = 1, delete_time = ?, update_time = ? WHERE relation_type = 'FLASH' AND relation_id = ? AND deleted = 0",
        [now, now, flashId]
    );
}

// ============ Indexer 专用方法 ============

export interface FlashIndexData {
    id: string;
    title: string | null;
    cultivate_type: string | null;
    sort: number;
    status: string;
    done: number;
    done_date: string | null;
    task_date: string | null;
    pinned: number;
    pinned_time: string | null;
    priority: number;
    plan_id: string | null;
    deleted: number;
    delete_time: string | null;
    create_time: string;
    update_time: string;
    file_path: string;
    content_hash: string;
    content_md?: string | null;
}

/**
 * Indexer 专用 upsert：INSERT OR REPLACE 元数据到 DB（不写 content）
 */
export async function upsertFlashForIndex(data: FlashIndexData): Promise<void> {
    const db = await getDb();

    await db.execute(
        `INSERT INTO flash (id, cultivate_type, title, content_md, sort, status, done, done_date, task_date, pinned, pinned_time, priority, plan_id, deleted, delete_time, create_time, update_time, file_path, content_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           cultivate_type = excluded.cultivate_type,
           title = excluded.title,
           content_md = excluded.content_md,
           sort = excluded.sort,
           status = excluded.status,
           done = excluded.done,
           done_date = excluded.done_date,
           task_date = excluded.task_date,
           pinned = excluded.pinned,
           pinned_time = excluded.pinned_time,
           priority = excluded.priority,
           plan_id = excluded.plan_id,
           deleted = excluded.deleted,
           delete_time = excluded.delete_time,
           create_time = excluded.create_time,
           update_time = excluded.update_time,
           file_path = excluded.file_path,
           content_hash = excluded.content_hash`,
        [
            data.id, data.cultivate_type, data.title, data.content_md ?? null, data.sort,
            data.status, data.done, data.done_date, data.task_date,
            data.pinned, data.pinned_time,
            data.priority, data.plan_id, data.deleted, data.delete_time,
            data.create_time, data.update_time, data.file_path, data.content_hash
        ]
    );
}

/**
 * Indexer 专用：标记 flash 为已删除
 */
export async function markFlashDeletedForIndex(flashId: string): Promise<void> {
    const db = await getDb();
    const now = getCurrentDateTime();
    await db.execute(
        'UPDATE flash SET deleted = 1, delete_time = ? WHERE id = ?',
        [now, flashId]
    );
}

// ============ 回收站方法 ============

/**
 * 查询已删除的闪念（回收站）
 */
export async function queryDeletedFlashes(): Promise<DbFlash[]> {
    const db = await getDb();
    const results = await db.select(
        'SELECT * FROM flash WHERE deleted = 1 ORDER BY delete_time DESC',
    ) as DbFlash[];
    return results;
}

/**
 * 恢复闪念（从回收站恢复）
 */
export async function restoreFlash(id: string): Promise<void> {
    const db = await getDb();
    const now = getCurrentDateTime();
    await db.execute(
        'UPDATE flash SET deleted = 0, delete_time = NULL, update_time = ? WHERE id = ?',
        [now, id]
    );

    // 重建 FTS 索引
    const flash = await queryFlashById(id);
    if (flash) {
        await upsertFlashFts(id, flash.title, flash.content_md);
    }
}

/**
 * 彻底删除闪念（物理删除）
 */
export async function permanentlyDeleteFlash(id: string): Promise<void> {
    const db = await getDb();
    // 删除关联的标签关系
    await db.execute(
        "DELETE FROM tag_relation WHERE relation_type = 'FLASH' AND relation_id = ?",
        [id]
    );
    // 从 FTS 中移除
    await removeFlashFts(id);
    // 物理删除闪念
    await db.execute('DELETE FROM flash WHERE id = ?', [id]);
}

/**
 * 彻底删除所有已删除的闪念（清空回收站）
 */
export async function permanentlyDeleteAllFlashes(): Promise<void> {
    const db = await getDb();
    // 获取所有已删除闪念的 ID
    const deleted = await db.select(
        'SELECT id FROM flash WHERE deleted = 1'
    ) as { id: string }[];

    for (const { id } of deleted) {
        await db.execute(
            "DELETE FROM tag_relation WHERE relation_type = 'FLASH' AND relation_id = ?",
            [id]
        );
        await removeFlashFts(id);
    }
    // 批量物理删除
    await db.execute('DELETE FROM flash WHERE deleted = 1');
}

/**
 * 文档反向链接数据库操作
 */
import { getDb } from './database';
import { generateUUIDv7 } from '@/core/utils/uuid';

export interface DocumentBacklink {
    id: string;
    target_id: string;
    source_id: string;
    source_title?: string;
    create_time: string;
}

/**
 * 根据 target_id 获取所有反向链接
 * @param targetId 被引用的文档 ID
 */
export async function queryBacklinksByTargetId(targetId: string): Promise<DocumentBacklink[]> {
    try {
        const db = await getDb();
        const result = await db.select<DocumentBacklink[]>(
            `SELECT * FROM document_backlink WHERE target_id = ? ORDER BY create_time DESC`,
            [targetId]
        );
        return result || [];
    } catch (error) {
        console.error('查询 backlink 失败:', error);
        return [];
    }
}

/**
 * 更新某个文档产生的所有关联关系 (全量覆盖该 source_id 下的关系)
 * @param sourceId 引用来源文档 ID
 * @param sourceTitle 引用来源文档标题
 * @param targetIds 当前文档中引用的所有 target_id 集合
 */
export async function upsertDocumentBacklinks(
    sourceId: string,
    sourceTitle: string,
    targetIds: string[]
): Promise<void> {
    try {
        const db = await getDb();

        // 1. 先删除该 resouceId 对应的所有旧记录
        await db.execute(
            `DELETE FROM document_backlink WHERE source_id = ?`,
            [sourceId]
        );

        // 2. 如果没有新的 target，直接返回
        if (!targetIds || targetIds.length === 0) {
            return;
        }

        // 去重 targetIds
        const uniqueTargetIds = [...new Set(targetIds)];
        const createTime = new Date().toISOString();

        // 3. 批量插入新记录
        // 对于 SQLite，可以循环插入，因为单个文档里面引用的数量一般不大
        for (const targetId of uniqueTargetIds) {
            await db.execute(
                `INSERT INTO document_backlink (id, target_id, source_id, source_title, create_time)
         VALUES (?, ?, ?, ?, ?)`,
                [generateUUIDv7(), targetId, sourceId, sourceTitle, createTime]
            );
        }
    } catch (error) {
        console.error('更新 backlink 失败:', error);
    }
}

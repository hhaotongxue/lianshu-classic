import { getDb } from './database';
import { getCurrentDateTime } from '../../utils/dateUtils';

export type PromptType = 'text' | 'image' | 'video';

export interface PromptConfig {
    id: string;
    type: PromptType;
    name: string;
    description: string;
    content: string;
    createTime: number;
    updateTime: number;
}

const TABLE_NAME = 'prompt_config';

interface PromptConfigResult {
    id: string;
    type: string;
    name: string;
    description: string;
    content: string;
    create_time: string;
    update_time: string;
}

export class PromptConfigRepository {
    /**
     * 获取所有 prompt 配置
     */
    async getAllPrompts(): Promise<PromptConfig[]> {
        const db = await getDb();
        const results = await db.select(`SELECT * FROM ${TABLE_NAME} ORDER BY create_time DESC`) as PromptConfigResult[];

        return results.map(row => ({
            id: row.id,
            type: row.type as PromptType,
            name: row.name,
            description: row.description,
            content: row.content,
            createTime: new Date(row.create_time).getTime(),
            updateTime: new Date(row.update_time).getTime()
        }));
    }

    /**
     * 保存 prompt 配置 (新建或更新)
     */
    async savePrompt(prompt: PromptConfig): Promise<void> {
        const db = await getDb();
        const now = getCurrentDateTime();

        // Check if exists
        const existing = await db.select(
            `SELECT id FROM ${TABLE_NAME} WHERE id = ?`,
            [prompt.id]
        ) as { id: string }[];

        if (existing.length > 0) {
            await db.execute(
                `UPDATE ${TABLE_NAME} SET type = ?, name = ?, description = ?, content = ?, update_time = ? WHERE id = ?`,
                [prompt.type, prompt.name, prompt.description, prompt.content, now, prompt.id]
            );
        } else {
            await db.execute(
                `INSERT INTO ${TABLE_NAME} (id, type, name, description, content, create_time, update_time) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [prompt.id, prompt.type, prompt.name, prompt.description, prompt.content, now, now]
            );
        }
    }

    /**
     * 删除 prompt 配置
     */
    async deletePrompt(id: string): Promise<void> {
        const db = await getDb();
        await db.execute(`DELETE FROM ${TABLE_NAME} WHERE id = ?`, [id]);
    }
}

export const promptConfigRepo = new PromptConfigRepository();

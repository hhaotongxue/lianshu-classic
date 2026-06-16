import { getDb } from './database';
import type { ImageHostConfig, ImageHostProvider } from '@/views/ai/config/image-host-config';
import { getCurrentDateTime } from '../../utils/dateUtils';

const TABLE_NAME = 'image_host_config';

/**
 * ImageHostConfig except for common fields which are stored as columns
 */
interface ImageHostConfigResult {
    id: string;
    provider: ImageHostProvider;
    enabled: number;
    is_default: number;
    config_json: string;
    create_time: string;
    update_time: string;
}

export class ImageHostConfigRepository {
    /**
     * 初始化默认配置
     * 如果数据库为空，则插入默认配置
     */
    async initDefaultConfigs(defaultConfigs: Record<ImageHostProvider, ImageHostConfig>): Promise<void> {
        const db = await getDb();
        const countResult = await db.select(`SELECT COUNT(*) as count FROM ${TABLE_NAME}`) as { count: number }[];

        if (countResult[0].count === 0) {
            console.log('📦 初始化图床配置...');
            const now = getCurrentDateTime();

            for (const provider of Object.keys(defaultConfigs) as ImageHostProvider[]) {
                const config = defaultConfigs[provider];
                const { enabled, provider: p, ...rest } = config;

                await db.execute(
                    `INSERT INTO ${TABLE_NAME} (id, provider, enabled, is_default, config_json, create_time, update_time) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [
                        crypto.randomUUID(),
                        provider,
                        enabled ? 1 : 0,
                        provider === 'aliyun-oss' ? 1 : 0, // Default setting logic
                        JSON.stringify(rest),
                        now,
                        now
                    ]
                );
            }
        }
    }

    /**
     * 获取所有配置
     */
    async getAllConfigs(): Promise<{ configs: Record<ImageHostProvider, ImageHostConfig>, defaultProvider: ImageHostProvider }> {
        const db = await getDb();
        const results = await db.select(`SELECT * FROM ${TABLE_NAME}`) as ImageHostConfigResult[];

        const configs: Record<string, ImageHostConfig> = {};
        let defaultProvider: ImageHostProvider = 'aliyun-oss';

        // 如果数据库为空（可能初始化失败或异常情况），回退到默认
        if (results.length === 0) {
            return {
                configs: {} as Record<ImageHostProvider, ImageHostConfig>,
                defaultProvider
            };
        }

        for (const row of results) {
            const { provider, enabled, is_default, config_json } = row;
            const details = JSON.parse(config_json);

            if (is_default) {
                defaultProvider = provider;
            }

            configs[provider] = {
                provider,
                enabled: Boolean(enabled),
                ...details
            } as ImageHostConfig;
        }

        return {
            configs: configs as Record<ImageHostProvider, ImageHostConfig>,
            defaultProvider
        };
    }

    /**
     * 保存配置
     */
    async saveConfig(config: ImageHostConfig): Promise<void> {
        const db = await getDb();
        const { provider, enabled, ...rest } = config;
        const now = getCurrentDateTime();

        // Check if exists
        const existing = await db.select(
            `SELECT * FROM ${TABLE_NAME} WHERE provider = ?`,
            [provider]
        ) as ImageHostConfigResult[];

        if (existing.length > 0) {
            await db.execute(
                `UPDATE ${TABLE_NAME} SET enabled = ?, config_json = ?, update_time = ? WHERE provider = ?`,
                [enabled ? 1 : 0, JSON.stringify(rest), now, provider]
            );
        } else {
            await db.execute(
                `INSERT INTO ${TABLE_NAME} (id, provider, enabled, is_default, config_json, create_time, update_time) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [crypto.randomUUID(), provider, enabled ? 1 : 0, 0, JSON.stringify(rest), now, now]
            );
        }
    }

    /**
     * 设置默认图床
     */
    async setDefaultProvider(provider: ImageHostProvider): Promise<void> {
        const db = await getDb();

        // Reset all to 0
        await db.execute(`UPDATE ${TABLE_NAME} SET is_default = 0`);

        // Set selected to 1
        await db.execute(
            `UPDATE ${TABLE_NAME} SET is_default = 1 WHERE provider = ?`,
            [provider]
        );
    }
}

export const imageHostRepo = new ImageHostConfigRepository();

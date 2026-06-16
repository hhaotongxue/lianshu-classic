/**
 * AI 模型配置 Repository
 * 管理 AI 模型配置的数据库操作
 * 使用 config_json 存储灵活的配置信息
 */
import { getDb } from './database';
import type { AIModelConfig, AIProvider, AIModelGlobalConfig } from '@/views/ai/config/ai-model-config';
import { getCurrentDateTime } from '../../utils/dateUtils';

const TABLE_NAME = 'ai_model_config';
const GLOBAL_CONFIG_PROVIDER = '__GLOBAL__';

// ============ 数据结构定义 ============

interface DbAIModelConfig {
    id: string;
    provider: string;
    enabled: number;         // 0 或 1
    is_default: number;      // 0 或 1
    config_json: string;     // JSON 字符串存储详细配置
    create_time: string;
    update_time: string;
}

// ============ Repository Class ============

export class AIModelConfigRepository {
    /**
     * 初始化默认配置
     * 如果数据库为空，则插入默认配置
     */
    async initDefaultConfigs(defaultConfigs: Record<AIProvider, AIModelConfig>): Promise<void> {
        const db = await getDb();
        const countResult = await db.select(`SELECT COUNT(*) as count FROM ${TABLE_NAME}`) as { count: number }[];

        if (countResult[0].count === 0) {
            console.log('📦 初始化 AI 模型配置...');
            const now = getCurrentDateTime();

            for (const provider of Object.keys(defaultConfigs) as AIProvider[]) {
                const config = defaultConfigs[provider];
                const { enabled, provider: p, ...rest } = config;

                await db.execute(
                    `INSERT INTO ${TABLE_NAME} (id, provider, enabled, is_default, config_json, create_time, update_time) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [
                        crypto.randomUUID(),
                        provider,
                        enabled ? 1 : 0,
                        provider === 'deepseek' ? 1 : 0,  // 默认使用 deepseek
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
    async getAllConfigs(): Promise<{ configs: Record<AIProvider, AIModelConfig>, defaultProvider: AIProvider, globalConfig?: AIModelGlobalConfig }> {
        const db = await getDb();
        const results = await db.select(`SELECT * FROM ${TABLE_NAME}`) as DbAIModelConfig[];

        const configs: Record<string, AIModelConfig> = {};
        let defaultProvider: AIProvider = 'deepseek';
        let globalConfig: AIModelGlobalConfig | undefined;

        if (results.length === 0) {
            return {
                configs: {} as Record<AIProvider, AIModelConfig>,
                defaultProvider
            };
        }

        for (const row of results) {
            const { provider, enabled, is_default, config_json } = row;
            const details = JSON.parse(config_json || '{}');

            if (provider === GLOBAL_CONFIG_PROVIDER) {
                globalConfig = details;
                continue;
            }

            if (is_default) {
                defaultProvider = provider as AIProvider;
            }

            configs[provider] = {
                provider: provider as AIProvider,
                enabled: Boolean(enabled),
                ...details
            } as AIModelConfig;
        }

        return {
            configs: configs as Record<AIProvider, AIModelConfig>,
            defaultProvider,
            globalConfig
        };
    }

    /**
     * 根据 provider 获取配置
     */
    async getConfigByProvider(provider: AIProvider): Promise<AIModelConfig | null> {
        const db = await getDb();
        const results = await db.select(
            `SELECT * FROM ${TABLE_NAME} WHERE provider = ?`,
            [provider]
        ) as DbAIModelConfig[];

        if (results.length === 0) {
            return null;
        }

        const row = results[0];
        const details = JSON.parse(row.config_json || '{}');

        return {
            provider: row.provider as AIProvider,
            enabled: Boolean(row.enabled),
            ...details
        } as AIModelConfig;
    }

    /**
     * 获取全局配置
     */
    async getGlobalConfig(): Promise<AIModelGlobalConfig | null> {
        const db = await getDb();
        const results = await db.select(
            `SELECT * FROM ${TABLE_NAME} WHERE provider = ?`,
            [GLOBAL_CONFIG_PROVIDER]
        ) as DbAIModelConfig[];

        if (results.length === 0) {
            return null;
        }

        const row = results[0];
        return JSON.parse(row.config_json || '{}') as AIModelGlobalConfig;
    }

    /**
     * 保存全局配置
     */
    async saveGlobalConfig(config: AIModelGlobalConfig): Promise<void> {
        const db = await getDb();
        const now = getCurrentDateTime();

        const existing = await db.select(
            `SELECT * FROM ${TABLE_NAME} WHERE provider = ?`,
            [GLOBAL_CONFIG_PROVIDER]
        ) as DbAIModelConfig[];

        if (existing.length > 0) {
            await db.execute(
                `UPDATE ${TABLE_NAME} SET config_json = ?, update_time = ? WHERE provider = ?`,
                [JSON.stringify(config), now, GLOBAL_CONFIG_PROVIDER]
            );
        } else {
            await db.execute(
                `INSERT INTO ${TABLE_NAME} (id, provider, enabled, is_default, config_json, create_time, update_time) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [crypto.randomUUID(), GLOBAL_CONFIG_PROVIDER, 1, 0, JSON.stringify(config), now, now]
            );
        }
    }

    /**
     * 获取默认配置
     */
    async getDefaultConfig(): Promise<AIModelConfig | null> {
        const db = await getDb();
        const results = await db.select(
            `SELECT * FROM ${TABLE_NAME} WHERE is_default = 1 LIMIT 1`
        ) as DbAIModelConfig[];

        if (results.length === 0) {
            return null;
        }

        const row = results[0];
        const details = JSON.parse(row.config_json || '{}');

        return {
            provider: row.provider as AIProvider,
            enabled: Boolean(row.enabled),
            ...details
        } as AIModelConfig;
    }

    /**
     * 保存配置（upsert）
     */
    async saveConfig(config: AIModelConfig): Promise<void> {
        const db = await getDb();
        const { provider, enabled, ...rest } = config;
        const now = getCurrentDateTime();

        // Check if exists
        const existing = await db.select(
            `SELECT * FROM ${TABLE_NAME} WHERE provider = ?`,
            [provider]
        ) as DbAIModelConfig[];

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
     * 设置默认提供商
     */
    async setDefaultProvider(provider: AIProvider): Promise<void> {
        const db = await getDb();

        // Reset all to 0
        await db.execute(`UPDATE ${TABLE_NAME} SET is_default = 0`);

        // Set selected to 1
        await db.execute(
            `UPDATE ${TABLE_NAME} SET is_default = 1 WHERE provider = ?`,
            [provider]
        );
    }

    /**
     * 删除配置
     */
    async deleteConfig(provider: AIProvider): Promise<void> {
        const db = await getDb();
        await db.execute(`DELETE FROM ${TABLE_NAME} WHERE provider = ?`, [provider]);
    }
}

export const aiModelConfigRepo = new AIModelConfigRepository();

// 兼容旧的导出方式
export const getAllConfigs = () => aiModelConfigRepo.getAllConfigs();
export const getConfigByProvider = (provider: AIProvider) => aiModelConfigRepo.getConfigByProvider(provider);
export const getDefaultConfig = () => aiModelConfigRepo.getDefaultConfig();
export const saveConfig = (config: AIModelConfig) => aiModelConfigRepo.saveConfig(config);
export const setDefaultProvider = (provider: AIProvider) => aiModelConfigRepo.setDefaultProvider(provider);
export const deleteConfig = (provider: AIProvider) => aiModelConfigRepo.deleteConfig(provider);

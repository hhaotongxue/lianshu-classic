import { useEffectStore, type EffectType } from '@/core/stores/effectStore.ts';

// 庆祝消息列表
const CELEBRATION_MESSAGES = [
    '完成！', '太棒了！', '恭喜！', '厉害！', 'Nice！',
    '继续加油！', '🎉', '✨', '💪', '真棒！', '优秀！'
];

// 获取随机庆祝消息
const getRandomMessage = (): string => {
    return CELEBRATION_MESSAGES[Math.floor(Math.random() * CELEBRATION_MESSAGES.length)];
};

// 获取随机特效类型
const getRandomEffectType = (): EffectType => {
    const types: EffectType[] = ['rain', 'explosion'];
    return types[Math.floor(Math.random() * types.length)];
};

// 特效配置接口
export interface CelebrateOptions {
    type?: EffectType;
    position?: { x: number; y: number };
    message?: string;
    duration?: number; // 特效持续时间（毫秒）
}

// 全局特效服务
class EffectService {
    private store: ReturnType<typeof useEffectStore> | null = null;

    // 初始化（在 App 挂载后调用）
    init() {
        this.store = useEffectStore();
    }

    // 触发庆祝特效
    celebrate(options: CelebrateOptions = {}): string | null {
        if (!this.store) {
            console.warn('EffectService not initialized. Call init() first.');
            return null;
        }

        const effectType = options.type || getRandomEffectType();
        const message = options.message || getRandomMessage();
        const duration = options.duration || 2500;

        // 添加特效
        const effectId = this.store.addEffect({
            type: effectType,
            position: options.position,
            message
        });

        // 定时移除特效
        setTimeout(() => {
            this.store?.removeEffect(effectId);
        }, duration);

        return effectId;
    }

    // 触发雨落特效
    rain(options: Omit<CelebrateOptions, 'type'> = {}): string | null {
        return this.celebrate({ ...options, type: 'rain' });
    }

    // 触发爆炸特效
    explosion(options: Omit<CelebrateOptions, 'type'> = {}): string | null {
        return this.celebrate({ ...options, type: 'explosion' });
    }

    // 触发超级庆祝特效 (100%完成时)
    // 随机选择三种主题之一：烟花🎆、派对🎉、星空🌟
    megaCelebrate(): string | null {
        const megaTypes: ('mega' | 'megaParty' | 'megaGalaxy')[] = ['mega', 'megaParty', 'megaGalaxy'];
        const randomMega = megaTypes[Math.floor(Math.random() * megaTypes.length)];

        return this.celebrate({
            type: randomMega,
            duration: 5000  // 持续5秒
        });
    }

    // 清除所有特效
    clearAll() {
        this.store?.clearAllEffects();
    }
}

// 导出单例
export const effectService = new EffectService();

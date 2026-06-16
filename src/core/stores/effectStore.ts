import { defineStore } from 'pinia';
import { ref } from 'vue';

// 特效类型
export type EffectType = 'rain' | 'explosion' | 'mega' | 'megaParty' | 'megaGalaxy';

// 单个特效的数据结构
export interface EffectItem {
    id: string;
    type: EffectType;
    position?: { x: number; y: number };
    message?: string;
    createdAt: number;
}

export const useEffectStore = defineStore('effect', () => {
    // 当前活跃的特效列表
    const activeEffects = ref<EffectItem[]>([]);

    // 添加特效
    const addEffect = (effect: Omit<EffectItem, 'id' | 'createdAt'>) => {
        const newEffect: EffectItem = {
            ...effect,
            id: `effect-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            createdAt: Date.now()
        };
        activeEffects.value.push(newEffect);
        return newEffect.id;
    };

    // 移除特效
    const removeEffect = (id: string) => {
        const index = activeEffects.value.findIndex(e => e.id === id);
        if (index !== -1) {
            activeEffects.value.splice(index, 1);
        }
    };

    // 清除所有特效
    const clearAllEffects = () => {
        activeEffects.value = [];
    };

    return {
        activeEffects,
        addEffect,
        removeEffect,
        clearAllEffects
    };
});

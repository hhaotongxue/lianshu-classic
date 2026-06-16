import * as repo from '@/core/data/db/tag-repository';

/**
 * 获取实体绑定的标签列表
 * @param relationType 关联类型（如 "document", "flash", "book"）
 * @param relationId 实体ID
 */
export const getRelationTagsAPI = async (relationType: string, relationId: string) => {
    try {
        const list = await repo.getRelationTags(relationType, relationId);
        return { code: 200, data: list, msg: 'Success' };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

/**
 * 添加标签到实体
 * @param relationType 关联类型
 * @param relationId 实体ID
 * @param tagId 标签ID
 */
export const addRelationTagAPI = async (relationType: string, relationId: string, tagId: string) => {
    try {
        await repo.addRelationTag(relationType, relationId, tagId);
        return { code: 200, msg: 'Success' };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

/**
 * 从实体移除标签
 * @param relationType 关联类型
 * @param relationId 实体ID
 * @param tagId 标签ID
 */
export const removeRelationTagAPI = async (relationType: string, relationId: string, tagId: string) => {
    try {
        await repo.removeRelationTag(relationType, relationId, tagId);
        return { code: 200, msg: 'Success' };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};


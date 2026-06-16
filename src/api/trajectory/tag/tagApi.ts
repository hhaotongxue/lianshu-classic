import * as repo from '@/core/data/db/tag-repository';
import type { TagParam } from './tagData';
import { ModuleType } from '@/core/enums/common/ModuleType';

// ============ Local Repository Methods ============

/**
 * 保存标签（新增或更新）
 */
export const saveTagAPI = async (data: TagParam) => {
    try {
        const id = await repo.saveTag(data);
        return { code: 200, data: { id }, msg: 'Success' };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

/**
 * 批量保存标签
 */
export const saveTagListAPI = async (data: TagParam[]) => {
    try {
        for (const item of data) {
            await repo.saveTag(item);
        }
        return { code: 200, msg: 'Success' };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

/**
 * 保存标签排序
 * 这里简化为按数组顺序更新 sort
 */
export const saveTagListSortAPI = async (ids: (string | undefined)[]) => {
    try {
        // 这需要一个批量更新排序的接口，目前 repo 还没提供
        // 我们可以循环更新，或者暂时忽略，或者增加 repo 方法
        // 简单循环更新：
        for (let i = 0; i < ids.length; i++) {
            const id = ids[i];
            if (id) {
                await repo.saveTag({ id, sort: i + 1 });
            }
        }
        return { code: 200, msg: 'Success' };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

/**
 * 根据ID删除标签
 */
export const deleteTagByIdAPI = async (id: string | undefined) => {
    if (!id) return { code: 400, msg: 'Missing ID' };
    try {
        await repo.deleteTag(id);
        return { code: 200, msg: 'Success' };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

/**
 * 根据ID获取标签详情
 */
export const getTagByIdAPI = async (id: string | null) => {
    if (!id) return { code: 400, msg: 'Missing ID' };
    try {
        const tag = await repo.getTagById(id);
        return { code: 200, data: tag, msg: 'Success' };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

/**
 * 获取标签列表
 */
export const getTagListAPI = async (data: TagParam) => {
    try {
        const list = await repo.getTagList({ tagType: data.tagType });
        return { code: 200, data: list, msg: 'Success' };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

/**
 * 根据标签类型获取标签列表
 */
export const getTagListByTypeAPI = async (tagType?: string | null) => {
    try {
        const list = await repo.getTagList({ tagType });
        return { code: 200, data: list, msg: 'Success' };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

/**
 * 根据标签ID获取该标签下的所有内容（闪念、知识库、文档）
 * 这是一个聚合查询，比较复杂。
 * 为了简化，我们暂时只返回 ID 列表，或者需要补充完整信息。
 * 由于前端可能只需要列表展示，或者依赖其他 API 获取详情。
 * 假设前端需要完整的对象列表。这就需要调用其他 Repo。
 */
import { getTagContent } from '@/core/data/db/tag-repository';
import { queryKnowledgeBaseById, type DbKnowledgeBase } from '@/core/data/db/knowledge-base-repository';
import { queryDocumentById, type DbDocument } from '@/core/data/db/document-repository';
import { queryFlashById, getFlashTagIds, type DbFlash } from '@/core/data/db/flash-repository';
import { getMaterialFileById } from '@/core/data/db/material-file-repository';
import type { Flash } from '@/api/trajectory/flash/flashData';
import type { KnowledgeBase } from '@/api/trajectory/knowledge-base/knowledgeBaseData';

/**
 * 转换闪念数据库实体为前端格式
 */
function flashToFrontend(db: DbFlash, tagIds?: string[]): Flash {
    return {
        id: db.id,
        cultivateType: db.cultivate_type ?? undefined,
        title: db.title ?? undefined,
        contentMd: db.content_md ?? undefined,
        sort: db.sort,
        planId: db.plan_id ?? undefined,
        status: db.status ?? 'todo',
        done: Boolean(db.done),
        doneDate: db.done_date ?? undefined,
        pinned: Boolean(db.pinned),
        pinnedTime: db.pinned_time ?? undefined,
        priority: db.priority,
        createTime: new Date(db.create_time),
        updateTime: new Date(db.update_time),
        tagIds: tagIds || []
    };
}

/**
 * 转换知识库数据库实体为前端格式
 */
function knowledgeBaseToFrontend(db: DbKnowledgeBase): KnowledgeBase {
    return {
        id: db.id,
        cultivateType: db.cultivate_type ?? undefined,
        name: db.name,
        description: db.description ?? undefined,
        cover: db.cover ?? undefined,
        knowledgeBaseStatus: db.knowledge_base_status,
        sort: db.sort,
        frequent: db.frequent,
        createTime: new Date(db.create_time),
        updateTime: new Date(db.update_time),
    };
}

/**
 * 转换文档数据库实体为前端格式
 */
function documentToFrontend(db: DbDocument) {
    return {
        id: db.id,
        cultivateType: db.cultivate_type ?? undefined,
        knowledgeBaseId: db.knowledge_base_id,
        parentId: db.parent_id ?? undefined,
        title: db.title,
        content: db.content ?? undefined,
        contentJson: db.content_json ? JSON.parse(db.content_json) : undefined,
        contentMd: db.content_md ?? undefined,
        wordCount: db.word_count,
        documentStatus: db.document_status,
        sort: db.sort,
        inheritParent: Boolean(db.inherit_parent),
        createTime: new Date(db.create_time),
        updateTime: new Date(db.update_time),
    };
}

export const getTagContentAPI = async (tagId: string) => {
    try {
        const { flashIds, knowledgeBaseIds, documentIds, materialFileIds } = await getTagContent(tagId);

        // Hydrate KnowledgeBases with tags
        const knowledgeBaseList: KnowledgeBase[] = [];
        for (const id of knowledgeBaseIds) {
            const knowledgeBase = await queryKnowledgeBaseById(id);
            if (knowledgeBase) {
                const tags = await repo.getRelationTags(ModuleType.KNOWLEDGE_BASE.value, id);
                const tagIds = tags.map(t => t.id);
                const kbData = knowledgeBaseToFrontend(knowledgeBase);
                knowledgeBaseList.push({ ...kbData, tagIds });
            }
        }

        // Hydrate Documents with tags
        const documentList = [];
        for (const id of documentIds) {
            const doc = await queryDocumentById(id);
            if (doc) {
                const tags = await repo.getRelationTags(ModuleType.DOCUMENT.value, id);
                const tagIds = tags.map(t => t.id);
                const docData = documentToFrontend(doc);
                documentList.push({ ...docData, tagIds });
            }
        }

        // Hydrate Flashes with tags
        const flashList: Flash[] = [];
        for (const id of flashIds) {
            const flash = await queryFlashById(id);
            if (flash) {
                const tagIds = await getFlashTagIds(id);
                flashList.push(flashToFrontend(flash, tagIds));
            }
        }

        // Hydrate MaterialFiles
        const materialFileList = [];
        for (const id of materialFileIds) {
            const file = await getMaterialFileById(id);
            if (file) materialFileList.push(file);
        }

        return {
            code: 200,
            data: {
                tag: await repo.getTagById(tagId),
                flashList,
                knowledgeBaseList,
                documentList,
                materialFileList
            },
            msg: 'Success'
        };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};


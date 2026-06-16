/**
 * 知识库 API（直接数据库版本）
 */
import { ResponseData } from "@/api/common/commonData.ts";
import {
    KnowledgeBase,
    KnowledgeBaseData,
    KnowledgeBaseListData,
    KnowledgeBaseParam
} from "@/api/trajectory/knowledge-base/knowledgeBaseData.ts";
import request from "@/core/utils/request.ts"; // 用于公共 API

// 导入 Repository 操作
import {
    queryKnowledgeBases,
    queryKnowledgeBaseById,
    insertKnowledgeBase,
    updateKnowledgeBase,
    deleteKnowledgeBase,
    toggleKnowledgeBaseFrequent,
    updateKnowledgeBaseSorts,
    type DbKnowledgeBase,
} from '@/core/data/db/knowledge-base-repository';

// 导入权限相关操作
import {
    softDeleteResourceAudienceGroupsByResource,
    softDeleteDocumentAudienceByKnowledgeBase
} from '@/core/data/db/resource-audience-group-repository';

// ============ 数据转换 ============

/**
 * 转换数据库实体为前端格式（KnowledgeBase）
 */
function toFrontend(db: DbKnowledgeBase): KnowledgeBase {
    return {
        id: db.id,
        cultivateType: db.cultivate_type ?? undefined,
        name: db.name,
        description: db.description ?? undefined,
        cover: db.cover ?? undefined,
        knowledgeBaseStatus: db.knowledge_base_status,
        sort: db.sort,
        frequent: db.frequent,  // 保持数字类型：0 或 1
        createTime: new Date(db.create_time),
        updateTime: new Date(db.update_time),
        groupType: db.group_type ?? undefined,  // 添加权限类型
    };
}

// ============ API 函数 ============

/**
 * 保存知识库（新增或更新）
 */
export const saveKnowledgeBaseAPI = async (data: KnowledgeBaseParam): Promise<ResponseData> => {
    try {
        let kbId = data.id;

        if (kbId) {
            const existing = await queryKnowledgeBaseById(kbId);
            if (existing) {
                // 更新
                await updateKnowledgeBase(kbId, data);
            } else {
                // ID存在但没找到记录，当作新增
                kbId = await insertKnowledgeBase(data);
            }
        } else {
            // 新增
            kbId = await insertKnowledgeBase(data);
        }

        return { code: 200, msg: 'Success', data: { id: kbId } };
    } catch (error: any) {
        console.error('Save knowledge base failed:', error);
        return { code: 500, msg: `Failed to save knowledge base: ${error.message || error}` };
    }
};

/**
 * 批量保存知识库
 */
export const saveKnowledgeBaseListAPI = async (data: KnowledgeBaseParam[]): Promise<ResponseData> => {
    try {
        for (const kb of data) {
            await saveKnowledgeBaseAPI(kb);
        }
        return { code: 200, msg: 'Success' };
    } catch (error) {
        console.error('Save knowledge base list failed:', error);
        return { code: 500, msg: 'Failed to save knowledge base list' };
    }
};

/**
 * 批量保存排序
 */
export const saveKnowledgeBaseListSortAPI = async (ids: (string | undefined)[]): Promise<ResponseData> => {
    try {
        const updates = ids
            .filter((id): id is string => id !== undefined)
            .map((id, index) => ({ id, sort: index }));

        await updateKnowledgeBaseSorts(updates);
        return { code: 200, msg: 'Success' };
    } catch (error) {
        console.error('Save knowledge base list sort failed:', error);
        return { code: 500, msg: 'Failed to save knowledge base list sort' };
    }
};

/**
 * 更新常用状态
 */
export const updateKnowledgeBaseFrequentAPI = async (id: string, frequent: number): Promise<ResponseData> => {
    try {
        await toggleKnowledgeBaseFrequent(id, frequent);
        return { code: 200, msg: 'Success' };
    } catch (error) {
        console.error('Update knowledge base frequent failed:', error);
        return { code: 500, msg: 'Failed to update knowledge base frequent' };
    }
};

/**
 * 获取知识库列表
 */
export const getKnowledgeBaseListAPI = async (data?: KnowledgeBaseParam): Promise<KnowledgeBaseListData> => {
    try {
        const knowledgeBases = await queryKnowledgeBases({
            deleted: false,
            knowledgeBaseStatus: data?.knowledgeBaseStatus,
            frequent: data?.frequent,
        });

        const result = knowledgeBases.map(kb => toFrontend(kb));

        return { code: 200, msg: 'Success', data: result };
    } catch (error) {
        console.error('Get knowledge base list failed:', error);
        return { code: 500, msg: 'Failed to get knowledge base list', data: [] };
    }
};

/**
 * 根据ID获取知识库
 */
export const getKnowledgeBaseByIdAPI = async (id: string | null): Promise<KnowledgeBaseData> => {
    if (!id) {
        return { code: 400, msg: 'ID is required', data: {} as KnowledgeBase };
    }

    try {
        const kb = await queryKnowledgeBaseById(id);
        if (!kb) {
            return { code: 404, msg: 'Knowledge base not found', data: {} as KnowledgeBase };
        }

        return { code: 200, msg: 'Success', data: toFrontend(kb) };
    } catch (error) {
        console.error('Get knowledge base by id failed:', error);
        return { code: 500, msg: 'Failed to get knowledge base', data: {} as KnowledgeBase };
    }
};

/**
 * 删除知识库（软删除）
 * 同时删除知识库的权限记录和该知识库下所有文档的权限记录
 */
export const deleteKnowledgeBaseByIdAPI = async (id: string | undefined): Promise<ResponseData> => {
    if (!id) {
        return { code: 400, msg: 'ID is required' };
    }

    try {
        // 1. 先删除知识库本身
        await deleteKnowledgeBase(id);

        // 2. 再删除知识库的权限记录
        await softDeleteResourceAudienceGroupsByResource('KNOWLEDGE_BASE', id);

        // 3. 最后删除该知识库下所有文档的权限记录
        await softDeleteDocumentAudienceByKnowledgeBase(id);

        return { code: 200, msg: 'Success' };
    } catch (error) {
        console.error('Delete knowledge base failed:', error);
        return { code: 500, msg: 'Failed to delete knowledge base' };
    }
};

// ============ 公共 API 函数（远程调用）============

enum API {
    // Public APIs
    GET_PUBLIC_KNOWLEDGE_BASES_BY_USERNAME_API = '/cultivation/book/public/getByUsername',
    GET_PUBLIC_KNOWLEDGE_BASE_DETAIL_API = '/cultivation/book/public/getDetail',
}

/**
 * 根据用户名获取公共知识库列表
 */
export const getPublicKnowledgeBasesByUsernameAPI = (username: string) =>
    request.get<any, KnowledgeBaseListData>(API.GET_PUBLIC_KNOWLEDGE_BASES_BY_USERNAME_API, { params: { username } });

/**
 * 获取公共知识库详情
 */
export const getPublicKnowledgeBaseDetailAPI = (username: string, knowledgeBaseId: string) =>
    request.get<any, KnowledgeBaseData>(API.GET_PUBLIC_KNOWLEDGE_BASE_DETAIL_API, { params: { username, bookId: knowledgeBaseId } });

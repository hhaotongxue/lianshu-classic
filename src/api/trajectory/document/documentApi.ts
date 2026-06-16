/**
 * 文档 API（直接数据库版本）
 */
import { ResponseData } from "@/api/common/commonData.ts";
import {
    Document,
    DocumentData,
    DocumentListData,
    DocumentParam
} from "@/api/trajectory/document/documentData.ts";
import request from "@/core/utils/request.ts"; // 用于公共 API

// 导入 Document Repository 操作（直接走 DB）
import {
    queryDocuments,
    queryDocumentById,
    queryDocumentWithChildren,
    insertDocument,
    updateDocument,
    deleteDocument,
    updateDocumentSortAndParent,
    type DbDocument
} from '@/core/data/db/document-repository';

// 导入权限继承函数
import { inheritKnowledgeBaseAudienceForDocument } from '@/api/trajectory/visibility/visibilityApi';

// 导入权限删除函数
import { softDeleteResourceAudienceGroupsByResource } from '@/core/data/db/resource-audience-group-repository';

// 导入权限查询函数
import { getResourceAudienceGroupsByResource } from '@/core/data/db/resource-audience-group-repository';

// ============ 数据转换 ============

/**
 * 转换数据库实体为前端格式（Document）
 */
function dbToDocument(db: DbDocument): DocumentParam {
    return {
        id: db.id,
        cultivateType: db.cultivate_type ?? undefined,
        knowledgeBaseId: db.knowledge_base_id,
        parentId: db.parent_id || '0', // 后端习惯用 '0' 表示根节点，本地可能存 null
        title: db.title,
        cover: db.cover ?? undefined,
        summary: db.summary ?? undefined,
        content: db.content ?? undefined,
        contentJson: db.content_json ? JSON.parse(db.content_json) : undefined,
        contentMd: db.content_md ?? undefined,
        wordCount: db.word_count,
        documentStatus: db.document_status,
        sort: db.sort,
        inheritParent: Boolean(db.inherit_parent),
        createTime: new Date(db.create_time),
        updateTime: new Date(db.update_time),
    } as any;
}

// ============ API 函数 ============

/**
 * 保存文档（新增或更新）
 */
export const saveDocumentAPI = async (data: DocumentParam): Promise<ResponseData> => {
    try {
        let id = data.id;
        // Map frontend fields (e.g. parentId '0' -> null)
        const repoData = {
            ...data,
            parentId: (data.parentId === '0' || data.parentId === '') ? null : data.parentId,
        };

        if (id) {
            const existing = await queryDocumentById(id);
            if (existing) {
                await updateDocument(id, repoData);
            } else {
                id = await insertDocument({ ...repoData, id });
                // 新建文档，继承知识库权限
                if (repoData.knowledgeBaseId) {
                    await inheritKnowledgeBaseAudienceForDocument(id, repoData.knowledgeBaseId);
                }
            }
        } else {
            id = await insertDocument(repoData);
            // 新建文档，继承知识库权限
            if (repoData.knowledgeBaseId) {
                await inheritKnowledgeBaseAudienceForDocument(id, repoData.knowledgeBaseId);
            }
        }
        return { code: 200, msg: 'Success', data: { id } };
    } catch (error: any) {
        console.error('Save Document Failed:', error);
        return { code: 500, msg: error.message || 'Failed to save document' };
    }
};

/**
 * 批量保存文档
 */
export const saveDocumentListAPI = async (data: DocumentParam[]): Promise<ResponseData> => {
    try {
        for (const item of data) {
            await saveDocumentAPI(item);
        }
        return { code: 200, msg: 'Success' };
    } catch (error: any) {
        return { code: 500, msg: error.message };
    }
};


/**
 * 保存文档排序（树形结构排序）
 */
export const saveDocumentSortAPI = async (data: { id: string, sort: number | null, parentId: string }[]): Promise<ResponseData> => {
    try {
        for (const item of data) {
            if (item.id) {
                // 使用专用排序函数，不刷新 update_time
                const parentId = (item.parentId === '0' || item.parentId === '') ? null : item.parentId;
                await updateDocumentSortAndParent(item.id, item.sort, parentId);
            }
        }
        return { code: 200, msg: 'Success' };
    } catch (error: any) {
        return { code: 500, msg: error.message };
    }
};

/**
 * 获取文档列表
 */
export const getDocumentListAPI = async (data: DocumentParam): Promise<DocumentListData> => {
    try {
        let parentId: string | null | undefined = data.parentId;
        if (parentId === '0' || parentId === '') parentId = null; // 查询根节点

        const list = await queryDocuments({
            knowledgeBaseId: data.knowledgeBaseId,
            parentId: parentId,
            deleted: false
        });

        // 转换文档并查询每个文档的公开状态
        const documents = await Promise.all(list.map(async (dbDoc) => {
            const doc = dbToDocument(dbDoc);

            // 查询文档的公开状态
            if (doc.id) {
                const groups = await getResourceAudienceGroupsByResource('DOCUMENT', doc.id);
                if (groups && groups.length > 0) {
                    doc.groupType = groups[0].group_type;
                }
            }

            return doc;
        }));

        return {
            code: 200,
            msg: 'Success',
            data: documents
        };
    } catch (error: any) {
        console.error('Get Document List Failed:', error);
        return { code: 500, msg: error.message, data: [] };
    }
};

/**
 * 根据ID获取文档（直接从 DB 获取 contentMd）
 */
export const getDocumentByIdAPI = async (id: string | null): Promise<DocumentData> => {
    if (!id) return { code: 400, msg: 'ID required', data: {} as any };
    try {
        const dbItem = await queryDocumentById(id);
        if (!dbItem) return { code: 404, msg: 'Not found', data: {} as any };
        return { code: 200, msg: 'Success', data: dbToDocument(dbItem) };
    } catch (error: any) {
        return { code: 500, msg: error.message, data: {} as any };
    }
};

/**
 * 删除文档
 * 同时删除文档的权限记录
 */
export const deleteDocumentByIdAPI = async (id: string | undefined): Promise<ResponseData> => {
    if (!id) return { code: 400, msg: 'ID required' };
    try {
        // 1. 先删除文档本身
        await deleteDocument(id);

        // 2. 再删除文档的权限记录
        await softDeleteResourceAudienceGroupsByResource('DOCUMENT', id);

        return { code: 200, msg: 'Success' };
    } catch (error: any) {
        return { code: 500, msg: error.message };
    }
};

/**
 * 根据ID获取文档及其所有子文档（树形结构）
 */
export const getDocumentWithChildrenAPI = async (id: string | null): Promise<DocumentData> => {
    if (!id) return { code: 400, msg: 'ID required', data: {} as any };

    try {
        const dbItem = await queryDocumentWithChildren(id);
        if (!dbItem) return { code: 404, msg: 'Not found', data: {} as any };

        // 递归转换 DbDocument 树为 DocumentParam 树，并查询公开状态
        const convertTree = async (db: DbDocument & { children?: DbDocument[] }): Promise<any> => {
            const doc = dbToDocument(db);

            // 查询文档的公开状态
            if (doc.id) {
                const groups = await getResourceAudienceGroupsByResource('DOCUMENT', doc.id);
                if (groups && groups.length > 0) {
                    doc.groupType = groups[0].group_type;
                }
            }

            if (db.children && db.children.length > 0) {
                doc.children = await Promise.all(db.children.map(child => convertTree(child)));
            }
            return doc;
        };

        const result = await convertTree(dbItem);

        return { code: 200, msg: 'Success', data: result };
    } catch (error: any) {
        console.error('[documentApi] 查询失败:', error);
        return { code: 500, msg: error.message, data: {} as any };
    }
};

// ============ 公共 API 函数（远程调用）============

enum API {
    GET_PUBLIC_DOCUMENT_LIST_API = '/cultivation/document/public/getList',
    GET_PUBLIC_DOCUMENT_BY_ID_API = '/cultivation/document/public/getById',
}

/**
 * 获取公共文档列表
 */
export const getPublicDocumentListAPI = (knowledgeBaseId: string) =>
    request.get<any, DocumentListData>(API.GET_PUBLIC_DOCUMENT_LIST_API, { params: { bookId: knowledgeBaseId } });

/**
 * 根据ID获取公共文档
 */
export const getPublicDocumentByIdAPI = (id: string) =>
    request.get<any, DocumentData>(API.GET_PUBLIC_DOCUMENT_BY_ID_API, { params: { id } });

/**
 * 移动文档到其他知识库（直接操作 DB）
 * @param documentId 要移动的文档ID
 * @param targetKnowledgeBaseId 目标知识库ID
 * @param targetParentId 目标父文档ID（null表示放在根级别）
 */
export const moveDocumentToKnowledgeBaseAPI = async (
    documentId: string,
    targetKnowledgeBaseId: string,
    targetParentId: string | null
): Promise<ResponseData> => {
    try {
        // 1. 查询当前文档及所有子文档
        const docWithChildren = await queryDocumentWithChildren(documentId);
        if (!docWithChildren) {
            return { code: 404, msg: '文档不存在' };
        }

        // 2. 准备更新数据
        const updates: Array<{ id: string; data: any }> = [];

        // 2.1 更新被移动的文档
        updates.push({
            id: documentId,
            data: {
                knowledgeBaseId: targetKnowledgeBaseId,
                parentId: targetParentId,
                sort: 0 // 放在最前面
            }
        });

        // 2.2 递归收集所有子文档，只改知识库ID
        const collectChildren = (doc: DbDocument & { children?: DbDocument[] }) => {
            if (doc.children && doc.children.length > 0) {
                doc.children.forEach(child => {
                    updates.push({
                        id: child.id,
                        data: {
                            knowledgeBaseId: targetKnowledgeBaseId
                            // parentId 和 sort 都不变
                        }
                    });
                    collectChildren(child);
                });
            }
        };
        collectChildren(docWithChildren);

        // 3. 批量更新
        for (const update of updates) {
            await updateDocument(update.id, update.data);
        }

        return { code: 200, msg: '移动成功' };
    } catch (error: any) {
        console.error('移动文档失败:', error);
        return { code: 500, msg: error.message || '移动失败' };
    }
};

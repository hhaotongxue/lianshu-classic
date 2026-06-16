/**
 * 文档数据类型定义
 */
import { ResponseData } from "@/api/common/commonData.ts";
import { DocumentStatus as DocumentStatusEnum } from "@/core/enums";

/**
 * 文档状态选项
 */
export const DOCUMENT_STATUS_OPTIONS = [
    { value: DocumentStatusEnum.IN_PROGRESS.value, label: DocumentStatusEnum.IN_PROGRESS.name, color: '#3b82f6' },
    { value: DocumentStatusEnum.COMPLETED.value, label: DocumentStatusEnum.COMPLETED.name, color: '#22c55e' },
    { value: DocumentStatusEnum.DEPRECATED.value, label: DocumentStatusEnum.DEPRECATED.name, color: '#94a3b8' }
];

/**
 * 获取文档状态标签
 */
export function getDocumentStatusLabel(status: string | null | undefined): string {
    const option = DOCUMENT_STATUS_OPTIONS.find(opt => opt.value === status);
    return option?.label || '进行中';
}

/**
 * 获取文档状态颜色
 */
export function getDocumentStatusColor(status: string | null | undefined): string {
    const option = DOCUMENT_STATUS_OPTIONS.find(opt => opt.value === status);
    return option?.color || '#3b82f6';
}

/**
 * 文档实体接口
 */
export interface Document {
    id?: string;
    userId?: string;
    cultivateType?: string | null;  // 修炼类别
    knowledgeBaseId?: string; // 所属知识库id (原 bookId)
    title?: string; // 文档标题
    cover?: string; // 文档封面
    summary?: string; // 文档摘要
    content?: string; // 文档内容（纯文本）
    contentJson?: any; // 文档内容（JSON格式）
    contentMd?: string; // 文档内容（Markdown格式）
    wordCount?: number | null; // 文档字数（纯文本字符数）
    documentStatus?: string | null; // 状态
    isPrivate?: boolean | null; // 私密状态
    parentId?: string; // 父级id（顶层的为0）
    sort?: number | null; // 排序
    children?: Document[]; // 子文档列表（树形结构）
    createTime?: Date;
    updateTime?: Date;
    deleteTime?: Date;
    tagIds?: string[];  // 关联的标签ID列表
    groupType?: string | null;  // 权限类型：PUBLIC, PRIVATE, AUDIENCE
}

export interface DocumentParam extends Document {

}

export interface DocumentData extends ResponseData {
    data: Document;
}

export interface DocumentListData extends ResponseData {
    data: Document[];
}

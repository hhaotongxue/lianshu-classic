/**
 * 知识库数据类型定义
 */
import { ResponseData } from "@/api/common/commonData.ts";

/**
 * 知识库状态枚举
 */
export const KnowledgeBaseStatus = {
    IN_PROGRESS: 'IN_PROGRESS',  // 进行中
    COMPLETED: 'COMPLETED',      // 完成
    DEPRECATED: 'DEPRECATED'     // 废弃
} as const;

/**
 * 知识库状态选项
 */
export const KNOWLEDGE_BASE_STATUS_OPTIONS = [
    { value: KnowledgeBaseStatus.IN_PROGRESS, label: '进行中', color: '#3b82f6' },
    { value: KnowledgeBaseStatus.COMPLETED, label: '完成', color: '#22c55e' },
    { value: KnowledgeBaseStatus.DEPRECATED, label: '废弃', color: '#94a3b8' }
];

/**
 * 获取知识库状态标签
 */
export function getKnowledgeBaseStatusLabel(status: string | null | undefined): string {
    const option = KNOWLEDGE_BASE_STATUS_OPTIONS.find(opt => opt.value === status);
    return option?.label || '进行中';
}

/**
 * 获取知识库状态颜色
 */
export function getKnowledgeBaseStatusColor(status: string | null | undefined): string {
    const option = KNOWLEDGE_BASE_STATUS_OPTIONS.find(opt => opt.value === status);
    return option?.color || '#3b82f6';
}

/**
 * 知识库实体接口
 */
export interface KnowledgeBase {
    id?: string;
    cultivateType?: string | null;
    name?: string;
    description?: string;
    cover?: string;
    knowledgeBaseStatus?: string;  // 改名：bookStatus -> knowledgeBaseStatus
    sort?: number | null;
    frequent?: number | null;  // 0=不常用, 1=常用
    createTime?: Date;
    updateTime?: Date;
    tagIds?: string[];  // 关联的标签ID列表
    groupType?: string | null;  // 权限类型：PUBLIC, PRIVATE, AUDIENCE
}

export interface KnowledgeBaseParam extends KnowledgeBase {
    pageNum?: number;
    pageSize?: number;
}

export interface KnowledgeBaseData extends ResponseData {
    data: KnowledgeBase;
}

export interface KnowledgeBaseListData extends ResponseData {
    data: KnowledgeBase[];
}

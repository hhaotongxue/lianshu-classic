import { ResponseData } from "@/api/common/commonData"
import type { Flash } from '../flash/flashData'
import type { KnowledgeBase } from '../knowledge-base/knowledgeBaseData'
import type { Document } from '../book/bookData'
import type { DbMaterialFile } from '@/core/data/db/material-file-repository'

/**
 * 标签实体
 */
export interface Tag {
    id?: string
    userId?: string
    name?: string
    color?: string
    tagType?: string | null
    sort?: number | null
    description?: string
    createTime?: Date
    updateTime?: Date
    deleteTime?: Date
}

/**
 * 标签参数
 */
export interface TagParam extends Tag {
    // 可以添加额外的查询参数
}

/**
 * 标签单个响应
 */
export interface TagData extends ResponseData {
    data: Tag
}

/**
 * 标签列表响应
 */
export interface TagListData extends ResponseData {
    data: Tag[]
}

/**
 * 标签内容聚合实体
 */
export interface TagContent {
    tag: Tag
    flashList: Flash[]
    knowledgeBaseList: KnowledgeBase[]
    documentList: Document[]
    materialFileList: DbMaterialFile[]
}

/**
 * 标签内容响应
 */
export interface TagContentData extends ResponseData {
    data: TagContent
}

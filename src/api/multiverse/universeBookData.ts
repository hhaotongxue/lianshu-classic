import { ResponseData } from "@/api/common/commonData.ts";

/**
 * 世界-知识库关联实体
 */
export interface UniverseBook {
    id?: string;
    universeId?: string;
    bookId?: string;
    userId?: string;
    sort?: number;
    status?: number;
    remark?: string;
    createTime?: Date;
    updateTime?: Date;
    deleteTime?: Date;
}

/**
 * 世界-知识库关联VO
 */
export interface UniverseBookVo extends UniverseBook {
    bookName?: string;
    bookDescription?: string;
    bookCover?: string;
    bookUserId?: string;
    bookUserName?: string;
}

/**
 * 世界-知识库关联参数
 */
export interface UniverseBookParam {
    universeId: string;
    bookIds?: string[];
    keyword?: string;
    pageNum?: number;
    pageSize?: number;
}

/**
 * 知识库绑定列表响应
 */
export interface UniverseBookListData extends ResponseData {
    data?: UniverseBookVo[];
}

/**
 * 可绑定知识库列表响应
 */
export interface AvailableBooksData extends ResponseData {
    data?: any[];
}

/**
 * 权限检查响应
 */
export interface BindPermissionData extends ResponseData {
    data?: boolean;
}

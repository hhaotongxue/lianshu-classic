/**
 * 世界内容相关的数据类型定义
 */

/**
 * 内容实体
 */
export interface UniverseContent {
    id?: string;
    universeId?: string;
    userId?: string;
    contentType?: string;
    title?: string;
    content?: string;
    images?: string;
    files?: string;
    likeCount?: number;
    commentCount?: number;
    favoriteCount?: number;
    shareCount?: number;
    viewCount?: number;
    weight?: number;
    isTop?: number;
    status?: number;
    createTime?: string;
    updateTime?: string;
    deleteTime?: string;
}

/**
 * 内容值对象（用于展示）
 */
export interface UniverseContentVo extends UniverseContent {
    userName?: string;
    userAvatar?: string;
    isLiked?: boolean;
    isFavorited?: boolean;
    hotComment?: any;
}

/**
 * 内容参数（用于查询和提交）
 */
export interface UniverseContentParam {
    id?: string;
    universeId?: string;
    userId?: string;
    contentType?: string;
    title?: string;
    content?: string;
    images?: string;
    files?: string;
    pageNum?: number;
    pageSize?: number;
    sortType?: string; // latest, recommended
}

/**
 * 内容数据响应
 */
export interface UniverseContentData {
    code: number;
    message: string;
    data: UniverseContentVo;
}

/**
 * 内容列表数据响应
 */
export interface UniverseContentListData {
    code: number;
    message: string;
    data: UniverseContentVo[];
}

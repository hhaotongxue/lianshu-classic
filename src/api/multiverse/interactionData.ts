/**
 * 交互相关的数据类型定义
 */

/**
 * 评论实体
 */
export interface InteractionComment {
    id?: string;
    userId?: string;
    targetType?: string; // CONTENT, UNIVERSE, etc.
    targetId?: string;
    parentCommentId?: string;
    replyToUserId?: string;
    content?: string;
    images?: string;
    likeCount?: number;
    replyCount?: number;
    status?: number;
    createTime?: string;
    updateTime?: string;
    deleteTime?: string;
}

/**
 * 评论值对象（用于展示）
 */
export interface InteractionCommentVo extends InteractionComment {
    userName?: string;
    userAvatar?: string;
    replyToUserName?: string;
    isLiked?: boolean;
    replyList?: InteractionCommentVo[];
}

/**
 * 评论参数（用于查询和提交）
 */
export interface InteractionCommentParam {
    id?: string;
    userId?: string;
    targetType?: string;
    targetId?: string;
    parentCommentId?: string;
    replyToUserId?: string;
    content?: string;
    images?: string;
    pageNum?: number;
    pageSize?: number;
}

/**
 * 评论数据响应
 */
export interface InteractionCommentData {
    code: number;
    message: string;
    data: InteractionCommentVo;
}

/**
 * 评论列表数据响应
 */
export interface InteractionCommentListData {
    code: number;
    message: string;
    data: InteractionCommentVo[];
}

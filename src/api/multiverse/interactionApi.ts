import request from "@/core/utils/request.ts";
import { ResponseData } from "@/api/common/commonData.ts";
import {
    InteractionCommentParam,
    InteractionCommentData,
    InteractionCommentListData
} from "@/api/multiverse/interactionData.ts";

enum API {
    LIKE_API = '/multiverse/interaction/like',
    UNLIKE_API = '/multiverse/interaction/unlike',
    FAVORITE_API = '/multiverse/interaction/favorite',
    UNFAVORITE_API = '/multiverse/interaction/unfavorite',
    ADD_COMMENT_API = '/multiverse/interaction/comment/add',
    DELETE_COMMENT_API = '/multiverse/interaction/comment/delete',
    GET_COMMENT_LIST_API = '/multiverse/interaction/comment/list',
    TOGGLE_COMMENT_LIKE_API = '/multiverse/interaction/comment/like',
}

/**
 * 点赞
 * @param targetType - 目标类型，如 'CONTENT', 'UNIVERSE' 等
 * @param targetId - 目标ID
 */
export const likeAPI = (targetType: string, targetId: string) =>
    request.post<any, ResponseData>(API.LIKE_API, { targetType, targetId });

/**
 * 取消点赞
 * @param targetType - 目标类型，如 'CONTENT', 'UNIVERSE' 等
 * @param targetId - 目标ID
 */
export const unlikeAPI = (targetType: string, targetId: string) =>
    request.post<any, ResponseData>(API.UNLIKE_API, { targetType, targetId });

/**
 * 收藏
 * @param targetType - 目标类型，如 'CONTENT', 'UNIVERSE' 等
 * @param targetId - 目标ID
 */
export const favoriteAPI = (targetType: string, targetId: string) =>
    request.post<any, ResponseData>(API.FAVORITE_API, { targetType, targetId });

/**
 * 取消收藏
 * @param targetType - 目标类型，如 'CONTENT', 'UNIVERSE' 等
 * @param targetId - 目标ID
 */
export const unfavoriteAPI = (targetType: string, targetId: string) =>
    request.post<any, ResponseData>(API.UNFAVORITE_API, { targetType, targetId });

/**
 * 添加评论
 */
export const addCommentAPI = (data: InteractionCommentParam) =>
    request.post<any, ResponseData>(API.ADD_COMMENT_API, data);

/**
 * 删除评论
 */
export const deleteCommentAPI = (id: string) =>
    request.post<any, ResponseData>(API.DELETE_COMMENT_API, { id });

/**
 * 获取评论列表
 */
export const getCommentListAPI = (data: InteractionCommentParam) =>
    request.post<any, InteractionCommentListData>(API.GET_COMMENT_LIST_API, data);

/**
 * 点赞/取消点赞评论
 */
export const toggleCommentLikeAPI = (commentId: string) =>
    request.post<any, ResponseData>(API.TOGGLE_COMMENT_LIKE_API, { commentId });

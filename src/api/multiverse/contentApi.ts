import request from "@/core/utils/request.ts";
import { ResponseData } from "@/api/common/commonData.ts";
import {
    UniverseContentParam,
    UniverseContentData,
    UniverseContentListData
} from "@/api/multiverse/contentData.ts";

enum API {
    PUBLISH_CONTENT_API = '/multiverse/content/publish',
    UPDATE_CONTENT_API = '/multiverse/content/update',
    DELETE_CONTENT_API = '/multiverse/content/delete',
    GET_CONTENT_DETAIL_API = '/multiverse/content/detail',
    GET_CONTENT_LIST_API = '/multiverse/content/list',
}

/**
 * 发布内容
 */
export const publishContentAPI = (data: UniverseContentParam) =>
    request.post<any, ResponseData>(API.PUBLISH_CONTENT_API, data);

/**
 * 更新内容
 */
export const updateContentAPI = (data: UniverseContentParam) =>
    request.post<any, ResponseData>(API.UPDATE_CONTENT_API, data);

/**
 * 删除内容
 */
export const deleteContentAPI = (id: string) =>
    request.delete<any, ResponseData>(API.DELETE_CONTENT_API, { params: { id } });

/**
 * 获取内容详情
 */
export const getContentDetailAPI = (id: string) =>
    request.get<any, UniverseContentData>(API.GET_CONTENT_DETAIL_API, { params: { id } });

/**
 * 获取内容列表
 */
export const getContentListAPI = (data: UniverseContentParam) =>
    request.post<any, UniverseContentListData>(API.GET_CONTENT_LIST_API, data);

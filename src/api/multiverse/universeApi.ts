import request from "@/core/utils/request.ts";
import { ResponseData } from "@/api/common/commonData.ts";
import { UniverseParam, UniverseData, UniverseListData } from "@/api/multiverse/universeData.ts";

enum API {
    // Universe APIs
    CREATE_UNIVERSE_API = '/multiverse/universe/create',
    UPDATE_UNIVERSE_API = '/multiverse/universe/update',
    DELETE_UNIVERSE_API = '/multiverse/universe/delete',
    GET_UNIVERSE_DETAIL_API = '/multiverse/universe/detail',
    GET_UNIVERSE_LIST_API = '/multiverse/universe/list',
    JOIN_UNIVERSE_API = '/multiverse/universe/join',
    QUIT_UNIVERSE_API = '/multiverse/universe/quit',
    GET_MY_CREATED_UNIVERSES_API = '/multiverse/universe/my-created',
    GET_MY_JOINED_UNIVERSES_API = '/multiverse/universe/my-joined',
    GET_HOT_UNIVERSES_API = '/multiverse/universe/hot',
    GET_RECOMMENDED_UNIVERSES_API = '/multiverse/universe/recommended',
}

// Universe API methods

/**
 * 创建世界
 */
export const createUniverseAPI = (data: UniverseParam) =>
    request.post<any, ResponseData>(API.CREATE_UNIVERSE_API, data);

/**
 * 更新世界
 */
export const updateUniverseAPI = (data: UniverseParam) =>
    request.post<any, ResponseData>(API.UPDATE_UNIVERSE_API, data);

/**
 * 删除世界
 */
export const deleteUniverseAPI = (id: string) =>
    request.delete<any, ResponseData>(API.DELETE_UNIVERSE_API, { params: { id } });

/**
 * 获取世界详情
 */
export const getUniverseDetailAPI = (id: string) =>
    request.get<any, UniverseData>(API.GET_UNIVERSE_DETAIL_API, { params: { id } });

/**
 * 获取世界列表
 */
export const getUniverseListAPI = (data: UniverseParam) =>
    request.post<any, UniverseListData>(API.GET_UNIVERSE_LIST_API, data);

/**
 * 加入世界
 */
export const joinUniverseAPI = (universeId: string) =>
    request.post<any, ResponseData>(API.JOIN_UNIVERSE_API, null, { params: { universeId } });

/**
 * 退出世界
 */
export const quitUniverseAPI = (universeId: string) =>
    request.post<any, ResponseData>(API.QUIT_UNIVERSE_API, null, { params: { universeId } });

/**
 * 获取我创建的世界列表
 */
export const getMyCreatedUniversesAPI = () =>
    request.get<any, UniverseListData>(API.GET_MY_CREATED_UNIVERSES_API);

/**
 * 获取我加入的世界列表
 */
export const getMyJoinedUniversesAPI = () =>
    request.get<any, UniverseListData>(API.GET_MY_JOINED_UNIVERSES_API);

/**
 * 获取热门世界列表
 */
export const getHotUniversesAPI = (limit: number = 10) =>
    request.get<any, UniverseListData>(API.GET_HOT_UNIVERSES_API, { params: { limit } });

/**
 * 获取推荐世界列表
 */
export const getRecommendedUniversesAPI = (limit: number = 10) =>
    request.get<any, UniverseListData>(API.GET_RECOMMENDED_UNIVERSES_API, { params: { limit } });

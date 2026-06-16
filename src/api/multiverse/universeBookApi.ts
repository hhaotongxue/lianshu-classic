import request from "@/core/utils/request.ts";
import { ResponseData } from "@/api/common/commonData.ts";
import {
    UniverseBookParam,
    UniverseBookListData,
    AvailableBooksData,
    BindPermissionData
} from "@/api/multiverse/universeBookData.ts";

enum API {
    BIND_BOOKS_API = '/multiverse/universe/book/bind',
    UNBIND_BOOK_API = '/multiverse/universe/book/unbind',
    GET_BINDING_LIST_API = '/multiverse/universe/book/list',
    GET_AVAILABLE_BOOKS_API = '/multiverse/universe/book/available',
    CHECK_BIND_PERMISSION_API = '/multiverse/universe/book/check-permission',
}

/**
 * 绑定知识库到世界
 */
export const bindBooksAPI = (data: UniverseBookParam) =>
    request.post<any, ResponseData>(API.BIND_BOOKS_API, data);

/**
 * 解绑知识库
 */
export const unbindBookAPI = (bindingId: string) =>
    request.delete<any, ResponseData>(API.UNBIND_BOOK_API, { params: { bindingId } });

/**
 * 查询世界已绑定的知识库列表
 */
export const getBindingListAPI = (universeId: string) =>
    request.get<any, UniverseBookListData>(API.GET_BINDING_LIST_API, { params: { universeId } });

/**
 * 查询可绑定的知识库列表
 */
export const getAvailableBooksAPI = (data: UniverseBookParam) =>
    request.post<any, AvailableBooksData>(API.GET_AVAILABLE_BOOKS_API, data);

/**
 * 检查用户是否有权限绑定知识库
 */
export const checkBindPermissionAPI = (universeId: string) =>
    request.get<any, BindPermissionData>(API.CHECK_BIND_PERMISSION_API, { params: { universeId } });

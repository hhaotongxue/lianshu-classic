import request from "@/core/utils/request.ts";
import {UploadResponseData, User} from "@/api/admin/user/userData.ts";
import {ResponseData} from "@/api/common/commonData.ts";

enum API {
    // 文档图片上传接口
    UPLOAD_DOCUMENT_PIC = '/admin/oss/uploadDocumentPic',
    // 更新用户信息接口
    UPDATE_USER_URL = '/admin/user/update',
    // 获取当前用户信息接口
    GET_CURRENT_USER_URL = '/admin/user/getCurrentUser',
}

export const uploadDocumentPic = (data: FormData) => request.post<any, UploadResponseData>(API.UPLOAD_DOCUMENT_PIC, data);

// 更新用户信息（后端从token获取用户ID）
export const updateUser = (data: Partial<User>) => request.put<any, ResponseData>(API.UPDATE_USER_URL, data);

// 获取当前用户信息
export const getCurrentUser = () => request.get<any, ResponseData & { data: User }>(API.GET_CURRENT_USER_URL);
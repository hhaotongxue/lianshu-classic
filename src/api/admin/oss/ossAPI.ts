import request from "@/core/utils/request.ts";
import {
    FileUploadResponseData,
    AvatarUploadParam,
    PublicFileUploadParam,
    PrivateFileUploadParam
} from "@/api/admin/oss/ossData.ts";
import { uploadFileToCOS } from "@/core/services/image-sign-service";

enum API {
    // 上传头像接口
    UPLOAD_AVATAR_URL = 'admin/oss/uploadAvatar',
    // 上传公开文件接口
    UPLOAD_PUBLIC_FILE_URL = 'admin/oss/upload-public',
    // 上传私密文件接口
    UPLOAD_PRIVATE_FILE_URL = 'admin/oss/upload-private',
    // 通过URL上传接口
    UPLOAD_FROM_URL = 'admin/oss/upload-from-url'
}

/**
 * 上传头像接口
 * 特点：
 * 1. 限制只能上传图片类型
 * 2. 默认存储在avatar文件夹
 * 3. 设置为公开资源，返回永久访问URL
 * @param avatarFile 头像文件
 * @returns Promise<FileUploadResponseData>
 */
export const uploadAvatar = (avatarFile: File) => {
    const formData = new FormData();
    formData.append('avatar', avatarFile);
    return request.post<any, FileUploadResponseData>(API.UPLOAD_AVATAR_URL, formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
};

/**
 * 上传公开文件接口
 * 适用场景：头像、商品图片、公告文档等任何人都可以访问的文件
 * 特点：
 * 1. 文件设置为公开读权限
 * 2. 返回永久访问URL，无需签名
 * 3. 可以直接在浏览器中访问
 * 4. 适合CDN加速
 * @param file 文件
 * @param folder 文件夹名称
 * @returns Promise<FileUploadResponseData>
 */
export const uploadPublicFile = (file: File, folder: string) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    return request.post<any, FileUploadResponseData>(API.UPLOAD_PUBLIC_FILE_URL, formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
};

/**
 * 上传文章文件接口（专门为文章编辑器使用）
 * 适用场景：文章编辑器中的图片、视频、附件等
 * 特点：
 * 1. 自动存储在document文件夹
 * 2. 设置为私密访问，返回24小时有效期的临时URL
 * 3. 适合编辑器直接插入和显示
 * 4. 使用本地图床配置直接上传
 * @param file 文件
 * @returns Promise<FileUploadResponseData>
 */
export const uploadDocumentFile = async (file: File): Promise<FileUploadResponseData> => {
    try {
        const url = await uploadFileToCOS(file, 'document');
        return {
            code: 200,
            message: '上传成功',
            data: url
        };
    } catch (error: any) {
        throw new Error(error.message || '上传失败');
    }
};

/**
 * 上传私密文件接口
 * 适用场景：用户私人文档、敏感资料、需要权限控制的文件
 * 特点：
 * 1. 文件设置为私有权限
 * 2. 返回带签名的临时访问URL（24小时有效期）
 * 3. URL有时效性，缓存23小时
 * 4. 安全性更高
 * 5. 使用本地图床配置直接上传
 * @param file 文件
 * @param folder 文件夹名称
 * @returns Promise<FileUploadResponseData>
 */
export const uploadPrivateFile = async (file: File, folder: string): Promise<FileUploadResponseData> => {
    try {
        const url = await uploadFileToCOS(file, folder);
        return {
            code: 200,
            message: '上传成功',
            data: url
        };
    } catch (error: any) {
        throw new Error(error.message || '上传失败');
    }
};

/**
 * 通过URL上传文件接口
 * 适用场景：从AI第三方服务器下载图片并上传到自己的OSS
 * 特点：
 * 1. 后端代理下载，避免前端CORS问题
 * 2. 自动识别图片类型
 * 3. 使用私密模式，返回临时URL（更安全）
 * @param url 远程图片URL
 * @param folder 文件夹名称，默认为 "document"
 * @returns Promise<FileUploadResponseData>
 */
export const uploadFromUrl = (url: string, folder: string = 'document') => {
    return request.post<any, FileUploadResponseData>(API.UPLOAD_FROM_URL, {
        url,
        folder
    });
};
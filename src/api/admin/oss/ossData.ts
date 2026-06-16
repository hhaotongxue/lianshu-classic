import {ResponseData} from "@/api/common/commonData.ts";

// 文件上传响应数据类型
export interface FileUploadResponseData extends ResponseData {
    data: string // 返回文件访问URL
}

// 头像上传参数类型
export interface AvatarUploadParam {
    avatar: File
}

// 公开文件上传参数类型
export interface PublicFileUploadParam {
    file: File
    folder: string
}

// 私密文件上传参数类型
export interface PrivateFileUploadParam {
    file: File
    folder: string
}

// OSS文件夹枚举类型
export enum OssFolderEnum {
    AVATAR = 'avatar',
    DOCUMENT = 'document',
    IMAGE = 'image'
} 
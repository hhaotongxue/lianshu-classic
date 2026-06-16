
//登录接口返回用户信息数据
import {ResponseData} from "@/api/common/commonData.ts";


export interface User {
    userId?: number,
    userName?: string,
    nickName?: string,
    phone?: string,
    email?: string,
    sex?: number,
    avatar?: string,
    individualSign?: string,
    status?: string,
}
export interface UserInfo {
    user: User,
    userName: string,
    token: string
}
export interface UserState {
    userInfo: UserInfo
}

export interface UploadResponseData extends ResponseData {
    data: string
}



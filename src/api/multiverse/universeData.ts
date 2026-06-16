/*Universe实体接口*/
import { ResponseData } from "@/api/common/commonData.ts";

export interface Universe {
    id?: string;
    name?: string;
    description?: string;
    coverImage?: string;
    type?: string;
    level?: number | null;
    creatorUserId?: string;
    memberCount?: number;
    contentCount?: number;
    viewCount?: number;
    isPublic?: number; // 1: 公开, 0: 私密
    status?: string;
    tags?: string;
    category?: string;
    createTime?: Date;
    updateTime?: Date;
    deleteTime?: Date;
}

export interface UniverseVo extends Universe {
    creatorUserName?: string;
    isJoined?: boolean;
    userUniverseId?: string;
    userLevel?: number;
    userExperience?: number;
}

export interface UniverseParam extends Universe {
    pageNum?: number;
    pageSize?: number;
    keyword?: string;
    queryType?: string; // my, joined, hot, recommended
}

export interface UniverseData extends ResponseData {
    data: UniverseVo;
}

export interface UniverseListData extends ResponseData {
    data: UniverseVo[];
}

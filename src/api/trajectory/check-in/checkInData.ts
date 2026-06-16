import { ResponseData } from "@/api/common/commonData.ts";

export interface CheckIn {
    id?: string;
    title?: string; // 标题
    content?: string; // 正文
    contentJson?: any; // JSON内容
    tags?: string[]; // 标签，本地使用字符串UUID
    checkInType?: number | null;  // 打卡项目类型
    cultivateType?: string | null;  // 所属类别
    createTime?: string;
    numbers?: number[]; // 打卡具体时间规则
    beginTime?: string; // 开始时间 YYYY-MM-DD
    endTime?: string; // 结束时间 YYYY-MM-DD
    status?: number | null;
    sort?: number; // 排序
}

export interface CheckInDoneRate {
    checkInId?: string | null;
    doneRate?: number | null;
    yesterdayDoneRate?: number | null;
    done?: number | null;
    total?: number | null;
    maxContinuous?: number | null;
    continuous?: number | null;
    doneTotal?: number | null;
}

export interface CheckInParam extends CheckIn {
    operation?: number | null;
}

export interface CheckInData extends ResponseData {
    data: CheckIn
}

export interface CheckInListData extends ResponseData {
    data: CheckIn[]
}

export interface CheckInDoneRateData extends ResponseData {
    data: CheckInDoneRate
}

export interface CheckInDaily {
    id?: string;
    checkInId?: string;
    title?: string;
    content?: string;
    done?: boolean | null;
    checkInType?: number | null;
    cultivateType?: number | null;
    date?: string;
    enabled?: boolean | null;
}

export interface CheckInDailyData extends ResponseData {
    data: CheckInDaily
}

export interface CheckInDailyParam extends CheckInDaily {
    checkInIds?: string[];
    beginTime?: string;
    endTime?: string;
}

export interface CheckInDailyMixVo {
    wishList: CheckInDaily[];
    forceList: CheckInDaily[];
}

export interface CheckInDailyListData extends ResponseData {
    data: CheckInDaily[]
}

/*实体接口*/
import {ResponseData} from "@/api/common/commonData.ts";

export interface Plan {
    id?: string;
    userId?: string;
    cultivateType?: string | null;  // 所属类别
    title?: string; // 标题
    content?: string; // 正文
    done?: boolean | null;  // 打卡状态
    sort?: number | null; // 排序状态
    status?: string | null; // 状态
    endTime?: string;
    createTime?: Date;
    updateTime?: Date;
    deleteTime?: Date;
}

export interface PlanParam extends Plan{

}

export interface PlanData extends ResponseData{
    data: Plan;
}

export interface PlanListData extends ResponseData{
    data: Plan[];
}


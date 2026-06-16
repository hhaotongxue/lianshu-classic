import { ResponseData } from "@/api/common/commonData.ts";

/**
 * 活动日志统计数据
 */
export interface ActivityStatistics {
    checkInCount?: number;      // 打卡完成数
    checkInTotal?: number;       // 打卡总数
    todoCount?: number;          // 待办完成数
    todoTotal?: number;          // 待办总数
    documentCount?: number;      // 文档数
    readingCount?: number;       // 阅读数
    totalCount?: number;         // 总活动数
    totalScore?: number;         // 总得分
}

/**
 * 活动日志详情
 */
export interface ActivityLogVo {
    id?: string;                 // 日志ID
    title?: string;              // 标题
    summary?: string;            // 摘要
    extraData?: any;             // 扩展数据(JSON格式)
    sourceType?: number;         // 来源类型：1=读书,2=打卡,3=文档,4=闪念,5=计划,6=手动
    sourceTypeName?: string;     // 来源类型名称
    sourceId?: string;           // 来源ID
    actionType?: string;         // 行为类型代码
    actionTypeName?: string;     // 行为类型名称
    cultivateType?: string;      // 修炼方向：PHYSICAL=炼体,SKILL=炼技,SPIRITUAL=炼神
    score?: number;              // 得分
    tags?: string[];             // 标签列表
    createTime?: string;         // 创建时间
    completedAt?: string;        // 完成时间
    completed?: boolean;         // 是否已完成
}

/**
 * 按天查询的响应数据
 */
export interface DayActivityData {
    date?: string;               // 日期 yyyy-MM-dd
    statistics?: ActivityStatistics;  // 统计数据
    logs?: ActivityLogVo[];      // 活动日志列表
}

/**
 * 按时间段查询的每日汇总数据
 */
export interface DailySummary {
    date?: string;               // 日期 yyyy-MM-dd
    checkInCount?: number;       // 打卡数
    todoCount?: number;          // 待办数
    documentCount?: number;      // 文档数
    readingCount?: number;       // 阅读数
    totalCount?: number;         // 总活动数
    totalScore?: number;         // 总得分
}

/**
 * 按天查询的响应
 */
export interface DayActivityResponse extends ResponseData {
    data?: DayActivityData;
}

/**
 * 按时间段查询的响应
 */
export interface RangeActivityResponse extends ResponseData {
    data?: DailySummary[];
}

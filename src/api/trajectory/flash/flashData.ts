/**
 * 闪念数据类型定义
 */
import { ResponseData } from "@/api/common/commonData.ts";

/**
 * 状态枚举（使用英文字符串，降低理解负担）
 */
export const FlashStatus = {
    TODO: 'todo',               // 待处理
    IN_PROGRESS: 'in_progress', // 进行中
    DONE: 'done',               // 已完成
} as const;

export type FlashStatusType = typeof FlashStatus[keyof typeof FlashStatus];

/**
 * 优先级枚举
 */
export const FlashPriority = {
    LOW: 1,     // 低优先级
    MEDIUM: 2,  // 中优先级（默认）
    HIGH: 3     // 高优先级
} as const;

/**
 * 闪念实体接口
 */
export interface Flash {
    id?: string;
    userId?: string;
    title?: string;           // 标题（可选）
    content?: string;         // 内容（纯文本）
    contentJson?: any;        // 内容（JSON对象格式）
    contentMd?: string;       // 内容（Markdown格式）
    sort?: number | null;     // 排序
    cultivateType?: string | null;
    groupType?: number | null;
    planId?: string;
    createTime?: Date;
    updateTime?: Date;

    // ========== 状态字段 ==========
    status?: FlashStatusType;       // 状态：todo | in_progress | done
    /** @deprecated 使用 status 替代 */
    done?: boolean | null;          // 是否完成（向后兼容）
    doneDate?: string;              // 完成时间
    taskDate?: string | null;       // 任务日期（YYYY-MM-DD），有值则出现在看板

    // ========== 置顶和优先级字段 ==========
    pinned?: boolean | null;        // 是否置顶
    pinnedTime?: string;              // 置顶时间（用于排序）
    priority?: number | null;       // 优先级 1=低 2=中 3=高

    // ========== 标签字段 ==========
    tagIds?: string[];              // 标签ID列表
}

export interface FlashParam extends Flash {
    pageNum?: number;      // 当前页码（从1开始）
    pageSize?: number;     // 每页大小
    tagId?: string;        // 根据标签过滤
    taskDateStart?: string; // 任务日期范围起始（YYYY-MM-DD，用于看板筛选）
    taskDateEnd?: string;   // 任务日期范围截止（YYYY-MM-DD，用于看板筛选）
    hasTaskDate?: boolean;  // 是否限定任务日期不为空
}

export interface FlashData extends ResponseData {
    data: Flash;
}

export interface FlashListData extends ResponseData {
    data: Flash[];
}

/**
 * 闪念统计数据接口
 */
export interface FlashStats {
    dailyStats: Record<string, number>;  // 每日闪念数量统计（用于热力图）
    todoTotal: number;                   // 未完成总数
    todoDone: number;                    // 今日完成数
    habitTotal: number;                  // 今日打卡总数
    habitDone: number;                   // 今日打卡完成数
}

export interface FlashStatsData extends ResponseData {
    data: FlashStats;
}

/**
 * 热力图统计参数
 */
export interface FlashHeatmapParam {
    startDate: string;  // 起始日期 格式：yyyy-MM-dd
    endDate: string;    // 截止日期 格式：yyyy-MM-dd
}

/**
 * 热力图统计数据接口
 */
export interface FlashHeatmapStats {
    dailyStats: Record<string, number>;  // 每日闪念数量统计
}

export interface FlashHeatmapStatsData extends ResponseData {
    data: FlashHeatmapStats;
}

/**
 * 今日专注统计数据接口
 */
export interface FlashDailyFocusStats {
    todayDone: number;    // 今日完成总数
    todoTotal: number;    // 所有未完成总数
    habitDone: number;    // 今日打卡完成数
    habitTotal: number;   // 今日打卡总数
}

export interface FlashDailyFocusStatsData extends ResponseData {
    data: FlashDailyFocusStats;
}

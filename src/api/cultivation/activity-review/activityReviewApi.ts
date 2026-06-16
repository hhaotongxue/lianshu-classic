import request from "@/core/utils/request.ts";
import {
    DayActivityResponse,
    RangeActivityResponse
} from "@/api/cultivation/activity-review/activityReviewData.ts";

/**
 * 活动回顾API接口枚举
 */
enum API {
    // 按天查询 - 获取某一天的详细活动
    ACTIVITY_DAY = '/cultivation/activity-review/day',

    // 按时间段查询 - 获取多天的汇总数据
    ACTIVITY_RANGE = '/cultivation/activity-review/range',

    // 获取周视图
    ACTIVITY_WEEK = '/cultivation/activity-review/week',

    // 获取月视图
    ACTIVITY_MONTH = '/cultivation/activity-review/month',
}

/**
 * 按天查询活动日志
 * @param date 日期，格式yyyy-MM-dd，可选，默认当天
 */
export const getActivityByDayAPI = (date?: string) => {
    const params = date ? { date } : {};
    return request.get<any, DayActivityResponse>(API.ACTIVITY_DAY, { params });
};

/**
 * 按时间段查询活动汇总
 * @param startDate 开始日期，格式yyyy-MM-dd
 * @param endDate 结束日期，格式yyyy-MM-dd
 */
export const getActivityByRangeAPI = (startDate: string, endDate: string) => {
    return request.get<any, RangeActivityResponse>(API.ACTIVITY_RANGE, {
        params: { startDate, endDate }
    });
};

/**
 * 获取周视图数据
 * @param date 所在周的任意日期，可选，默认当天
 */
export const getActivityByWeekAPI = (date?: string) => {
    const params = date ? { date } : {};
    return request.get<any, RangeActivityResponse>(API.ACTIVITY_WEEK, { params });
};

/**
 * 获取月视图数据
 * @param date 所在月的任意日期，可选，默认当月
 */
export const getActivityByMonthAPI = (date?: string) => {
    const params = date ? { date } : {};
    return request.get<any, RangeActivityResponse>(API.ACTIVITY_MONTH, { params });
};

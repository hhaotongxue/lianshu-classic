import request from "@/core/utils/request.ts"
import {
  DailyDynamicParam,
  MonthlyDynamicParam,
  DynamicListData,
  MonthlyDynamicData,
  MonthlyCountData
} from "@/api/score/dynamic/dynamicData.ts"

enum API {
  // 查询当天动态
  GET_DAILY_DYNAMIC_API = '/cultivation/score/dynamic/daily',
  // 查询月度动态统计
  GET_MONTHLY_DYNAMIC_API = '/cultivation/score/dynamic/monthly',
  // 查询近两年月度动态数量统计
  GET_RECENT_TWO_YEARS_API = '/cultivation/score/dynamic/recent-two-years',
}

// 查询当天动态
export const getDailyDynamicAPI = (params?: DailyDynamicParam) =>
  request.get<any, DynamicListData>(API.GET_DAILY_DYNAMIC_API, { params })

// 查询月度动态统计
export const getMonthlyDynamicAPI = (params: MonthlyDynamicParam) =>
  request.get<any, MonthlyDynamicData>(API.GET_MONTHLY_DYNAMIC_API, { params })

// 查询近两年月度动态数量统计
export const getRecentTwoYearsAPI = () =>
  request.get<any, MonthlyCountData>(API.GET_RECENT_TWO_YEARS_API) 
// 动态数据类型定义
export interface DynamicVo {
  id: string
  date: string
  cultivateType: string
  cultivateTypeName: string
  actionType: string
  score: number
  description: string
  sourceType: number
  sourceTypeName: string
  sourceId: string | null
  sourceObject: any | null // 来源对象，根据 sourceType 不同包含不同的数据结构
  createTime: string
}

// 来源类型枚举
export enum SourceTypeEnum {
  BOOK = 1,
  CHECK_IN = 2,
  DOCUMENT = 3,
  MEMO = 4,
  PLAN = 5,
  MANUAL = 6
}

// 知识库对象
export interface BookObject {
  id: string
  userId: string
  cultivateType: string
  name: string
  description: string
  cover: string
  knowledgeBaseStatus: string
  sort: number
  createTime: string
  updateTime: string
  deleteTime: string | null
}

// 打卡对象 (根据需要定义)
export interface CheckInObject {
  id: string
  title: string
  content: string
  done: number
  // 其他字段根据实际需要添加
}

// 文章对象 (根据需要定义)
export interface DocumentObject {
  id: string
  title: string
  content: string
  // 其他字段根据实际需要添加
}

// 备忘录对象 (根据需要定义)
export interface MemoObject {
  id: string
  title: string
  status: number
  // 其他字段根据实际需要添加
}

// 计划对象 (根据需要定义)
export interface PlanObject {
  id: string
  title: string
  progress: number
  // 其他字段根据实际需要添加
}

// 日度动态查询参数
export interface DailyDynamicParam {
  date?: string // 查询日期，格式：yyyy-MM-dd，不传则默认查询今天
}

// 月度动态查询参数
export interface MonthlyDynamicParam {
  yearMonth: string // 年月，格式：yyyy-MM
}

// 每日动态统计
export interface DailyDynamicCount {
  date: string
  count: number
  dynamics: DynamicVo[]
}

// 月度动态统计
export interface MonthlyDynamicVo {
  yearMonth: string
  totalCount: number
  dailyDynamics: DailyDynamicCount[]
}

// 月度统计
export interface MonthCount {
  yearMonth: string
  count: number
}

// 近两年月度统计
export interface MonthlyCountVo {
  totalCount: number
  monthCounts: MonthCount[]
}

// 响应数据类型
export interface DynamicListData {
  code: number
  message: string
  data: DynamicVo[]
}

export interface MonthlyDynamicData {
  code: number
  message: string
  data: MonthlyDynamicVo
}

export interface MonthlyCountData {
  code: number
  message: string
  data: MonthlyCountVo
} 
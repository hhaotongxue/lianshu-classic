/**
 * 本地数据库类型定义
 * 对应 SQLite 表结构（src-tauri/migrations/init.sql）
 *
 * 说明：
 * - 这些类型定义对应本地 SQLite 数据库的表结构
 * - 类似于 Java 后端的 Entity 类
 * - 所有时间字段在数据库中存储为 Unix 时间戳（毫秒）
 * - 所有 ID 字段使用 UUIDv7 格式（TEXT 类型）
 * - 枚举类型字段使用字符串存储（与Java后端保持一致）
 *
 * 创建时间：2026-01-13
 */

import type {
  CultivateTypeValue,
  CheckInTypeValue,
  PlanStatusValue,
  DocumentStatusValue
} from '../enums';

/**
 * 闪念表（flashes）
 * 对应后端 flash 表
 */
export interface FlashEntity {
  // ========== 主键和关联字段 ==========
  id: string                      // 主键ID（UUIDv7）
  user_id: string | null          // 用户ID
  plan_id: string | null          // 计划ID

  // ========== 基本信息 ==========
  cultivate_type: CultivateTypeValue | null   // 修炼类型
  title: string | null            // 标题（可选）
  content: string | null          // 内容
  sort: number | null             // 排序

  // ========== 通用字段 ==========
  done: number                    // 是否完成 0=未完成 1=已完成
  done_date: number | null        // 完成时间（Unix时间戳，毫秒）

  // ========== 置顶和优先级字段 ==========
  pinned: number                  // 是否置顶 0=否 1=是
  pinned_time: number | null        // 置顶时间（Unix时间戳，毫秒）
  priority: number                // 优先级 1=低 2=中 3=高

  // ========== 时间戳 ==========
  create_time: number             // 创建时间（Unix时间戳，毫秒）
  update_time: number             // 更新时间（Unix时间戳，毫秒）

  // ========== 逻辑删除 ==========
  deleted: number                 // 是否删除 0=未删除 1=已删除
  delete_time: number | null      // 删除时间（Unix时间戳，毫秒）

  // ========== 扩展字段（非数据库字段） ==========
  tag_ids?: string                // 标签ID列表（JSON字符串）
}

/**
 * 笔记表（knowledge-base）
 */
export interface KnowledgeBaseEntity {
  // ========== 主键 ==========
  id: string                      // 主键ID（UUIDv7）

  // ========== 基本信息 ==========
  title: string | null            // 标题
  description: string | null      // 描述
  cover: string | null            // 封面
  visibility: string | null       // 可见性 'public' | 'private'
  sort: number | null             // 排序

  // ========== 时间戳 ==========
  created_at: number              // 创建时间（Unix时间戳，毫秒）
  updated_at: number              // 更新时间（Unix时间戳，毫秒）

  // ========== 逻辑删除 ==========
  deleted: number                 // 是否删除 0=未删除 1=已删除
}

/**
 * 文档表（documents）
 */
export interface DocumentEntity {
  // ========== 主键和关联字段 ==========
  id: string                      // 主键ID（UUIDv7）
  book_id: string | null          // 所属笔记ID（外键）
  parent_id: string | null        // 父文档ID（用于树形结构）

  // ========== 基本信息 ==========
  title: string | null            // 标题
  cover: string | null            // 封面
  summary: string | null          // 摘要
  content: string | null          // 内容
  sort: number | null             // 排序

  // ========== 时间戳 ==========
  created_at: number              // 创建时间（Unix时间戳，毫秒）
  updated_at: number              // 更新时间（Unix时间戳，毫秒）

  // ========== 逻辑删除 ==========
  deleted: number                 // 是否删除 0=未删除 1=已删除
}

/**
 * 用户表（users）
 */
export interface UserEntity {
  // ========== 主键 ==========
  id: string                      // 主键ID（UUIDv7）

  // ========== 基本信息 ==========
  username: string | null         // 用户名
  email: string | null            // 邮箱
  token: string | null            // 认证令牌
  avatar: string | null           // 头像

  // ========== 时间戳 ==========
  created_at: number              // 创建时间（Unix时间戳，毫秒）
  updated_at: number              // 更新时间（Unix时间戳，毫秒）
}

/**
 * 数据库表名枚举
 */
export enum TableName {
  FLASHES = 'flashes',
  BOOKS = 'books',
  DOCUMENTS = 'documents',
  USERS = 'users'
}

/**
 * 删除状态枚举
 */
export enum DeleteStatus {
  NOT_DELETED = 0,  // 未删除
  DELETED = 1       // 已删除
}

/**
 * 完成状态枚举
 */
export enum DoneStatus {
  NOT_DONE = 0,  // 未完成
  DONE = 1       // 已完成
}

/**
 * 类型映射说明
 *
 * SQLite 类型 -> TypeScript 类型
 * - TEXT -> string
 * - INTEGER -> number
 * - REAL -> number
 * - BLOB -> Uint8Array
 *
 * 后端 Java 类型 -> SQLite 类型 -> TypeScript 类型
 * - String -> TEXT -> string
 * - Long/BIGINT -> INTEGER -> number
 * - Integer -> INTEGER -> number
 * - Boolean -> INTEGER (0/1) -> number
 * - LocalDateTime -> INTEGER (timestamp) -> number
 * - LocalDate -> TEXT (YYYY-MM-DD) -> string
 *
 * 注意事项：
 * 1. 所有时间字段在数据库中存储为 Unix 时间戳（毫秒）
 * 2. Boolean 字段在数据库中存储为 INTEGER (0/1)
 * 3. 所有 ID 字段使用 UUIDv7 格式（TEXT 类型）
 * 4. user_id 和 plan_id 保持为 INTEGER 类型（对应后端 BIGINT）
 * 5. 所有可为空的字段类型为 `type | null`
 */

/**
 * Checkpointer 服务
 * 管理 Checkpointer 单例
 */

import { BunSqliteCheckpointer } from './bun-sqlite-checkpointer';

let checkpointer: BunSqliteCheckpointer | null = null;

/**
 * 获取 checkpointer（必须先调用 setCheckpointerDbPath 初始化）
 */
export function getCheckpointer(): BunSqliteCheckpointer {
  if (!checkpointer) {
    throw new Error('[Checkpointer] 未初始化，请先调用 setCheckpointerDbPath');
  }
  return checkpointer;
}

/**
 * 设置 checkpointer 数据库路径
 * 会重新创建 checkpointer 实例
 */
export function setCheckpointerDbPath(dbPath: string): void {
  if (checkpointer) {
    checkpointer.close();
  }
  checkpointer = new BunSqliteCheckpointer(dbPath);
}

/**
 * BunSqliteCheckpointer - 使用 Bun 原生 SQLite 的持久化 Checkpointer
 *
 * 基于 @langchain/langgraph-checkpoint-sqlite 的实现
 * 但使用 Bun 的原生 bun:sqlite 而不是 better-sqlite3
 */

import { Database } from "bun:sqlite";
import {
  BaseCheckpointSaver,
  Checkpoint,
  CheckpointListOptions,
  CheckpointMetadata,
  CheckpointTuple,
  PendingWrite,
  SerializerProtocol,
  TASKS,
  copyCheckpoint,
} from "@langchain/langgraph-checkpoint";
import { RunnableConfig } from "@langchain/core/runnables";

/**
 * 使用 Bun SQLite 的 Checkpointer
 */
export class BunSqliteCheckpointer extends BaseCheckpointSaver {
  private db: Database;
  private isSetup: boolean = false;

  constructor(dbPath: string, serde?: SerializerProtocol) {
    super(serde);
    this.db = new Database(dbPath, { create: true });
    console.log(`[BunSqliteCheckpointer] 初始化数据库: ${dbPath}`);
  }

  /**
   * 创建数据库表
   */
  private setup(): void {
    if (this.isSetup) return;

    // 启用 WAL 模式以提高并发性能
    this.db.run("PRAGMA journal_mode=WAL");

    // 创建 checkpoints 表
    this.db.run(`
      CREATE TABLE IF NOT EXISTS checkpoints (
        thread_id TEXT NOT NULL,
        checkpoint_ns TEXT NOT NULL DEFAULT '',
        checkpoint_id TEXT NOT NULL,
        parent_checkpoint_id TEXT,
        type TEXT,
        checkpoint BLOB,
        metadata BLOB,
        PRIMARY KEY (thread_id, checkpoint_ns, checkpoint_id)
      )
    `);

    // 创建 writes 表（用于存储中间写入）
    this.db.run(`
      CREATE TABLE IF NOT EXISTS writes (
        thread_id TEXT NOT NULL,
        checkpoint_ns TEXT NOT NULL DEFAULT '',
        checkpoint_id TEXT NOT NULL,
        task_id TEXT NOT NULL,
        idx INTEGER NOT NULL,
        channel TEXT NOT NULL,
        type TEXT,
        value BLOB,
        PRIMARY KEY (thread_id, checkpoint_ns, checkpoint_id, task_id, idx)
      )
    `);

    // 创建索引以提高查询性能
    this.db.run(`
      CREATE INDEX IF NOT EXISTS idx_checkpoints_thread_id
      ON checkpoints(thread_id, checkpoint_ns, checkpoint_id DESC)
    `);

    this.db.run(`
      CREATE INDEX IF NOT EXISTS idx_writes_thread_id
      ON writes(thread_id, checkpoint_ns, checkpoint_id)
    `);

    this.isSetup = true;
  }

  /**
   * 获取 checkpoint tuple
   */
  async getTuple(config: RunnableConfig): Promise<CheckpointTuple | undefined> {
    this.setup();

    const { thread_id, checkpoint_ns = "", checkpoint_id } = config.configurable ?? {};

    if (!thread_id) {
      return undefined;
    }

    // 构建查询
    let query: any;
    if (checkpoint_id) {
      // 获取特定的 checkpoint
      query = this.db.query(`
        SELECT
          thread_id,
          checkpoint_ns,
          checkpoint_id,
          parent_checkpoint_id,
          type,
          checkpoint,
          metadata
        FROM checkpoints
        WHERE thread_id = ? AND checkpoint_ns = ? AND checkpoint_id = ?
      `);
    } else {
      // 获取最新的 checkpoint
      query = this.db.query(`
        SELECT
          thread_id,
          checkpoint_ns,
          checkpoint_id,
          parent_checkpoint_id,
          type,
          checkpoint,
          metadata
        FROM checkpoints
        WHERE thread_id = ? AND checkpoint_ns = ?
        ORDER BY checkpoint_id DESC
        LIMIT 1
      `);
    }

    const row = checkpoint_id
      ? query.get(thread_id, checkpoint_ns, checkpoint_id)
      : query.get(thread_id, checkpoint_ns);

    if (!row) {
      return undefined;
    }

    // verbose log removed

    // 获取 pending writes
    const writesQuery = this.db.query(`
      SELECT task_id, channel, type, value
      FROM writes
      WHERE thread_id = ? AND checkpoint_ns = ? AND checkpoint_id = ?
    `);

    const writes = writesQuery.all(row.thread_id, checkpoint_ns, row.checkpoint_id);

    const pendingWrites: [string, string, any][] = await Promise.all(
      writes.map(async (write: any) => {
        return [
          write.task_id,
          write.channel,
          await this.serde.loadsTyped(write.type ?? "json", write.value ?? ""),
        ];
      })
    );

    // verbose log removed

    // 反序列化 checkpoint 和 metadata
    const checkpoint = await this.serde.loadsTyped(
      row.type ?? "json",
      row.checkpoint
    );

    const metadata = await this.serde.loadsTyped(
      row.type ?? "json",
      row.metadata
    );

    // 构建最终配置
    const finalConfig: RunnableConfig = {
      configurable: {
        thread_id: row.thread_id,
        checkpoint_ns,
        checkpoint_id: row.checkpoint_id,
      },
    };

    // 构建父配置
    const parentConfig = row.parent_checkpoint_id
      ? {
          configurable: {
            thread_id: row.thread_id,
            checkpoint_ns,
            checkpoint_id: row.parent_checkpoint_id,
          },
        }
      : undefined;

    return {
      checkpoint,
      config: finalConfig,
      metadata,
      parentConfig,
      pendingWrites,
    };
  }

  /**
   * 列出 checkpoints
   */
  async *list(
    config: RunnableConfig,
    options?: CheckpointListOptions
  ): AsyncGenerator<CheckpointTuple> {
    this.setup();

    const { limit, before } = options ?? {};
    const thread_id = config.configurable?.thread_id;
    const checkpoint_ns = config.configurable?.checkpoint_ns ?? "";

    if (!thread_id) {
      return;
    }

    // 构建查询
    let sql = `
      SELECT
        thread_id,
        checkpoint_ns,
        checkpoint_id,
        parent_checkpoint_id,
        type,
        checkpoint,
        metadata
      FROM checkpoints
      WHERE thread_id = ? AND checkpoint_ns = ?
    `;

    const args: any[] = [thread_id, checkpoint_ns];

    if (before?.configurable?.checkpoint_id) {
      sql += " AND checkpoint_id < ?";
      args.push(before.configurable.checkpoint_id);
    }

    sql += " ORDER BY checkpoint_id DESC";

    if (limit) {
      sql += ` LIMIT ${parseInt(String(limit), 10)}`;
    }

    const query = this.db.query(sql);
    const rows = query.all(...args);

    for (const row of rows as any[]) {
      // 获取 pending writes
      const writesQuery = this.db.query(`
        SELECT task_id, channel, type, value
        FROM writes
        WHERE thread_id = ? AND checkpoint_ns = ? AND checkpoint_id = ?
      `);

      const writes = writesQuery.all(row.thread_id, checkpoint_ns, row.checkpoint_id);

      const pendingWrites: [string, string, any][] = await Promise.all(
        writes.map(async (write: any) => {
          return [
            write.task_id,
            write.channel,
            await this.serde.loadsTyped(write.type ?? "json", write.value ?? ""),
          ];
        })
      );

      // 反序列化 checkpoint 和 metadata
      const checkpoint = await this.serde.loadsTyped(
        row.type ?? "json",
        row.checkpoint
      );

      const metadata = await this.serde.loadsTyped(
        row.type ?? "json",
        row.metadata
      );

      yield {
        checkpoint,
        config: {
          configurable: {
            thread_id: row.thread_id,
            checkpoint_ns,
            checkpoint_id: row.checkpoint_id,
          },
        },
        metadata,
        parentConfig: row.parent_checkpoint_id
          ? {
              configurable: {
                thread_id: row.thread_id,
                checkpoint_ns,
                checkpoint_id: row.parent_checkpoint_id,
              },
            }
          : undefined,
        pendingWrites,
      };
    }
  }

  /**
   * 保存 checkpoint
   */
  async put(
    config: RunnableConfig,
    checkpoint: Checkpoint,
    metadata: CheckpointMetadata
  ): Promise<RunnableConfig> {
    this.setup();

    const { thread_id, checkpoint_ns = "" } = config.configurable ?? {};

    if (!thread_id) {
      throw new Error("Missing thread_id in config");
    }

    // verbose log removed

    // 复制 checkpoint
    const preparedCheckpoint = copyCheckpoint(checkpoint);

    // 序列化 checkpoint 和 metadata（注意：dumpsTyped 返回 Promise<[string, Uint8Array]>）
    const [[type1, serializedCheckpoint], [type2, serializedMetadata]] = await Promise.all([
      this.serde.dumpsTyped(preparedCheckpoint),
      this.serde.dumpsTyped(metadata)
    ]);

    if (type1 !== type2) {
      throw new Error("Mismatched types for checkpoint and metadata");
    }

    // 插入或更新 checkpoint
    const query = this.db.query(`
      INSERT OR REPLACE INTO checkpoints
      (thread_id, checkpoint_ns, checkpoint_id, parent_checkpoint_id, type, checkpoint, metadata)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    query.run(
      thread_id,
      checkpoint_ns,
      checkpoint.id,
      config.configurable?.checkpoint_id ?? null,
      type1,
      serializedCheckpoint,
      serializedMetadata
    );

    // verbose log removed

    return {
      configurable: {
        thread_id,
        checkpoint_ns,
        checkpoint_id: checkpoint.id,
      },
    };
  }

  /**
   * 保存中间写入
   */
  async putWrites(
    config: RunnableConfig,
    writes: PendingWrite[],
    taskId: string
  ): Promise<void> {
    this.setup();

    const { thread_id, checkpoint_ns = "", checkpoint_id } = config.configurable ?? {};

    if (!thread_id || !checkpoint_id) {
      throw new Error("Missing thread_id or checkpoint_id in config");
    }

    // verbose log removed

    // 准备插入语句
    const query = this.db.query(`
      INSERT OR REPLACE INTO writes
      (thread_id, checkpoint_ns, checkpoint_id, task_id, idx, channel, type, value)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // 序列化并插入每个 write
    // writes 的格式是: [[channel, value], [channel, value], ...]
    const serializedWrites = await Promise.all(
      writes.map(async (write, idx) => {
        const [channel, value] = write;
        const [type, serializedValue] = await this.serde.dumpsTyped(value);

        return [
          thread_id,
          checkpoint_ns,
          checkpoint_id,
          taskId,
          idx,
          channel,
          type,
          serializedValue
        ];
      })
    );

    // 批量插入
    for (const row of serializedWrites) {
      query.run(...row);
    }

    // verbose log removed
  }

  /**
   * 删除线程的所有 checkpoints
   */
  async deleteThread(threadId: string): Promise<void> {
    this.setup();

    // 删除 writes
    this.db.run("DELETE FROM writes WHERE thread_id = ?", [threadId]);

    // 删除 checkpoints
    this.db.run("DELETE FROM checkpoints WHERE thread_id = ?", [threadId]);

    console.log(`[BunSqliteCheckpointer] 已删除线程: ${threadId}`);
  }

  /**
   * 关闭数据库连接
   */
  close(): void {
    this.db.close();
    console.log('[BunSqliteCheckpointer] 数据库连接已关闭');
  }
}

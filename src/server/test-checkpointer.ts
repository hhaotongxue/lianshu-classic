#!/usr/bin/env bun

/**
 * 测试 BunSqliteCheckpointer 的持久化功能
 */

import { Database } from "bun:sqlite";
import { join } from "path";
import { homedir } from "os";

const checkpointsDbPath = join(homedir(), '.lianshu', 'checkpoints', 'conversations.db');
const db = new Database(checkpointsDbPath);

console.log('🔍 检查 Checkpointer 数据库\n');
console.log(`数据库路径: ${checkpointsDbPath}\n`);

// 检查表是否存在
console.log('📋 数据库表:');
const tables = db.query(`
  SELECT name FROM sqlite_master
  WHERE type='table'
  ORDER BY name
`).all();

console.log(tables);
console.log('');

// 检查 checkpoints 表结构
console.log('📊 checkpoints 表结构:');
const checkpointsSchema = db.query(`
  PRAGMA table_info(checkpoints)
`).all();
console.log(checkpointsSchema);
console.log('');

// 检查 writes 表结构
console.log('📊 writes 表结构:');
const writesSchema = db.query(`
  PRAGMA table_info(writes)
`).all();
console.log(writesSchema);
console.log('');

// 检查表是否存在
const hasCheckpointsTable = tables.some((t: any) => t.name === 'checkpoints');
const hasWritesTable = tables.some((t: any) => t.name === 'writes');

if (!hasCheckpointsTable || !hasWritesTable) {
  console.log('⚠️  数据库表尚未创建');
  console.log('   表会在第一次使用 Checkpointer 时自动创建');
  console.log('   请发送一条消息到 AI 来初始化数据库');
} else {
  // 统计数据
  console.log('📈 数据统计:');
  const checkpointsCount = db.query(`SELECT COUNT(*) as count FROM checkpoints`).get();
  console.log(`Checkpoints 数量: ${checkpointsCount.count}`);

  const writesCount = db.query(`SELECT COUNT(*) as count FROM writes`).get();
  console.log(`Writes 数量: ${writesCount.count}`);
  console.log('');

  // 列出所有 thread_id
  console.log('🧵 所有会话 (thread_id):');
  const threads = db.query(`
    SELECT DISTINCT thread_id, COUNT(*) as checkpoint_count
    FROM checkpoints
    GROUP BY thread_id
    ORDER BY thread_id
  `).all();

  if (threads.length === 0) {
    console.log('  (暂无会话)');
  } else {
    threads.forEach((thread: any) => {
      console.log(`  - ${thread.thread_id} (${thread.checkpoint_count} checkpoints)`);
    });
  }
  console.log('');

  // 如果有数据，显示最近的 checkpoint
  if (checkpointsCount.count > 0) {
    console.log('📝 最近的 checkpoint:');
    const latestCheckpoint = db.query(`
      SELECT
        thread_id,
        checkpoint_id,
        parent_checkpoint_id,
        type,
        LENGTH(checkpoint) as checkpoint_size,
        LENGTH(metadata) as metadata_size
      FROM checkpoints
      ORDER BY checkpoint_id DESC
      LIMIT 1
    `).get();

    console.log(latestCheckpoint);
    console.log('');
  }
}

db.close();
console.log('✅ 检查完成');

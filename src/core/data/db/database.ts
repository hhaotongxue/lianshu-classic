/**
 * 数据库连接工具（使用原生 Tauri SQL）
 */
import Database from '@tauri-apps/plugin-sql';
import { getDatabaseFileName } from './utils';

// 数据库实例缓存
let db: Database | null = null;

/**
 * 获取数据库连接
 */
export async function getDb(): Promise<Database> {
  if (!db) {
    const dbFileName = getDatabaseFileName();
    db = await Database.load(`sqlite:${dbFileName}`);

    // 设置时区为本地时间（北京时间）
    // SQLite 默认使用 UTC，我们通过设置让它使用本地时区
    await db.execute(`
      -- 设置使用本地时间
      PRAGMA timezone = 'Asia/Shanghai';
    `).catch(() => {
      // PRAGMA timezone 可能不被支持，忽略错误
      console.log('ℹ️ SQLite timezone pragma not supported, will use localtime in queries');
    });
  }
  return db;
}

/**
 * 获取原始数据库连接（与 getDb 相同）
 */
export const getRawDb = getDb;

/**
 * 初始化所有数据库表
 */
export async function initAllDatabases(): Promise<void> {
  console.log('🔄 开始初始化数据库表...');

  const database = await getDb();

  // Flash 表
  await database.execute(`
    CREATE TABLE IF NOT EXISTS flash (
      id TEXT PRIMARY KEY,
      cultivate_type TEXT,
      title TEXT,
      content TEXT,
      content_json TEXT,
      sort INTEGER NOT NULL DEFAULT 0,
      done INTEGER NOT NULL DEFAULT 0,
      done_date TEXT,
      pinned INTEGER NOT NULL DEFAULT 0,
      pinned_time TEXT,
      priority INTEGER NOT NULL DEFAULT 2,
      plan_id TEXT,
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    )
  `);

  // Tag 表
  await database.execute(`
    CREATE TABLE IF NOT EXISTS tag (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      color TEXT,
      tag_type TEXT,
      sort INTEGER NOT NULL DEFAULT 0,
      description TEXT,
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    )
  `);



  // KnowledgeBase 表
  await database.execute(`
    CREATE TABLE IF NOT EXISTS knowledge_base (
      id TEXT PRIMARY KEY,
      cultivate_type TEXT,
      name TEXT NOT NULL,
      description TEXT,
      cover TEXT,
      knowledge_base_status TEXT NOT NULL DEFAULT 'IN_PROGRESS',
      sort INTEGER NOT NULL DEFAULT 0,
      frequent INTEGER NOT NULL DEFAULT 0,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT
    )
  `);

  // Document 表
  await database.execute(`
    CREATE TABLE IF NOT EXISTS document (
      id TEXT PRIMARY KEY,
      cultivate_type TEXT,
      knowledge_base_id TEXT NOT NULL,
      parent_id TEXT,
      title TEXT NOT NULL,
      cover TEXT,
      content TEXT,
      content_json TEXT,
      content_md TEXT,
      word_count INTEGER NOT NULL DEFAULT 0,
      document_status TEXT NOT NULL DEFAULT 'IN_PROGRESS',
      sort INTEGER NOT NULL DEFAULT 0,
      inherit_parent INTEGER NOT NULL DEFAULT 0,
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    )
  `);

  // Document Backlink 表 (文档双向链接)
  await database.execute(`
    CREATE TABLE IF NOT EXISTS document_backlink (
      id TEXT PRIMARY KEY,
      target_id TEXT NOT NULL,
      source_id TEXT NOT NULL,
      source_title TEXT,
      create_time TEXT NOT NULL
    )
  `);

  await database.execute(`
    CREATE INDEX IF NOT EXISTS idx_document_backlink_target ON document_backlink(target_id)
  `);

  await database.execute(`
    CREATE INDEX IF NOT EXISTS idx_document_backlink_source ON document_backlink(source_id)
  `);

  await database.execute(`
    CREATE TABLE IF NOT EXISTS tag (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      color TEXT,
      tag_type TEXT,
      sort INTEGER,
      description TEXT,
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tag_relation (
      id TEXT PRIMARY KEY,
      tag_id TEXT NOT NULL,
      relation_id TEXT NOT NULL, -- '关联的业务实体ID'
      relation_type TEXT NOT NULL, -- '关联类型：FLASH, DOCUMENT, BOOK, PLAN, CHECK_IN'
      create_time TEXT NOT NULL,
      update_time TEXT, -- '更新时间'
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT
    );

    CREATE TABLE IF NOT EXISTS material_file (
      id TEXT PRIMARY KEY,
      file_path TEXT NOT NULL,
      file_name TEXT NOT NULL,
      file_type TEXT NOT NULL,
      mime_type TEXT,
      file_size INTEGER,
      source_type TEXT NOT NULL,
      source_id TEXT,
      create_time TEXT NOT NULL,
      deleted INTEGER DEFAULT 0,
      delete_time TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_material_file_path ON material_file(file_path);
    CREATE INDEX IF NOT EXISTS idx_material_file_type ON material_file(file_type);
    CREATE INDEX IF NOT EXISTS idx_material_file_source ON material_file(source_type, source_id);
    CREATE INDEX IF NOT EXISTS idx_material_file_deleted ON material_file(deleted);

    CREATE INDEX IF NOT EXISTS idx_tag_relation_entity ON tag_relation(relation_id, relation_type);
    CREATE INDEX IF NOT EXISTS idx_tag_relation_tag ON tag_relation(tag_id);

    CREATE TABLE IF NOT EXISTS plan (
      id TEXT PRIMARY KEY,
      cultivate_type TEXT,
      title TEXT,
      content TEXT,
      content_json TEXT,
      done INTEGER NOT NULL DEFAULT 0,
      sort INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      begin_time TEXT,
      end_time TEXT,
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS wechat_theme (
      id TEXT PRIMARY KEY,
      name TEXT,
      css TEXT,
      is_default INTEGER NOT NULL DEFAULT 0,
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS check_in (
      id TEXT PRIMARY KEY,
      template_key TEXT,
      cultivate_type TEXT,
      title TEXT,
      content TEXT,
      content_json TEXT,
      check_in_type TEXT,
      numbers TEXT,
      tags TEXT,
      begin_time TEXT,
      end_time TEXT,
      status TEXT,
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS check_in_daily (
      id TEXT PRIMARY KEY,
      template_key TEXT,
      check_in_id TEXT,
      check_in_type TEXT,
      cultivate_type TEXT,
      content TEXT,
      content_json TEXT,
      document_id TEXT,
      done INTEGER NOT NULL DEFAULT 0,
      date TEXT,
      enabled INTEGER NOT NULL DEFAULT 1,
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    );

    -- 为 check_in_daily 表添加唯一索引，防止同一个打卡设置在同一天产生多条数据
    CREATE UNIQUE INDEX IF NOT EXISTS idx_check_in_daily_unique
    ON check_in_daily(check_in_id, date)
    WHERE deleted = 0;

    CREATE TABLE IF NOT EXISTS reading_book (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      author TEXT,
      cover TEXT,
      description TEXT,
      current_progress REAL,
      current_chapter_id TEXT,
      current_position INTEGER,
      total_words INTEGER NOT NULL DEFAULT 0,
      add_time TEXT NOT NULL,
      last_read_time TEXT,
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reading_chapter (
      id TEXT PRIMARY KEY,
      book_id TEXT NOT NULL,
      title TEXT,
      content TEXT,
      word_count INTEGER NOT NULL DEFAULT 0,
      chapter_order INTEGER NOT NULL DEFAULT 0,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_reading_chapter_book_id ON reading_chapter(book_id);

    CREATE TABLE IF NOT EXISTS reading_note (
      id TEXT PRIMARY KEY,
      book_id TEXT NOT NULL,
      chapter_id TEXT NOT NULL,
      paragraph_index INTEGER,
      selected_text TEXT,
      note_content TEXT,
      color TEXT,
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_reading_note_book_id ON reading_note(book_id);
    CREATE INDEX IF NOT EXISTS idx_reading_note_chapter_id ON reading_note(chapter_id);

    CREATE TABLE IF NOT EXISTS ai_model_config (
      id TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 0,
      is_default INTEGER NOT NULL DEFAULT 0,
      config_json TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS image_host_config (
      id TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 0,
      is_default INTEGER NOT NULL DEFAULT 0,
      config_json TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS prompt_config (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL, -- text, image, video
      name TEXT NOT NULL,
      description TEXT,
      content TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    );
  `);

  // 资源受众组表（可见性设置）
  await database.execute(`
    CREATE TABLE IF NOT EXISTS resource_audience_group (
      id VARCHAR(32) NOT NULL PRIMARY KEY,
      resource_type VARCHAR(50) NOT NULL,
      resource_id VARCHAR(32) NOT NULL,
      group_type VARCHAR(20) NOT NULL,
      group_value VARCHAR(100),
      recommend INTEGER DEFAULT 0 NOT NULL,
      create_time DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
      update_time DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT
    )
  `);

  // 自媒体资源表
  await database.execute(`
    CREATE TABLE IF NOT EXISTS self_media_asset (
      id TEXT PRIMARY KEY,
      source_id TEXT NOT NULL,
      source_type TEXT NOT NULL DEFAULT 'DOCUMENT',
      platforms_json TEXT NOT NULL,
      content_type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      title_at_platform TEXT,
      content_json TEXT,
      content_md TEXT,
      sort INTEGER NOT NULL DEFAULT 0,
      hotspot_type TEXT DEFAULT 'EVERGREEN',
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    )
  `);

  // 自媒体资源表索引
  await database.execute(`
    CREATE INDEX IF NOT EXISTS idx_self_media_asset_source ON self_media_asset(source_id, source_type)
  `);
  await database.execute(`
    CREATE INDEX IF NOT EXISTS idx_self_media_asset_status ON self_media_asset(status)
  `);
  await database.execute(`
    CREATE INDEX IF NOT EXISTS idx_self_media_asset_content_type ON self_media_asset(content_type)
  `);

  // 自媒体资源表字段迁移
  try {
    await database.execute(`ALTER TABLE self_media_asset ADD COLUMN sort INTEGER NOT NULL DEFAULT 0`);
  } catch (_) {
    // 字段已存在，忽略
  }
  try {
    await database.execute(`ALTER TABLE self_media_asset ADD COLUMN hotspot_type TEXT DEFAULT 'EVERGREEN'`);
  } catch (_) {
    // 字段已存在，忽略
  }
  try {
    await database.execute(`ALTER TABLE self_media_asset ADD COLUMN content_json TEXT`);
  } catch (_) {
    // 字段已存在，忽略
  }

  // 自媒体统计快照表
  await database.execute(`
    CREATE TABLE IF NOT EXISTS media_stats_history (
      id TEXT PRIMARY KEY,
      platform TEXT NOT NULL,
      followers INTEGER NOT NULL DEFAULT 0,
      total_likes INTEGER NOT NULL DEFAULT 0,
      total_views INTEGER NOT NULL DEFAULT 0,
      total_comments INTEGER NOT NULL DEFAULT 0,
      total_shares INTEGER NOT NULL DEFAULT 0,
      total_favorites INTEGER NOT NULL DEFAULT 0,
      extra_json TEXT,
      recorded_time TEXT NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    )
  `);

  // 自媒体统计快照表索引
  await database.execute(`
    CREATE INDEX IF NOT EXISTS idx_media_stats_history_platform ON media_stats_history(platform)
  `);
  await database.execute(`
    CREATE INDEX IF NOT EXISTS idx_media_stats_history_recorded_time ON media_stats_history(recorded_time)
  `);

  // 模块设置表
  await database.execute(`
    CREATE TABLE IF NOT EXISTS module_setting (
      id TEXT PRIMARY KEY,
      module_category TEXT NOT NULL,
      module_type TEXT NOT NULL,
      is_visible INTEGER NOT NULL DEFAULT 1,
      sort INTEGER NOT NULL DEFAULT 0,
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    )
  `);

  // 删除旧的 public_module_setting 表（如果存在）
  await database.execute(`
    DROP TABLE IF EXISTS public_module_setting
  `);

  // AI 会话表
  await database.execute(`
    CREATE TABLE IF NOT EXISTS ai_conversation (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      workspace TEXT,
      status TEXT DEFAULT 'active',
      message_count INTEGER DEFAULT 0,
      first_message_at TEXT,
      last_message_at TEXT,
      metadata_json TEXT,
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    )
  `);

  // AI 消息表
  await database.execute(`
    CREATE TABLE IF NOT EXISTS ai_message (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      content_json TEXT,
      thinking_json TEXT,
      tool_calls_json TEXT,
      token_usage_json TEXT,
      duration_ms INTEGER,
      attachments_json TEXT,
      message_index INTEGER NOT NULL,
      create_time TEXT NOT NULL,
      FOREIGN KEY (conversation_id) REFERENCES ai_conversation(id) ON DELETE CASCADE
    )
  `);

  // AI 消息索引
  await database.execute(`
    CREATE INDEX IF NOT EXISTS idx_ai_message_conversation
    ON ai_message(conversation_id, message_index)
  `);

  await database.execute(`
    CREATE INDEX IF NOT EXISTS idx_ai_conversation_workspace
    ON ai_conversation(workspace)
  `);

  await database.execute(`
    CREATE INDEX IF NOT EXISTS idx_ai_conversation_last_message
    ON ai_conversation(last_message_at DESC)
  `);

  // Checkpointer 表（用于 AI 上下文记忆）
  await database.execute(`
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

  await database.execute(`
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

  // Checkpointer 索引
  await database.execute(`
    CREATE INDEX IF NOT EXISTS idx_checkpoints_thread_id
    ON checkpoints(thread_id, checkpoint_ns, checkpoint_id DESC)
  `);

  await database.execute(`
    CREATE INDEX IF NOT EXISTS idx_writes_thread_id
    ON writes(thread_id, checkpoint_ns, checkpoint_id)
  `);

  // 编辑器模板表
  await database.execute(`
    CREATE TABLE IF NOT EXISTS editor_template (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content_json TEXT NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0,
      delete_time TEXT,
      create_time TEXT NOT NULL,
      update_time TEXT NOT NULL
    )
  `);

  console.log('✅ 数据库表初始化完成');

  // 添加 FTS5 全文搜索虚拟表
  await addFtsTablesIfNeeded(database);

  // 为 flash 表添加 content_md 字段
  await addFlashContentMdIfNeeded(database);

  // 添加 document 表 cover 字段迁移
  await addDocumentCoverFieldIfNeeded(database);

  // 添加 resource_audience_group 表 update_time 字段迁移
  await addResourceAudienceGroupUpdateTimeIfNeeded(database);

  // 添加 tag_relation 表 update_time 字段迁移
  await addTagRelationUpdateTimeIfNeeded(database);

  // 添加 file_path 字段迁移
  await addFilePathFieldsIfNeeded(database);

  // 添加 content_hash 字段迁移
  await addContentHashFieldsIfNeeded(database);

  // 添加 self_media_asset 表缺失字段迁移
  await addSelfMediaAssetFieldsIfNeeded(database);

  // 为 flash 表添加 file_path 和 content_hash 字段
  await addFlashIndexFieldsIfNeeded(database);

  // 为三张表添加 file_path 索引
  await addFilePathIndexesIfNeeded(database);

  // 为 check_in 表添加 sort 字段
  await addCheckInSortFieldIfNeeded(database);

  // 为 flash 表添加 status 和 task_date 字段
  await addFlashStatusFieldIfNeeded(database);
}

/**
 * 为 check_in 表添加 sort 字段（幂等迁移）
 */
async function addCheckInSortFieldIfNeeded(database: Database): Promise<void> {
  try {
    const columns = await database.select<Array<{ name: string }>>(`PRAGMA table_info(check_in)`);
    const columnNames = columns.map(col => col.name);
    if (!columnNames.includes('sort')) {
      await database.execute(`ALTER TABLE check_in ADD COLUMN sort INTEGER NOT NULL DEFAULT 0`);
      // 按 create_time DESC 初始化 sort（最新的排最前）
      await database.execute(`
        UPDATE check_in SET sort = (
          SELECT COUNT(*) FROM check_in c2
          WHERE c2.deleted = 0 AND c2.create_time > check_in.create_time
        ) WHERE deleted = 0
      `);
      console.log('  ✅ check_in 表已添加 sort 字段');
    }
  } catch (error) {
    console.error('❌ check_in 表添加 sort 字段失败:', error);
  }
}

/**
 * 为 document 表添加 cover 字段（幂等迁移）
 */
async function addDocumentCoverFieldIfNeeded(database: Database): Promise<void> {
  console.log('🔄 检查并添加 document 表 cover 字段...');

  try {
    // 检查表是否存在
    const tableExists = await database.select<Array<{ name: string }>>(
      `SELECT name FROM sqlite_master WHERE type='table' AND name='document'`,
      []
    );

    if (tableExists.length === 0) {
      console.log('⚠️ document 表不存在，跳过');
      return;
    }

    // 检查 cover 字段是否已存在
    const columns = await database.select<Array<{ name: string }>>(
      `PRAGMA table_info(document)`
    );
    const columnNames = columns.map(col => col.name);
    const hasCover = columnNames.includes('cover');

    if (!hasCover) {
      await database.execute(
        `ALTER TABLE document ADD COLUMN cover TEXT`
      );
      console.log('  ✅ document 表已添加 cover 字段');
    } else {
      console.log('  ℹ️ document 表 cover 字段已存在');
    }
  } catch (error) {
    console.error('❌ document 表添加 cover 字段失败:', error);
  }

  console.log('✅ document 表 cover 字段检查完成');
}

/**
 * 为 resource_audience_group 表添加 update_time 字段（幂等迁移）
 */
async function addResourceAudienceGroupUpdateTimeIfNeeded(database: Database): Promise<void> {
  console.log('🔄 检查并添加 resource_audience_group 表 update_time 字段...');

  try {
    // 检查表是否存在
    const tableExists = await database.select<Array<{ name: string }>>(
      `SELECT name FROM sqlite_master WHERE type='table' AND name='resource_audience_group'`,
      []
    );

    if (tableExists.length === 0) {
      console.log('⚠️ resource_audience_group 表不存在，跳过');
      return;
    }

    // 检查 update_time 字段是否已存在
    const columns = await database.select<Array<{ name: string }>>(
      `PRAGMA table_info(resource_audience_group)`
    );
    const columnNames = columns.map(col => col.name);
    const hasUpdateTime = columnNames.includes('update_time');

    if (!hasUpdateTime) {
      await database.execute(
        `ALTER TABLE resource_audience_group ADD COLUMN update_time TEXT DEFAULT CURRENT_TIMESTAMP`
      );
      console.log('  ✅ resource_audience_group 表已添加 update_time 字段');
    } else {
      console.log('  ℹ️ resource_audience_group 表 update_time 字段已存在');
    }
  } catch (error) {
    console.error('❌ resource_audience_group 表添加 update_time 字段失败:', error);
  }

  console.log('✅ resource_audience_group 表 update_time 字段检查完成');
}

/**
 * 为 tag_relation 表添加 update_time 字段（幂等迁移）
 */
async function addTagRelationUpdateTimeIfNeeded(database: Database): Promise<void> {
  console.log('🔄 检查并添加 tag_relation 表 update_time 字段...');

  try {
    // 检查表是否存在
    const tableExists = await database.select<Array<{ name: string }>>(
      `SELECT name FROM sqlite_master WHERE type='table' AND name='tag_relation'`,
      []
    );

    if (tableExists.length === 0) {
      console.log('⚠️ tag_relation 表不存在，跳过');
      return;
    }

    // 检查 update_time 字段是否已存在
    const columns = await database.select<Array<{ name: string }>>(
      `PRAGMA table_info(tag_relation)`
    );
    const columnNames = columns.map(col => col.name);

    if (columnNames.includes('update_time')) {
      console.log('  ℹ️ tag_relation 表 update_time 字段已存在');
      return;
    }

    // 添加 update_time 字段，使用 TEXT 类型与其他表保持一致
    await database.execute(
      `ALTER TABLE tag_relation ADD COLUMN update_time TEXT`
    );
    console.log('  ✅ tag_relation 表已添加 update_time 字段');

    // 将现有记录的 update_time 设置为 create_time
    await database.execute(
      `UPDATE tag_relation SET update_time = create_time WHERE update_time IS NULL`
    );
    console.log('  ✅ tag_relation 表现有记录的 update_time 已设置为 create_time');
  } catch (error) {
    console.error('❌ tag_relation 表添加 update_time 字段失败:', error);
  }

  console.log('✅ tag_relation 表 update_time 字段检查完成');
}

/**
 * 为 knowledge_base 和 document 表添加 file_path 字段（幂等迁移）
 */
async function addFilePathFieldsIfNeeded(database: Database): Promise<void> {
  console.log('🔄 检查并添加 file_path 字段...');

  // 为 knowledge_base 表添加 file_path 字段
  try {
    const kbTableExists = await database.select<Array<{ name: string }>>(
      `SELECT name FROM sqlite_master WHERE type='table' AND name='knowledge_base'`,
      []
    );

    if (kbTableExists.length > 0) {
      const kbColumns = await database.select<Array<{ name: string }>>(
        `PRAGMA table_info(knowledge_base)`
      );
      const kbColumnNames = kbColumns.map(col => col.name);

      if (!kbColumnNames.includes('file_path')) {
        await database.execute(
          `ALTER TABLE knowledge_base ADD COLUMN file_path TEXT`
        );
        console.log('  ✅ knowledge_base 表已添加 file_path 字段');
      } else {
        console.log('  ℹ️ knowledge_base 表 file_path 字段已存在');
      }
    }
  } catch (error) {
    console.error('❌ knowledge_base 表添加 file_path 字段失败:', error);
  }

  // 为 document 表添加 file_path 字段
  try {
    const docTableExists = await database.select<Array<{ name: string }>>(
      `SELECT name FROM sqlite_master WHERE type='table' AND name='document'`,
      []
    );

    if (docTableExists.length > 0) {
      const docColumns = await database.select<Array<{ name: string }>>(
        `PRAGMA table_info(document)`
      );
      const docColumnNames = docColumns.map(col => col.name);

      if (!docColumnNames.includes('file_path')) {
        await database.execute(
          `ALTER TABLE document ADD COLUMN file_path TEXT`
        );
        console.log('  ✅ document 表已添加 file_path 字段');
      } else {
        console.log('  ℹ️ document 表 file_path 字段已存在');
      }
    }
  } catch (error) {
    console.error('❌ document 表添加 file_path 字段失败:', error);
  }

  console.log('✅ file_path 字段检查完成');
}

/**
 * 为 knowledge_base 和 document 表添加 content_hash 字段（幂等迁移）
 */
async function addContentHashFieldsIfNeeded(database: Database): Promise<void> {
  console.log('🔄 检查并添加 content_hash 字段...');

  // 为 knowledge_base 表添加 content_hash 字段
  try {
    const kbTableExists = await database.select<Array<{ name: string }>>(
      `SELECT name FROM sqlite_master WHERE type='table' AND name='knowledge_base'`,
      []
    );

    if (kbTableExists.length > 0) {
      const kbColumns = await database.select<Array<{ name: string }>>(
        `PRAGMA table_info(knowledge_base)`
      );
      const kbColumnNames = kbColumns.map(col => col.name);

      if (!kbColumnNames.includes('content_hash')) {
        await database.execute(
          `ALTER TABLE knowledge_base ADD COLUMN content_hash TEXT`
        );
        console.log('  ✅ knowledge_base 表已添加 content_hash 字段');
      } else {
        console.log('  ℹ️ knowledge_base 表 content_hash 字段已存在');
      }
    }
  } catch (error) {
    console.error('❌ knowledge_base 表添加 content_hash 字段失败:', error);
  }

  // 为 document 表添加 content_hash 字段
  try {
    const docTableExists = await database.select<Array<{ name: string }>>(
      `SELECT name FROM sqlite_master WHERE type='table' AND name='document'`,
      []
    );

    if (docTableExists.length > 0) {
      const docColumns = await database.select<Array<{ name: string }>>(
        `PRAGMA table_info(document)`
      );
      const docColumnNames = docColumns.map(col => col.name);

      if (!docColumnNames.includes('content_hash')) {
        await database.execute(
          `ALTER TABLE document ADD COLUMN content_hash TEXT`
        );
        console.log('  ✅ document 表已添加 content_hash 字段');
      } else {
        console.log('  ℹ️ document 表 content_hash 字段已存在');
      }
    }
  } catch (error) {
    console.error('❌ document 表添加 content_hash 字段失败:', error);
  }

  console.log('✅ content_hash 字段检查完成');
}

/**
 * 为 self_media_asset 表添加缺失字段（幂等迁移）
 */
async function addSelfMediaAssetFieldsIfNeeded(database: Database): Promise<void> {
  console.log('🔄 检查并添加 self_media_asset 表缺失字段...');

  try {
    const tableExists = await database.select<Array<{ name: string }>>(
      `SELECT name FROM sqlite_master WHERE type='table' AND name='self_media_asset'`,
      []
    );

    if (tableExists.length === 0) {
      console.log('⚠️ self_media_asset 表不存在，跳过');
      return;
    }

    const columns = await database.select<Array<{ name: string }>>(
      `PRAGMA table_info(self_media_asset)`
    );
    const columnNames = columns.map(col => col.name);

    // 添加 content_json 字段
    if (!columnNames.includes('content_json')) {
      await database.execute(
        `ALTER TABLE self_media_asset ADD COLUMN content_json TEXT`
      );
      console.log('  ✅ self_media_asset 表已添加 content_json 字段');
    }

    // 添加 content_md 字段
    if (!columnNames.includes('content_md')) {
      await database.execute(
        `ALTER TABLE self_media_asset ADD COLUMN content_md TEXT`
      );
      console.log('  ✅ self_media_asset 表已添加 content_md 字段');
    }

    // 添加 sort 字段
    if (!columnNames.includes('sort')) {
      await database.execute(
        `ALTER TABLE self_media_asset ADD COLUMN sort INTEGER NOT NULL DEFAULT 0`
      );
      console.log('  ✅ self_media_asset 表已添加 sort 字段');
    }

    // 添加 hotspot_config 字段
    if (!columnNames.includes('hotspot_config')) {
      await database.execute(
        `ALTER TABLE self_media_asset ADD COLUMN hotspot_config TEXT`
      );
      console.log('  ✅ self_media_asset 表已添加 hotspot_config 字段');
    }

    console.log('  ℹ️ self_media_asset 表字段检查完成');
  } catch (error) {
    console.error('❌ self_media_asset 表添加字段失败:', error);
  }

  console.log('✅ self_media_asset 表字段检查完成');
}

/**
 * 为 flash 表添加 file_path 和 content_hash 字段（幂等迁移）
 */
async function addFlashIndexFieldsIfNeeded(database: Database): Promise<void> {
  console.log('🔄 检查并添加 flash 表索引字段...');

  try {
    const columns = await database.select<Array<{ name: string }>>(
      `PRAGMA table_info(flash)`
    );
    const columnNames = columns.map(col => col.name);

    if (!columnNames.includes('file_path')) {
      await database.execute(`ALTER TABLE flash ADD COLUMN file_path TEXT`);
      console.log('  ✅ flash 表已添加 file_path 字段');
    }

    if (!columnNames.includes('content_hash')) {
      await database.execute(`ALTER TABLE flash ADD COLUMN content_hash TEXT`);
      console.log('  ✅ flash 表已添加 content_hash 字段');
    }
  } catch (error) {
    console.error('❌ flash 表添加索引字段失败:', error);
  }
}

/**
 * 为 knowledge_base、document、flash 表添加 file_path 索引（幂等）
 */
async function addFilePathIndexesIfNeeded(database: Database): Promise<void> {
  console.log('🔄 检查并添加 file_path 索引...');

  try {
    await database.execute(`CREATE INDEX IF NOT EXISTS idx_kb_file_path ON knowledge_base(file_path)`);
    await database.execute(`CREATE INDEX IF NOT EXISTS idx_doc_file_path ON document(file_path)`);
    await database.execute(`CREATE INDEX IF NOT EXISTS idx_flash_file_path ON flash(file_path)`);
    console.log('  ✅ file_path 索引已创建');
  } catch (error) {
    console.error('❌ 创建 file_path 索引失败:', error);
  }
}

/**
 * 为 flash 表添加 content_md 字段（幂等迁移）
 */
async function addFlashContentMdIfNeeded(database: Database): Promise<void> {
  try {
    const columns = await database.select<Array<{ name: string }>>(
      `PRAGMA table_info(flash)`
    );
    const columnNames = columns.map(col => col.name);
    if (!columnNames.includes('content_md')) {
      await database.execute(`ALTER TABLE flash ADD COLUMN content_md TEXT`);
      console.log('  ✅ flash 表已添加 content_md 字段');
    }
  } catch (error) {
    console.error('❌ flash 表添加 content_md 字段失败:', error);
  }
}

/**
 * 添加 FTS5 全文搜索虚拟表（trigram tokenizer，支持中文子串匹配）
 */
async function addFtsTablesIfNeeded(database: Database): Promise<void> {
  console.log('🔄 检查并创建 FTS5 虚拟表...');

  try {
    await database.execute(`
      CREATE VIRTUAL TABLE IF NOT EXISTS flash_fts USING fts5(
        id UNINDEXED,
        title,
        content_md,
        tokenize='trigram'
      )
    `);

    await database.execute(`
      CREATE VIRTUAL TABLE IF NOT EXISTS document_fts USING fts5(
        id UNINDEXED,
        knowledge_base_id UNINDEXED,
        title,
        content_md,
        tokenize='trigram'
      )
    `);

    console.log('  ✅ FTS5 虚拟表已创建');

    // 初始填充（仅当 FTS 表为空时从主表填充）
    await populateFtsIfEmpty(database);
  } catch (error) {
    console.error('❌ FTS5 虚拟表创建失败（SQLite 版本可能不支持 trigram tokenizer）:', error);
  }
}

/**
 * 如果 FTS 表为空，从主表初始填充数据
 */
async function populateFtsIfEmpty(database: Database): Promise<void> {
  try {
    const flashCount = await database.select<Array<{ count: number }>>(
      'SELECT COUNT(*) as count FROM flash_fts'
    );
    if (flashCount[0]?.count === 0) {
      await database.execute(`
        INSERT INTO flash_fts(id, title, content_md)
        SELECT id, COALESCE(title, ''), COALESCE(content_md, content, '')
        FROM flash WHERE deleted = 0
      `);
      console.log('  ✅ flash_fts 初始数据填充完成');
    }
  } catch (error) {
    console.warn('  ⚠️ flash_fts 初始填充失败:', error);
  }

  try {
    const docCount = await database.select<Array<{ count: number }>>(
      'SELECT COUNT(*) as count FROM document_fts'
    );
    if (docCount[0]?.count === 0) {
      await database.execute(`
        INSERT INTO document_fts(id, knowledge_base_id, title, content_md)
        SELECT id, knowledge_base_id, COALESCE(title, ''), COALESCE(content_md, '')
        FROM document WHERE deleted = 0
      `);
      console.log('  ✅ document_fts 初始数据填充完成');
    }
  } catch (error) {
    console.warn('  ⚠️ document_fts 初始填充失败:', error);
  }
}

// 导出空的 schema 对象以保持兼容性
export const schema = {};

/**
 * 为 flash 表添加 status 和 task_date 字段（幂等迁移）
 * status: 'todo' | 'in_progress' | 'done'，替代原 done 布尔值
 * task_date: 任务日期，有值则出现在看板中
 */
async function addFlashStatusFieldIfNeeded(database: Database): Promise<void> {
  try {
    const columns = await database.select<Array<{ name: string }>>(`PRAGMA table_info(flash)`);
    const columnNames = columns.map(col => col.name);

    // 添加 status 字段（仅 schema 变更，数据由文件迁移 + indexer 自动同步）
    if (!columnNames.includes('status')) {
      await database.execute(
        `ALTER TABLE flash ADD COLUMN status TEXT NOT NULL DEFAULT 'todo'`
      );
      console.log('  ✅ flash 表已添加 status 字段');
    }

    // 添加 task_date 字段
    if (!columnNames.includes('task_date')) {
      await database.execute(
        `ALTER TABLE flash ADD COLUMN task_date TEXT`
      );
      console.log('  ✅ flash 表已添加 task_date 字段');
    }

    // 创建索引
    await database.execute(
      `CREATE INDEX IF NOT EXISTS idx_flash_status ON flash(status)`
    );
    await database.execute(
      `CREATE INDEX IF NOT EXISTS idx_flash_task_date ON flash(task_date)`
    );
  } catch (error) {
    console.error('❌ flash 表添加 status/task_date 字段失败:', error);
  }
}

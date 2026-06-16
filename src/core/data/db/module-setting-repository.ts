import { getDb } from './index';
import { getCurrentDateTime } from '../../utils/dateUtils';
import { generateUUIDv7 } from '@/core/utils/uuid';
import { DEFAULT_MODULE_CONFIG } from '@/core/types/moduleConfig';

export interface ModuleSetting {
  id: string;
  module_category: string;
  module_type: string;
  is_visible: number;
  sort: number;
  deleted: number;
  delete_time?: string;
  create_time: string;
  update_time: string;
}

/**
 * 初始化模块设置表
 */
export async function initModuleSettingDb() {
  const db = await getDb();
  await db.execute(`
    CREATE TABLE IF NOT EXISTS module_setting (
      id VARCHAR(32) NOT NULL PRIMARY KEY,
      module_category VARCHAR(50) NOT NULL COMMENT '模块分类：sidebar_menu(侧边栏菜单), homepage_content(主页内容)',
      module_type VARCHAR(50) NOT NULL COMMENT '模块类型：knowledge_base(知识库), document(文档), flash(闪念), checkin(打卡), book(读书), trajectory(修炼轨迹), plan(计划) 等',
      is_visible INTEGER DEFAULT 1 NOT NULL COMMENT '是否显示：0=隐藏，1=显示',
      sort INTEGER DEFAULT 0 NOT NULL COMMENT '排序顺序，数字越小越靠前',
      deleted INTEGER DEFAULT 0 NOT NULL COMMENT '是否删除：0=未删除，1=已删除',
      delete_time DATETIME COMMENT '删除时间',
      create_time DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL COMMENT '创建时间',
      update_time DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL COMMENT '更新时间'
    )
  `);
}

/**
 * 初始化默认模块配置数据
 * 幂等操作：每个模块单独检查，不存在才插入，支持新增模块的自动补全
 */
export async function initDefaultModuleSettings() {
  console.log('[initDefaultModuleSettings] 开始执行', new Error().stack);
  const db = await getDb();
  const now = getCurrentDateTime();

  for (const menuModule of DEFAULT_MODULE_CONFIG.menuModules) {
    const existing = await db.select<ModuleSetting[]>(
      'SELECT id FROM module_setting WHERE module_category = $1 AND module_type = $2',
      ['sidebar_menu', menuModule.id]
    );
    console.log(`[initDefaultModuleSettings] ${menuModule.id} 查询结果: ${existing.length} 条`);
    if (existing.length === 0) {
      console.log(`[initDefaultModuleSettings] 插入 ${menuModule.id}`);
      await db.execute(
        `INSERT INTO module_setting (
          id, module_category, module_type, is_visible, sort,
          deleted, delete_time, create_time, update_time
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [generateUUIDv7(), 'sidebar_menu', menuModule.id, menuModule.visible ? 1 : 0, menuModule.order, 0, null, now, now]
      );
    }
  }

  for (const homeModule of DEFAULT_MODULE_CONFIG.homeModules) {
    const existing = await db.select<ModuleSetting[]>(
      'SELECT id FROM module_setting WHERE module_category = $1 AND module_type = $2',
      ['homepage_content', homeModule.id]
    );
    if (existing.length === 0) {
      await db.execute(
        `INSERT INTO module_setting (
          id, module_category, module_type, is_visible, sort,
          deleted, delete_time, create_time, update_time
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [generateUUIDv7(), 'homepage_content', homeModule.id, homeModule.visible ? 1 : 0, homeModule.order, 0, null, now, now]
      );
    }
  }
}

/**
 * 插入模块设置
 */
export async function insertModuleSetting(setting: Partial<ModuleSetting>) {
  const db = await getDb();
  const now = getCurrentDateTime();

  return await db.execute(
    `INSERT INTO module_setting (
      id, module_category, module_type, is_visible, sort,
      deleted, delete_time, create_time, update_time
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      setting.id,
      setting.module_category,
      setting.module_type,
      setting.is_visible ?? 1,
      setting.sort ?? 0,
      setting.deleted ?? 0,
      setting.delete_time ?? null,
      setting.create_time ?? now,
      setting.update_time ?? now,
    ]
  );
}

/**
 * 获取模块设置列表
 */
export async function getModuleSettings(options?: {
  module_category?: string;
  is_visible?: number;
  include_deleted?: boolean;
}) {
  const db = await getDb();
  let sql = 'SELECT * FROM module_setting WHERE 1=1';
  const params: any[] = [];

  // 默认不包含已删除的记录
  if (!options?.include_deleted) {
    sql += ' AND deleted = 0';
  }

  if (options?.module_category) {
    sql += ' AND module_category = $' + (params.length + 1);
    params.push(options.module_category);
  }

  if (options?.is_visible !== undefined) {
    sql += ' AND is_visible = $' + (params.length + 1);
    params.push(options.is_visible);
  }

  sql += ' ORDER BY sort ASC';

  return await db.select<ModuleSetting[]>(sql, params);
}

/**
 * 根据模块类型获取设置
 */
export async function getModuleSettingByType(moduleType: string) {
  const db = await getDb();
  const result = await db.select<ModuleSetting[]>(
    'SELECT * FROM module_setting WHERE module_type = $1',
    [moduleType]
  );
  return result[0];
}

/**
 * 更新模块设置
 */
export async function updateModuleSetting(
  setting: Partial<ModuleSetting> & { id: string }
) {
  const db = await getDb();
  const now = getCurrentDateTime();

  return await db.execute(
    `UPDATE module_setting SET
      is_visible = $1,
      sort = $2,
      update_time = $3
    WHERE id = $4`,
    [setting.is_visible, setting.sort, now, setting.id]
  );
}

/**
 * 切换可见性
 */
export async function toggleModuleVisibility(id: string, isVisible: number) {
  const db = await getDb();
  const now = getCurrentDateTime();

  return await db.execute(
    `UPDATE module_setting SET
      is_visible = $1,
      update_time = $2
    WHERE id = $3`,
    [isVisible, now, id]
  );
}

/**
 * 批量更新排序
 */
export async function updateModuleSettingsSorts(updates: { id: string; sort: number }[]) {
  const db = await getDb();
  const now = getCurrentDateTime();
  const promises = updates.map((update) =>
    db.execute(
      `UPDATE module_setting SET
        sort = $1,
        update_time = $2
      WHERE id = $3`,
      [update.sort, now, update.id]
    )
  );
  return await Promise.all(promises);
}



export async function deleteModuleSetting(id: string) {
  const db = await getDb();
  const now = getCurrentDateTime();

  return await db.execute(
    `UPDATE module_setting SET
      deleted = 1,
      delete_time = $1,
      update_time = $1
    WHERE id = $2`,
    [now, id]
  );
}



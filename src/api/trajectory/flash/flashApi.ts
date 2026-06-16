/**
 * 闪念 API（直接数据库版本）
 *
 * 使用 flash-repository.ts 进行数据库操作：
 * - 查询：原生 Tauri SQL
 * - 写入：原生 Tauri SQL
 */
import { ResponseData } from "@/api/common/commonData.ts";
import {
  Flash,
  FlashData,
  FlashListData,
  FlashParam,
  FlashStatsData,
  FlashHeatmapParam,
  FlashHeatmapStatsData,
  FlashDailyFocusStatsData
} from "@/api/trajectory/flash/flashData.ts";

// 导入 Repository 操作
import {
  queryFlashes,
  queryFlashById,
  queryFlashTagCounts,
  insertFlash,
  updateFlash,
  deleteFlash,
  updateFlashStatus,
  updateFlashSorts,
  setFlashTags,
  deleteFlashTags,
  batchGetFlashTags,
  getFlashTagIds,
  type DbFlash,
} from '@/core/data/db/flash-repository';

// ============ 数据转换 ============

/**
 * 转换数据库实体为前端格式
 */
function toFrontend(db: DbFlash, tagIds?: string[]): Flash {
  return {
    id: db.id,
    cultivateType: db.cultivate_type ?? undefined,
    title: db.title ?? undefined,
    contentMd: db.content_md ?? undefined,
    sort: db.sort,
    planId: db.plan_id ?? undefined,
    status: db.status ?? 'todo',
    done: Boolean(db.done),
    doneDate: db.done_date ?? undefined,
    taskDate: db.task_date ?? undefined,
    pinned: Boolean(db.pinned),
    pinnedTime: db.pinned_time ?? undefined,
    priority: db.priority,
    createTime: new Date(db.create_time),
    updateTime: new Date(db.update_time),
    tagIds: tagIds || []
  };
}

// ============ API 函数 ============

/**
 * 保存闪念（新增或更新）
 */
export const saveFlashAPI = async (data: FlashParam): Promise<ResponseData> => {
  try {
    let flashId = data.id;

    if (flashId) {
      const existing = await queryFlashById(flashId);
      if (existing) {
        // 更新
        await updateFlash(flashId, data);
      } else {
        // ID存在但没找到记录，当作新增
        flashId = await insertFlash(data);
      }
    } else {
      // 新增
      flashId = await insertFlash(data);
    }

    // 处理标签
    if (data.tagIds !== undefined) {
      if (data.tagIds.length > 0) {
        await setFlashTags(flashId, data.tagIds);
      } else {
        await deleteFlashTags(flashId);
      }
    }

    return { code: 200, msg: 'Success', data: { id: flashId } };
  } catch (error: any) {
    console.error('Save flash failed:', error);
    return { code: 500, msg: `Failed to save flash: ${error.message || error}` };
  }
};

/**
 * 保存闪念完成状态（向后兼容：内部转换为 status API）
 */
export const saveFlashDoneAPI = async (data: FlashParam): Promise<ResponseData> => {
  if (!data.id) {
    return { code: 400, msg: 'ID is required' };
  }

  try {
    const status = data.done ? 'done' : 'todo';
    await updateFlashStatus(data.id, status);
    return { code: 200, msg: 'Success' };
  } catch (error) {
    console.error('Save flash done failed:', error);
    return { code: 500, msg: 'Failed to save flash done' };
  }
};

/**
 * 更新闪念状态（新版三态切换）
 */
export const saveFlashStatusAPI = async (data: { id: string; status: string }): Promise<ResponseData> => {
  if (!data.id) {
    return { code: 400, msg: 'ID is required' };
  }

  try {
    await updateFlashStatus(data.id, data.status);
    return { code: 200, msg: 'Success' };
  } catch (error) {
    console.error('Save flash status failed:', error);
    return { code: 500, msg: 'Failed to save flash status' };
  }
};

/**
 * 批量保存闪念
 */
export const saveFlashListAPI = async (data: FlashParam[]): Promise<ResponseData> => {
  try {
    for (const flash of data) {
      await saveFlashAPI(flash);
    }
    return { code: 200, msg: 'Success' };
  } catch (error) {
    console.error('Save flash list failed:', error);
    return { code: 500, msg: 'Failed to save flash list' };
  }
};

/**
 * 批量保存排序
 */
export const saveFlashListSortAPI = async (ids: (string | undefined)[]): Promise<ResponseData> => {
  try {
    const updates = ids
      .filter((id): id is string => id !== undefined)
      .map((id, index) => ({ id, sort: index }));

    await updateFlashSorts(updates);
    return { code: 200, msg: 'Success' };
  } catch (error) {
    console.error('Save flash list sort failed:', error);
    return { code: 500, msg: 'Failed to save flash list sort' };
  }
};

/**
 * 获取闪念列表
 */
export const getFlashListAPI = async (data?: FlashParam): Promise<FlashListData> => {
  try {
    const flashes = await queryFlashes({
      status: data?.status,
      pinned: data?.pinned,
      deleted: false,
      planId: data?.planId,
      pageNum: data?.pageNum,
      pageSize: data?.pageSize,
      tagId: data?.tagId,
      taskDateStart: data?.taskDateStart,
      taskDateEnd: data?.taskDateEnd,
      hasTaskDate: data?.hasTaskDate,
      orderBySort: (data as any)?.orderBySort,
    });

    // 批量查询标签
    const flashIds = flashes.map(f => f.id);
    const tagMap = await batchGetFlashTags(flashIds);

    // 转换为前端格式（直接从 DB 获取 contentMd）
    const result = flashes.map(f => toFrontend(f, tagMap.get(f.id)));

    return { code: 200, msg: 'Success', data: result };
  } catch (error) {
    console.error('Get flash list failed:', error);
    return { code: 500, msg: 'Failed to get flash list', data: [] };
  }
};

/**
 * 根据ID获取闪念
 */
export const getFlashByIdAPI = async (id: string | null): Promise<FlashData> => {
  if (!id) {
    return { code: 400, msg: 'ID is required', data: {} as Flash };
  }

  try {
    const flash = await queryFlashById(id);
    if (!flash) {
      return { code: 404, msg: 'Flash not found', data: {} as Flash };
    }

    const tagIds = await getFlashTagIds(id);
    return { code: 200, msg: 'Success', data: toFrontend(flash, tagIds) };
  } catch (error) {
    console.error('Get flash by id failed:', error);
    return { code: 500, msg: 'Failed to get flash', data: {} as Flash };
  }
};

/**
 * 删除闪念（软删除）
 */
export const deleteFlashAPI = async (id: string | undefined): Promise<ResponseData> => {
  if (!id) {
    return { code: 400, msg: 'ID is required' };
  }

  try {
    await deleteFlash(id);
    await deleteFlashTags(id);
    return { code: 200, msg: 'Success' };
  } catch (error) {
    console.error('Delete flash failed:', error);
    return { code: 500, msg: 'Failed to delete flash' };
  }
};

export const deleteFlashByIdAPI = deleteFlashAPI;

/**
 * 获取统计数据
 */
export const getFlashStatsAPI = async (): Promise<FlashStatsData> => {
  try {
    const allFlashes = await queryFlashes({ deleted: false });
    const today = new Date().toISOString().split('T')[0];

    const todoTotal = allFlashes.filter(f => {
      const status = f.status ?? 'todo';
      return status !== 'done';
    }).length;
    const todoDone = allFlashes.filter(f => f.done && f.done_date?.startsWith(today)).length;

    // 生成最近30天统计
    const dailyStats: Record<string, number> = {};
    const now = new Date();
    for (let i = 0; i < 30; i++) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      dailyStats[dateStr] = allFlashes.filter(f => f.create_time.startsWith(dateStr)).length;
    }

    return {
      code: 200,
      msg: 'Success',
      data: { dailyStats, todoTotal, todoDone, habitTotal: 0, habitDone: 0 },
    };
  } catch (error) {
    console.error('Get flash stats failed:', error);
    return {
      code: 500,
      msg: 'Failed to get flash stats',
      data: { dailyStats: {}, todoTotal: 0, todoDone: 0, habitTotal: 0, habitDone: 0 },
    };
  }
};

/**
 * 获取热力图统计数据
 */
export const getFlashHeatmapStatsAPI = async (data: FlashHeatmapParam): Promise<FlashHeatmapStatsData> => {
  try {
    const allFlashes = await queryFlashes({ deleted: false });

    const dailyStats: Record<string, number> = {};
    const startDate = new Date(data.startDate);
    const endDate = new Date(data.endDate);

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      dailyStats[dateStr] = allFlashes.filter(f => f.create_time.startsWith(dateStr)).length;
    }

    return { code: 200, msg: 'Success', data: { dailyStats } };
  } catch (error) {
    console.error('Get heatmap stats failed:', error);
    return { code: 500, msg: 'Failed to get heatmap stats', data: { dailyStats: {} } };
  }
};

/**
 * 获取今日专注统计数据
 */
export const getFlashDailyFocusStatsAPI = async (): Promise<FlashDailyFocusStatsData> => {
  try {
    const allFlashes = await queryFlashes({ deleted: false });
    const today = new Date().toISOString().split('T')[0];

    const todoTotal = allFlashes.filter(f => {
      const status = f.status ?? 'todo';
      return status !== 'done';
    }).length;
    const todayDone = allFlashes.filter(f => f.done && f.done_date?.startsWith(today)).length;

    return {
      code: 200,
      msg: 'Success',
      data: { todayDone, todoTotal, habitDone: 0, habitTotal: 0 },
    };
  } catch (error) {
    console.error('Get daily focus stats failed:', error);
    return {
      code: 500,
      msg: 'Failed to get daily focus stats',
      data: { todayDone: 0, todoTotal: 0, habitDone: 0, habitTotal: 0 },
    };
  }
};

/**
 * 获取基于当前条件过滤的各标签闪念数量聚合
 */
export const getFlashTagCountsAPI = async (params?: { done?: boolean | null; status?: string | null }): Promise<ResponseData & { data: Record<string, number> }> => {
  try {
    const counts = await queryFlashTagCounts(params);
    return { code: 200, msg: 'Success', data: counts };
  } catch (error) {
    console.error('Get flash tag counts failed:', error);
    return { code: 500, msg: 'Failed to get flash tag counts', data: {} };
  }
};

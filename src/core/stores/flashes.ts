/**
 * 闪念状态管理
 * 直接使用云端 API
 */

import { defineStore } from 'pinia'
import { ref } from 'vue'
import { generateUUIDv7 } from '@/core/utils/uuid.ts'
import type {
  Flash,
  FlashParam,
  FlashHeatmapParam
} from '@/api/trajectory/flash/flashData.ts'
import {
  saveFlashAPI,
  saveFlashDoneAPI,
  saveFlashListAPI,
  saveFlashListSortAPI,
  getFlashListAPI,
  getFlashByIdAPI,
  deleteFlashAPI,
  getFlashStatsAPI,
  getFlashHeatmapStatsAPI,
  getFlashDailyFocusStatsAPI
} from '@/api/trajectory/flash/flashApi.ts'

export const useFlashStore = defineStore('flashes', () => {
  // 状态
  const flashes = ref<Flash[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  // ========== 闪念 CRUD ==========

  /**
   * 保存闪念
   */
  async function saveFlash(data: FlashParam): Promise<boolean> {
    try {
      loading.value = true
      error.value = null

      // 如果没有 ID,生成 UUIDv7
      if (!data.id) {
        data.id = generateUUIDv7()
        console.log('[FlashStore] 🆕 生成新的 UUIDv7:', data.id)
      } else {
        console.log('[FlashStore] 🔄 使用已有的 ID:', data.id)
      }

      console.log('[FlashStore] 📤 准备保存闪念，完整数据:', JSON.stringify(data, null, 2))

      const result = await saveFlashAPI(data)

      if (result.code === 200) {
        // 重新加载列表
        await getFlashList()
        return true
      } else {
        error.value = result.message || 'Failed to save flash'
        return false
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      console.error('Save flash error:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * 勾选完成
   */
  async function saveFlashDone(data: FlashParam): Promise<boolean> {
    try {
      const result = await saveFlashDoneAPI(data)

      if (result.code === 200) {
        // 更新本地状态
        const index = flashes.value.findIndex(f => f.id === data.id)
        if (index !== -1) {
          flashes.value[index].done = data.done
        }
        return true
      } else {
        error.value = result.message || 'Failed to save flash done'
        return false
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      console.error('Save flash done error:', err)
      return false
    }
  }

  /**
   * 批量保存闪念
   */
  async function saveFlashList(data: FlashParam[]): Promise<boolean> {
    try {
      loading.value = true
      error.value = null

      const result = await saveFlashListAPI(data)

      if (result.code === 200) {
        await getFlashList()
        return true
      } else {
        error.value = result.message || 'Failed to save flash list'
        return false
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      console.error('Save flash list error:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * 批量保存排序
   */
  async function saveFlashListSort(ids: (string | undefined)[]): Promise<boolean> {
    try {
      const result = await saveFlashListSortAPI(ids)

      if (result.code === 200) {
        return true
      } else {
        error.value = result.message || 'Failed to save flash list sort'
        return false
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      console.error('Save flash list sort error:', err)
      return false
    }
  }

  /**
   * 获取闪念列表
   */
  async function getFlashList(params?: FlashParam): Promise<void> {
    try {
      loading.value = true
      error.value = null

      const result = await getFlashListAPI(params)

      if (result.code === 200) {
        flashes.value = result.data || []
      } else {
        error.value = result.message || 'Failed to get flash list'
        flashes.value = []
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      console.error('Get flash list error:', err)
      flashes.value = []
    } finally {
      loading.value = false
    }
  }

  /**
   * 根据ID获取闪念
   */
  async function getFlashById(id: string): Promise<Flash | null> {
    try {
      const result = await getFlashByIdAPI(id)

      if (result.code === 200) {
        return result.data
      } else {
        error.value = result.message || 'Failed to get flash by id'
        return null
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      console.error('Get flash by id error:', err)
      return null
    }
  }

  /**
   * 删除闪念
   */
  async function deleteFlash(id: string): Promise<boolean> {
    try {
      loading.value = true
      error.value = null

      const result = await deleteFlashAPI(id)

      if (result.code === 200) {
        // 从本地状态中移除
        flashes.value = flashes.value.filter(f => f.id !== id)
        return true
      } else {
        error.value = result.message || 'Failed to delete flash'
        return false
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      console.error('Delete flash error:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  // ========== 统计数据 ==========

  /**
   * 获取统计数据
   */
  async function getFlashStats() {
    try {
      const result = await getFlashStatsAPI()
      return result.data
    } catch (err) {
      console.error('Get flash stats error:', err)
      return null
    }
  }

  /**
   * 获取热力图统计数据
   */
  async function getFlashHeatmapStats(params: FlashHeatmapParam) {
    try {
      const result = await getFlashHeatmapStatsAPI(params)
      return result.data
    } catch (err) {
      console.error('Get flash heatmap stats error:', err)
      return null
    }
  }

  /**
   * 获取今日专注统计数据
   */
  async function getFlashDailyFocusStats() {
    try {
      const result = await getFlashDailyFocusStatsAPI()
      return result.data
    } catch (err) {
      console.error('Get flash daily focus stats error:', err)
      return null
    }
  }

  return {
    // 状态
    flashes,
    loading,
    error,

    // 方法
    saveFlash,
    saveFlashDone,
    saveFlashList,
    saveFlashListSort,
    getFlashList,
    getFlashById,
    deleteFlash,
    getFlashStats,
    getFlashHeatmapStats,
    getFlashDailyFocusStats
  }
})

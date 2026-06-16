/**
 * 全局标签管理
 * 使用后端 API 存储，支持多组件实例共享
 */
import { ref, computed } from 'vue'
import { generateUUIDv7 } from '@/core/utils/uuid.ts'
import { errorMessage } from '@/core/utils/messageUtils.ts'
import {
  saveTagAPI,
  deleteTagByIdAPI,
  getTagListByTypeAPI
} from '@/api/trajectory/tag/tagApi.ts'

export interface Tag {
  id: string
  name: string
  color?: string
}

// 全局单例状态（按 moduleType 存储）
const tagsByModule = ref<Record<string, Tag[]>>({})
const isInitializedMap: Record<string, boolean> = {}
const loadPromiseMap: Record<string, Promise<void>> = {}

// 从后端加载标签
async function loadFromServer(moduleType: string): Promise<void> {
  try {
    const response = await getTagListByTypeAPI(moduleType)
    if (response.code === 200 && response.data) {
      const loadedTags = response.data.map(tag => ({
        id: String(tag.id),
        name: tag.name || '',
        color: tag.color || '#3B82F6',
      }))
      tagsByModule.value = {
        ...tagsByModule.value,
        [moduleType]: loadedTags
      }
    } else {
      tagsByModule.value = {
        ...tagsByModule.value,
        [moduleType]: []
      }
    }
  } catch (e) {
    console.warn(`加载 ${moduleType} 标签失败:`, e)
    tagsByModule.value = {
      ...tagsByModule.value,
      [moduleType]: []
    }
  }
}

// 初始化
function initialize(moduleType: string) {
  if (isInitializedMap[moduleType]) return loadPromiseMap[moduleType] || Promise.resolve()

  isInitializedMap[moduleType] = true
  if (!tagsByModule.value[moduleType]) {
    tagsByModule.value[moduleType] = []
  }
  loadPromiseMap[moduleType] = loadFromServer(moduleType)
  return loadPromiseMap[moduleType]
}

/**
 * 全局标签管理 composable，支持按模块类型(moduleType)进行管理
 */
export function useGlobalTags(moduleType: string = 'GLOBAL') {
  // 确保初始化
  initialize(moduleType)

  // 使用 computed 提供响应式的当前模块标签列表
  const currentTags = computed(() => tagsByModule.value[moduleType] || [])

  // 获取当前模块的标签数据以供直接修改 (不破坏响应式)
  const getTagsArray = () => tagsByModule.value[moduleType] || []
  const setTagsArray = (newTags: Tag[]) => {
    tagsByModule.value = {
      ...tagsByModule.value,
      [moduleType]: newTags
    }
  }

  // 创建新标签 (乐观 UI)
  async function createTag(name: string): Promise<Tag> {
    const trimmedName = name.trim()
    const tagsArray = getTagsArray()

    // 检查是否已存在
    const existing = tagsArray.find(
      t => t.name.toLowerCase() === trimmedName.toLowerCase()
    )
    if (existing) {
      return existing
    }

    // 前端生成 UUID v7
    const id = generateUUIDv7()
    console.log(`[useGlobalTags] 🆕 生成 UUIDv7 (${moduleType}):`, id)

    // 🚀 乐观 UI：立即创建标签对象并添加到列表
    const newTag: Tag = {
      id,
      name: trimmedName,
      color: '#3B82F6',
    }

    // 立即更新本地状态，用户界面立刻响应
    setTagsArray([...tagsArray, newTag])

    // 🔄 异步保存到后端（不阻塞 UI）
    saveTagAPI({
      id,
      name: trimmedName,
      color: '#3B82F6',
      tagType: moduleType, // 关联模块分类
    }).then(response => {
      if (response.code === 200) {
        console.log(`[useGlobalTags] ✅ 标签保存成功 (${moduleType}):`, id)
        // 成功时静默，不弹窗
      } else {
        console.warn(`[useGlobalTags] ⚠️ 标签保存失败 (${moduleType}):`, response.msg)
        // 失败时：1. 回滚数据 2. 提示用户
        setTagsArray(getTagsArray().filter(t => t.id !== id))
        errorMessage('标签保存失败: ' + response.msg)
      }
    }).catch(error => {
      console.error(`[useGlobalTags] ❌ 标签保存异常 (${moduleType}):`, error)
      // 失败时：1. 回滚数据 2. 提示用户
      setTagsArray(getTagsArray().filter(t => t.id !== id))
      errorMessage('网络异常，标签保存失败')
    })

    // 立即返回新标签，不等待后端响应
    return newTag
  }

  // 删除标签
  async function deleteTag(tagId: string) {
    try {
      await deleteTagByIdAPI(tagId)
      // 从本地列表中删除
      setTagsArray(getTagsArray().filter(t => t.id !== tagId))
    } catch (e) {
      console.warn(`删除标签失败 (${moduleType}):`, e)
    }
  }

  // 更新标签
  async function updateTag(tagId: string, updates: Partial<Tag>) {
    try {
      const tagsArray = getTagsArray()
      const tag = tagsArray.find(t => t.id === tagId)
      if (!tag) return

      // 调用后端 API 更新
      await saveTagAPI({
        id: tagId,
        ...updates,
        tagType: moduleType // 保持模块类型关联
      })

      // 更新本地状态
      const index = tagsArray.findIndex(t => t.id === tagId)
      if (index !== -1) {
        const newTagsArray = [...tagsArray]
        newTagsArray[index] = { ...newTagsArray[index], ...updates }
        setTagsArray(newTagsArray) // 触发响应式
      }
    } catch (e) {
      console.warn(`更新标签失败 (${moduleType}):`, e)
    }
  }

  // 根据名称查找标签
  function findByName(name: string): Tag | undefined {
    return getTagsArray().find(
      t => t.name.toLowerCase() === name.toLowerCase()
    )
  }

  // 刷新标签列表
  async function refreshTags() {
    await loadFromServer(moduleType)
  }

  return {
    tags: currentTags,
    createTag,
    deleteTag,
    updateTag,
    findByName,
    refreshTags,
  }
}


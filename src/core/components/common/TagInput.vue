<template>
  <div class="tag-input" :class="{ 'dark-theme': isDarkTheme }">
    <!-- 标签列表 -->
    <div class="tag-list" @click="focusInput">
      <!-- 已添加的标签 -->
      <div
        v-for="tag in modelValue"
        :key="tag.id"
        class="tag-item"
        :style="{
          backgroundColor: getTagBgColor(tag),
          color: getTagTextColor(tag)
        }"
      >
        <span class="tag-content">
          <span class="tag-name">{{ tag.name }}</span>
        </span>
        <button class="tag-remove-btn" @click.stop="removeTag(tag)" title="移除标签">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>

      <!-- 输入模式 (当有标签或处于输入模式时显示) -->
      <div
        v-show="shouldShowInput"
        ref="inputWrapperRef"
        class="tag-input-wrapper"
        :class="{ 'is-focused': isFocused, 'is-empty': !inputValue }"
      >
        <span v-show="isFocused" class="tag-prefix">#</span>
        <input
          ref="inputRef"
          v-model="inputValue"
          type="text"
          class="inline-input"
          placeholder=""
          @input="resetInputTimeout"
          @keydown.enter.prevent="handleEnter"
          @keydown.esc="closeInputMode"
          @keydown.delete="handleDelete"
          @keydown.up.prevent="moveSelection(-1)"
          @keydown.down.prevent="moveSelection(1)"
          @focus="handleFocus"
          @blur="handleBlur"
        />
        
      <!-- 下拉菜单 -->
        <div v-if="showDropdown" class="tag-dropdown" :class="'placement-' + computedPlacement">
          <div class="dropdown-list">
            <!-- 使用分组显示 -->
            <template v-if="groupedTags.length > 0">
              <template v-for="(group, groupIndex) in groupedTags" :key="group.moduleType">
                <!-- 分隔线（第二组及之后显示，且前一组有内容） -->
                <div v-if="groupIndex > 0 && groupedTags[groupIndex - 1].tags.length > 0" class="dropdown-divider">
                  <span class="divider-label">{{ group.label }}</span>
                </div>
                <!-- 标签列表 -->
                <div
                  v-for="(tag, tagIndex) in group.tags"
                  :key="tag.id"
                  class="dropdown-item"
                  :class="{
                    'is-active': activeIndex === getGlobalIndex(groupIndex, tagIndex),
                    'is-selected': isTagSelected(tag)
                  }"
                  @mousedown.prevent="toggleTag(tag)"
                  @mousemove="activeIndex = getGlobalIndex(groupIndex, tagIndex)"
                >
                  <span class="tag-color-indicator" :style="{ background: getTagIndicatorColor(tag) }"></span>
                  <span class="dropdown-tag-name">{{ tag.name }}</span>
                  <svg v-if="isTagSelected(tag)" class="tag-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </div>
              </template>
            </template>

            <!-- 使用外部标签时：普通列表 -->
            <template v-else>
              <div
                v-for="(tag, index) in filteredTags"
                :key="tag.id"
                class="dropdown-item"
                :class="{ 'is-active': activeIndex === index, 'is-selected': isTagSelected(tag) }"
                @mousedown.prevent="toggleTag(tag)"
                @mousemove="activeIndex = index"
              >
                <span class="tag-color-indicator" :style="{ background: getTagIndicatorColor(tag) }"></span>
                <span class="dropdown-tag-name">{{ tag.name }}</span>
                <svg v-if="isTagSelected(tag)" class="tag-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </div>
            </template>

            <div
              v-if="inputValue && !hasExactMatch"
              class="dropdown-item create-new"
              :class="{ 'is-active': activeIndex === allFilteredTags.length }"
              @mousedown.prevent="createTag"
              @mousemove="activeIndex = allFilteredTags.length"
            >
              <div class="create-icon-wrapper">#</div>
              <span class="create-text">创建 <span class="highlight-text">{{ inputValue }}</span></span>
              <span class="create-hint">回车创建</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 添加按钮 (仅在无标签且非输入模式显示) -->
      <button 
        v-if="!shouldShowInput" 
        ref="addBtnRef" 
        class="tag-add-btn" 
        @click.stop="openInputMode" 
        title="添加标签 (⌥⌘K)"
      >
        <Hash :size="14" />
      </button>
    </div>
  </div>
</template>


<script setup lang="ts">
import { ref, computed, nextTick, watch, onMounted, onUnmounted, inject, type Ref } from 'vue'
import { Hash } from 'lucide-vue-next'
import { useGlobalTags, type Tag } from '@/core/composables/useGlobalTags.ts'
import { getModuleTypeByValue } from '@/core/enums/common/ModuleType.ts'

// 重新导出 Tag 类型供外部使用
export type { Tag }

// 注入主题状态
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false))

// Props
const props = withDefaults(
  defineProps<{
    /** 当前选中的标签列表 */
    modelValue: Tag[]
    /** 可选的标签列表（如果不传，则使用全局标签） */
    availableTags?: Tag[] | null
    /** 模块类型数组，每个类型显示为一个分组 */
    moduleTypes?: string[]
    /** 主题 */
    theme?: 'light' | 'dark'
  }>(),
  {
    modelValue: () => [],
    availableTags: null,
    moduleTypes: () => [],
    theme: 'light',
  }
)

// 为每个 moduleType 创建 useGlobalTags 实例
const tagStoresByModule = computed(() => {
  if (!props.moduleTypes || props.moduleTypes.length === 0) {
    // 没有指定 moduleTypes 时，使用 GLOBAL
    return [{ moduleType: 'GLOBAL', store: useGlobalTags('GLOBAL') }]
  }
  return props.moduleTypes.map(moduleType => ({
    moduleType,
    store: useGlobalTags(moduleType)
  }))
})

// 实际使用的标签列表（优先使用传入的，否则使用第一个模块的标签）
const effectiveTags = computed(() => {
  if (props.availableTags !== null) return props.availableTags
  return tagStoresByModule.value[0]?.store.tags.value || []
})

// 分组标签（每个 moduleType 一组，带标签和去重）
interface TagGroup {
  label: string
  moduleType: string
  tags: Tag[]
}

const groupedTags = computed<TagGroup[]>(() => {
  if (props.availableTags !== null) {
    // 使用外部标签时，不分组
    return []
  }

  const seenNames = new Set<string>()
  const groups: TagGroup[] = []

  for (const { moduleType, store } of tagStoresByModule.value) {
    const moduleInfo = getModuleTypeByValue(moduleType)
    const label = moduleInfo?.name || moduleType

    // 过滤搜索 + 去重
    let tags = store.tags.value
    if (inputValue.value) {
      const query = inputValue.value.toLowerCase()
      tags = tags.filter(tag => tag.name.toLowerCase().includes(query))
    }

    // 去重：跳过已在前面组中出现的标签
    tags = tags.filter(tag => {
      const nameLower = tag.name.toLowerCase()
      if (seenNames.has(nameLower)) return false
      seenNames.add(nameLower)
      return true
    })

    groups.push({ label, moduleType, tags })
  }

  return groups
})

// 所有展示中的标签（用于计算索引和 hasExactMatch）
const allFilteredTags = computed(() => {
  if (props.availableTags !== null) return filteredTags.value
  return groupedTags.value.flatMap(g => g.tags)
})

// Emits
const emit = defineEmits<{
  /** 标签列表更新 */
  (e: 'update:modelValue', value: Tag[]): void
  /** 添加标签 */
  (e: 'add', tag: Tag): void
  /** 移除标签 */
  (e: 'remove', tag: Tag): void
  /** 创建新标签（仅当使用外部标签时触发） */
  (e: 'create', name: string): void
}>()

// 状态
const isInputMode = ref(false)
const isFocused = ref(false) // 输入框是否聚焦
const inputValue = ref('')
const inputRef = ref<HTMLInputElement | null>(null)
const inputWrapperRef = ref<HTMLElement | null>(null)
const activeIndex = ref(-1) // 键盘导航索引，默认为 -1 (不选中任何项)
const computedPlacement = ref<'top' | 'bottom'>('bottom') // 自动计算的弹窗方向

// 弹窗高度阈值（弹窗最大高度 + margin）
const DROPDOWN_HEIGHT_THRESHOLD = 220

// 输入框显示条件：处于输入模式 或者 有已添加的标签
const shouldShowInput = computed(() => {
  return isInputMode.value || props.modelValue.length > 0
})

// 过滤后的标签列表（无 moduleType 时使用）
const filteredTags = computed(() => {
  if (!inputValue.value) return effectiveTags.value
  const query = inputValue.value.toLowerCase()
  return effectiveTags.value.filter(tag =>
    tag.name.toLowerCase().includes(query)
  )
})

// 是否有完全匹配项
const hasExactMatch = computed(() => {
  if (!inputValue.value) return false
  const query = inputValue.value.toLowerCase()
  return allFilteredTags.value.some(tag => tag.name.toLowerCase() === query)
})

// 下拉菜单显示条件：聚焦时就显示（有可用标签或有输入内容）
const showDropdown = computed(() => {
  return isFocused.value && (allFilteredTags.value.length > 0 || inputValue.value.length > 0)
})

// 检查标签是否已选中
const isTagSelected = (tag: Tag) => {
  return props.modelValue.some(t => t.id === tag.id)
}

// 计算标签在全局列表中的索引（用于键盘导航）
const getGlobalIndex = (groupIndex: number, tagIndex: number): number => {
  let offset = 0
  for (let i = 0; i < groupIndex; i++) {
    offset += groupedTags.value[i].tags.length
  }
  return offset + tagIndex
}

// 预定义颜色配置
const colorBlockColors = [
  { name: 'gray', bg: '#9CA3AF', darkBg: '#4B5563', label: '灰色' },
  { name: 'blue', bg: '#3B82F6', darkBg: '#3B82F6', label: '蓝色' },
  { name: 'cyan', bg: '#22D3EE', darkBg: '#0891B2', label: '天蓝' },
  { name: 'green', bg: '#4ADE80', darkBg: '#16A34A', label: '绿色' },
  { name: 'lime', bg: '#A3E635', darkBg: '#65A30D', label: '青柠' },
  { name: 'yellow', bg: '#FACC15', darkBg: '#CA8A04', label: '黄色' },
  { name: 'cream', bg: '#FDE047', darkBg: '#D97706', label: '米黄' },
  { name: 'orange', bg: '#FB923C', darkBg: '#EA580C', label: '橙色' },
  { name: 'pink', bg: '#F472B6', darkBg: '#DB2777', label: '粉色' },
  { name: 'purple', bg: '#C084FC', darkBg: '#9333EA', label: '紫色' },
  { name: 'red', bg: '#F87171', darkBg: '#DC2626', label: '红色' },
]

// 获取标签背景色
const getTagBgColor = (tag: Tag): string => {
  if (!tag.color) return 'rgba(59, 130, 246, 0.08)'

  // 如果是 HEX 颜色
  if (tag.color.startsWith('#')) {
    const hex = tag.color.replace('#', '')
    const r = parseInt(hex.substring(0, 2), 16)
    const g = parseInt(hex.substring(2, 4), 16)
    const b = parseInt(hex.substring(4, 6), 16)
    return `rgba(${r}, ${g}, ${b}, 0.08)`
  }

  // 如果是预定义颜色名称
  const colorConfig = colorBlockColors.find(c => c.name === tag.color)
  if (colorConfig) {
    const hex = colorConfig.bg.replace('#', '')
    const r = parseInt(hex.substring(0, 2), 16)
    const g = parseInt(hex.substring(2, 4), 16)
    const b = parseInt(hex.substring(4, 6), 16)
    return `rgba(${r}, ${g}, ${b}, 0.08)`
  }

  return 'rgba(59, 130, 246, 0.08)'
}

// 获取标签文字颜色
const getTagTextColor = (tag: Tag): string => {
  if (!tag.color) return '#3b82f6'

  // 如果是 HEX 颜色
  if (tag.color.startsWith('#')) {
    return tag.color
  }

  // 如果是预定义颜色名称
  const colorConfig = colorBlockColors.find(c => c.name === tag.color)
  if (colorConfig) {
    return colorConfig.darkBg
  }

  return '#3b82f6'
}

// 获取下拉列表中的颜色指示器颜色
const getTagIndicatorColor = (tag: Tag): string => {
  if (!tag.color) return '#3b82f6'

  // 如果是 HEX 颜色
  if (tag.color.startsWith('#')) {
    return tag.color
  }

  // 如果是预定义颜色名称
  const colorConfig = colorBlockColors.find(c => c.name === tag.color)
  if (colorConfig) {
    return colorConfig.darkBg
  }

  return '#3b82f6'
}

// 聚焦输入框
const focusInput = () => {
  if (shouldShowInput.value) {
    isInputMode.value = true
    nextTick(() => {
      inputRef.value?.focus()
    })
  }
}

// 打开输入模式
const openInputMode = () => {
  isInputMode.value = true
  isFocused.value = true
  inputValue.value = ''
  activeIndex.value = -1 // 重置为不选中
  nextTick(() => {
    inputRef.value?.focus()
  })
}

// 关闭输入模式
const closeInputMode = () => {
  // 只有当没有标签时，才真正关闭输入框显示（变回按钮）
  // 否则只是失去焦点状态
  if (props.modelValue.length === 0 && !inputValue.value) {
    isInputMode.value = false
  } else {
    // 仅仅标记为非输入状态（隐藏下拉等），但输入框保持显示（因为有标签）
    isInputMode.value = false
    inputRef.value?.blur()
  }
  
  inputValue.value = ''
  activeIndex.value = -1
}

// 计算弹窗方向（检测下方空间是否足够）
const updateDropdownPlacement = () => {
  if (!inputWrapperRef.value) {
    computedPlacement.value = 'bottom'
    return
  }

  const rect = inputWrapperRef.value.getBoundingClientRect()
  const viewportHeight = window.innerHeight
  const spaceBelow = viewportHeight - rect.bottom

  // 如果下方空间不足，则向上显示
  computedPlacement.value = spaceBelow < DROPDOWN_HEIGHT_THRESHOLD ? 'top' : 'bottom'
}

// 处理聚焦
const handleFocus = () => {
  isFocused.value = true
  isInputMode.value = true
  activeIndex.value = -1 // 聚焦时重置为不选中
  // 在下一帧计算弹窗方向，确保 DOM 已更新
  nextTick(() => {
    updateDropdownPlacement()
  })
}

// 处理失焦
const handleBlur = () => {
  isFocused.value = false
  
  // 失焦时，如果没有输入内容且没有选中的标签，则恢复为 Button 模式（显示 Hash 图标）
  if (!inputValue.value && props.modelValue.length === 0) {
    isInputMode.value = false
  }
}

// 处理退格键删除标签
const handleDelete = (e: KeyboardEvent) => {
  if (!inputValue.value && props.modelValue.length > 0) {
    // 移除最后一个标签
    const lastTag = props.modelValue[props.modelValue.length - 1]
    removeTag(lastTag)
  }
}

// 切换标签选中状态
const toggleTag = (tag: Tag) => {
  if (isTagSelected(tag)) {
    removeTag(tag)
  } else {
    addTag(tag)
  }
  
  inputValue.value = ''
  // 保持输入聚焦
  isInputMode.value = true
  nextTick(() => {
    inputRef.value?.focus()
  })
}

const addTag = (tag: Tag) => {
  const newTags = [...props.modelValue, tag]
  emit('update:modelValue', newTags)
  emit('add', tag)
}

const removeTag = (tag: Tag) => {
  const newTags = props.modelValue.filter(t => t.id !== tag.id)
  emit('update:modelValue', newTags)
  emit('remove', tag)
}

// 创建新标签或处理回车
const handleEnter = () => {
  if (allFilteredTags.value.length > 0 && activeIndex.value >= 0 && activeIndex.value < allFilteredTags.value.length) {
    const activeTag = allFilteredTags.value[activeIndex.value]
    toggleTag(activeTag)
    return
  }
  // 如果选中了"创建新标签" (index等于数组长度)
  if (activeIndex.value === allFilteredTags.value.length && inputValue.value) {
    createTag()
    return
  }
  // 如果没有选中任何项，但输入了内容，尝试创建
  if (activeIndex.value === -1 && inputValue.value) {
    createTag()
    return
  }
}

const createTag = async () => {
  if (!inputValue.value.trim()) return

  const trimmedName = inputValue.value.trim()

  // 查找是否已存在（在全部候选标签里找）
  const existing = allFilteredTags.value.find(
    t => t.name.toLowerCase() === trimmedName.toLowerCase()
  ) ?? effectiveTags.value.find(
    t => t.name.toLowerCase() === trimmedName.toLowerCase()
  )

  if (existing) {
    if (!isTagSelected(existing)) {
      addTag(existing)
    }
  } else {
    if (props.availableTags === null) {
      // 新标签归属到 moduleTypes[0]（第一个模块）
      const targetModuleType = tagStoresByModule.value[0]?.moduleType || 'GLOBAL'
      const targetStore = tagStoresByModule.value[0]?.store || useGlobalTags('GLOBAL')
      const newTag = await targetStore.createTag(trimmedName)
      addTag(newTag)
    } else {
      emit('create', trimmedName)
    }
  }

  inputValue.value = ''
  openInputMode()
}

// 键盘导航
const moveSelection = (step: number) => {
  if (!showDropdown.value) return

  const totalItems = allFilteredTags.value.length + (inputValue.value && !hasExactMatch.value ? 1 : 0)
  if (totalItems === 0) return

  if (activeIndex.value === -1) {
    if (step > 0) {
      activeIndex.value = 0
    } else {
      activeIndex.value = totalItems - 1
    }
    return
  }

  activeIndex.value = (activeIndex.value + step + totalItems) % totalItems
}

// 监听键盘快捷键 (⌥⌘K)
const handleKeydown = (event: KeyboardEvent) => {
  if (event.altKey && event.metaKey && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    if (isInputMode.value) {
      closeInputMode()
    } else {
      openInputMode()
    }
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
})

// 监听输入变化重置 index
watch(inputValue, () => {
  activeIndex.value = -1 // 输入变化时重置
})

// 暴露方法给父组件
defineExpose({
  openInputMode,
  closeInputMode,
  focusInput,
})
</script>

<style scoped>
.tag-input {
  /* 使用项目统一的主题变量 */
}

/* 标签列表容器 */
.tag-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  font-family: inherit;
  font-size: 14px;
  margin-left: -5px;
}

/* 添加按钮 */
.tag-add-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: none;
  background: transparent;
  color: var(--color-text-tertiary);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.15s ease;
  margin-left: 2px;
}

.tag-add-btn:hover {
  background: var(--color-bg-hover);
  color: #3b82f6;
}

/* 标签项 (带方框风格) */
.tag-item {
  display: inline-flex;
  align-items: center;
  border-radius: 4px;
  padding: 4px 10px; /* Update padding to match TagChip: 4px 10px */
  cursor: default;
  line-height: normal; /* Allow natural line height */
  transition: all 0.15s ease;
  font-size: 12px;
  font-weight: 500;
}

.tag-content {
  display: inline-flex;
  align-items: center;
}

.tag-color-dot {
  display: none; 
}

.tag-name {
  white-space: nowrap;
}

/* 移除按钮 - 默认隐藏不占空间，hover 时显示 */
.tag-remove-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 0;
  height: 14px;
  border: none;
  background: transparent;
  color: currentColor;
  cursor: pointer;
  overflow: hidden;
  transition: all 0.15s ease;
  opacity: 0;
}

.tag-item:hover .tag-remove-btn {
  width: 14px;
  margin-left: 4px;
  opacity: 0.6;
}

.tag-remove-btn:hover {
  opacity: 1;
}

/* 内联输入区域 */
.tag-input-wrapper {
  position: relative;
  display: inline-flex;
  align-items: center;
  color: #3b82f6;
}

.tag-prefix {
  color: #3b82f6;
  font-weight: normal;
}

.inline-input {
  border: none;
  background: transparent;
  padding: 0;
  margin: 0;
  color: #3b82f6;
  font-size: 14px;
  font-family: inherit;
  outline: none;
  min-width: 40px;
  width: auto;
  caret-color: #3b82f6;
}

.inline-input:focus {
  animation: inputFocus 0.2s ease;
}

.inline-input::placeholder {
  color: var(--color-text-tertiary);
}

/* 输入框聚焦时的过渡动画 */
@keyframes inputFocus {
  0% { opacity: 0.5; }
  100% { opacity: 1; }
}

/* 输入框聚焦状态样式 */
.tag-input-wrapper.is-focused {
  position: relative;
}

/* 当输入框为空且聚焦时，显示提示样式 */
.tag-input-wrapper.is-focused .inline-input {
  min-width: 60px;
}

/* 下拉菜单 */
.tag-dropdown {
  position: absolute;
  left: 0;
  min-width: 180px;
  max-width: 280px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  overflow: hidden;
  z-index: 9999;
}

/* 下拉菜单向下显示 */
.tag-dropdown.placement-bottom {
  top: 100%;
  margin-top: 4px;
}

/* 下拉菜单向上显示 */
.tag-dropdown.placement-top {
  bottom: 100%;
  margin-bottom: 4px;
}

.dropdown-list {
  max-height: 200px;
  overflow-y: auto;
  padding: 4px 0; /* 调整为上下有 padding，左右无 padding，或者全 0 */
  padding: 0;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  cursor: pointer;
  font-size: 13px;
  color: var(--color-text-primary);
  border-radius: 0;
  transition: all 0.15s ease;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}

.dropdown-item:hover,
.dropdown-item.is-active {
  background: var(--color-bg-hover);
}

.dropdown-item.is-selected {
  background: transparent;
  color: #3b82f6;
}

.tag-color-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.dropdown-tag-name {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tag-check {
  flex-shrink: 0;
  color: #3b82f6;
}

/* 创建新项 */
.create-new {
  margin-top: 0;
  border-top: none;
  padding-top: 8px;
  padding-bottom: 8px;
  border-radius: 0;
}

/* 分隔线 */
.dropdown-divider {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
  border-top: 1px solid var(--color-border);
  margin-top: 2px;
}

.divider-label {
  font-size: 11px;
  color: var(--color-text-tertiary);
  white-space: nowrap;
}

.create-icon-wrapper {
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #eff6ff;
  border-radius: 4px;
  font-size: 10px;
  color: #3b82f6;
  font-weight: bold;
}

.create-text {
  flex: 1;
  color: var(--color-text-primary);
}

.highlight-text {
  color: #3b82f6;
  font-weight: 500;
}

.create-hint {
  font-size: 11px;
  color: var(--color-text-tertiary);
}
</style>

<template>
  <div class="tag-selector-wrapper" ref="containerRef">
    <!-- 触发按钮 -->
    <button 
      class="tag-trigger-btn"
      :class="{ 'has-tags': modelValue.length > 0, 'active': isOpen }"
      @click="togglePopover"
      title="添加标签"
    >
      <Hash :size="18" :stroke-width="2" />
      <span v-if="modelValue.length > 0" class="tag-count">{{ modelValue.length }}</span>
    </button>

    <!-- 气泡弹窗 -->
    <Transition name="popover-fade">
      <div v-if="isOpen" class="tag-popover" :style="popoverStyle">
        <div class="popover-header">
          <span class="header-title">标签</span>
          <button class="close-btn" @click="closePopover">
            <X :size="14" />
          </button>
        </div>
        
        <div class="popover-content">
          <TagInput
            ref="tagInputRef"
            :model-value="modelValue"
            :available-tags="availableTags"
            :theme="theme"
            @update:modelValue="handleUpdate"
            @add="(tag) => $emit('add', tag)"
            @remove="(tag) => $emit('remove', tag)"
            @create="(name) => $emit('create', name)"
          />
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, nextTick } from 'vue'
import { Hash, X } from 'lucide-vue-next'
import TagInput, { type Tag } from './TagInput.vue'

// Props
const props = withDefaults(
  defineProps<{
    modelValue: Tag[]
    availableTags?: Tag[]
    theme?: 'light' | 'dark'
    placement?: 'top' | 'bottom'
  }>(),
  {
    modelValue: () => [],
    availableTags: () => [],
    theme: 'light',
    placement: 'top'
  }
)

// Emits
const emit = defineEmits<{
  (e: 'update:modelValue', value: Tag[]): void
  (e: 'add', tag: Tag): void
  (e: 'remove', tag: Tag): void
  (e: 'create', name: string): void
}>()

// 状态
const isOpen = ref(false)
const containerRef = ref<HTMLElement | null>(null)
const tagInputRef = ref<InstanceType<typeof TagInput> | null>(null)

// 样式
const popoverStyle = computed(() => {
  if (props.placement === 'top') {
    return { bottom: '100%', marginBottom: '8px' }
  } else {
    return { top: '100%', marginTop: '8px' }
  }
})

// 方法
const togglePopover = () => {
  isOpen.value = !isOpen.value
  if (isOpen.value) {
    nextTick(() => {
      // 自动聚焦输入框
      tagInputRef.value?.openInputMode()
    })
  }
}

const closePopover = () => {
  isOpen.value = false
}

const handleUpdate = (tags: Tag[]) => {
  emit('update:modelValue', tags)
}

// 点击外部关闭
const handleClickOutside = (event: MouseEvent) => {
  if (
    containerRef.value &&
    !containerRef.value.contains(event.target as Node)
  ) {
    closePopover()
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>

<style scoped>
.tag-selector-wrapper {
  position: relative;
  display: inline-block;
}

.tag-trigger-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%; /* 圆形按钮，与其他工具栏按钮保持一致 */
  border: none;
  background: transparent;
  color: #6B7280;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
}

.tag-trigger-btn:hover {
  background: #F3F4F6;
  color: #374151;
}

.tag-trigger-btn.active {
  background: #E5E7EB;
  color: #1F2937;
}

.tag-trigger-btn.has-tags {
  color: #3B82F6;
}

.tag-trigger-btn.has-tags.active {
  background: #EFF6FF;
}

.tag-count {
  position: absolute;
  top: -2px;
  right: -2px;
  background: #3B82F6;
  color: white;
  font-size: 10px;
  height: 14px;
  min-width: 14px;
  padding: 0 4px;
  border-radius: 7px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  border: 1px solid white;
}

/* Popover */
.tag-popover {
  position: absolute;
  right: 0; /* 对齐右侧 */
  /* min-width: 280px; */
  width: 320px;
  background: white;
  border: 1px solid #E5E7EB;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  z-index: 1000;
  display: flex;
  flex-direction: column;
  overflow: visible;
}

.popover-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-bottom: 1px solid #F3F4F6;
}

.header-title {
  font-size: 13px;
  font-weight: 500;
  color: #6B7280;
}

.close-btn {
  border: none;
  background: transparent;
  color: #9CA3AF;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  background: #F3F4F6;
  color: #374151;
}

.popover-content {
  padding: 12px;
  min-height: 50px;
}

/* 覆盖 TagInput 样式以适应 Popover */
:deep(.tag-input) {
  width: 100%;
}

:deep(.tag-list) {
  margin-left: 0; /* 重置负边距 */
  gap: 6px;
}

:deep(.tag-add-btn) {
  /* 在 Popover 中隐藏原有的添加按钮，因为已经自动聚焦输入框了? 
     或者保留它以便再次点击？
     TagInput 组件的 shouldShowInput 逻辑是：如果有标签或者 openInputMode 就会显示输入框。
     我们在 open 时调用了 openInputMode，所以输入框应该由于 isInputMode=true 而显示。
     AddBtn 只有在 !shouldShowInput 时显示。
  */
}

/* 动画 */
.popover-fade-enter-active,
.popover-fade-leave-active {
  transition: all 0.2s ease;
}

.popover-fade-enter-from,
.popover-fade-leave-to {
  opacity: 0;
  transform: translateY(4px);
}
</style>

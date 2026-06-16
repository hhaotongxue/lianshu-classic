<template>
  <div class="custom-select" ref="selectRef">
    <div
      class="select-trigger"
      :class="{ 'is-open': isOpen, 'is-placeholder': !selectedLabel }"
      @click="toggleDropdown"
    >
      <span class="select-value">{{ selectedLabel || placeholder }}</span>
      <ChevronDown
        class="select-arrow"
        :class="{ 'is-open': isOpen }"
        :size="16"
      />
    </div>

    <Transition name="dropdown">
      <div v-if="isOpen" class="select-dropdown">
        <div class="dropdown-inner">
          <div
            v-for="option in options"
            :key="option.value"
            class="select-option"
            :class="{ 'is-selected': option.value === modelValue }"
            @click="selectOption(option)"
          >
            <span class="option-label">{{ option.label }}</span>
            <Check v-if="option.value === modelValue" class="check-icon" :size="16" />
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { ChevronDown, Check } from 'lucide-vue-next'

interface SelectOption {
  label: string
  value: string
}

interface Props {
  modelValue: string
  options: SelectOption[]
  placeholder?: string
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '请选择'
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const isOpen = ref(false)
const selectRef = ref<HTMLElement>()

const selectedLabel = computed(() => {
  const option = props.options.find(opt => opt.value === props.modelValue)
  return option?.label || ''
})

function toggleDropdown(event: MouseEvent) {
  event.stopPropagation()
  isOpen.value = !isOpen.value
}

function closeDropdown() {
  isOpen.value = false
}

function selectOption(option: SelectOption) {
  emit('update:modelValue', option.value)
  closeDropdown()
}

// 点击外部关闭
function handleClickOutside(event: MouseEvent) {
  if (selectRef.value && !selectRef.value.contains(event.target as Node)) {
    closeDropdown()
  }
}

onMounted(() => {
  // 使用 capture 阶段捕获点击事件
  document.addEventListener('click', handleClickOutside, true)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside, true)
})
</script>

<style scoped lang="less">
.custom-select {
  position: relative;
  width: 100%;
}

.select-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background-color: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  min-height: 36px;

  &:hover {
    border-color: var(--color-primary);
  }

  &.is-open {
    border-color: var(--color-primary);
    box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.1);
  }

  &.is-placeholder {
    .select-value {
      color: var(--color-text-placeholder);
    }
  }
}

.select-value {
  flex: 1;
  font-size: 14px;
  color: var(--color-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.select-arrow {
  flex-shrink: 0;
  margin-left: 8px;
  color: var(--color-text-tertiary);
  transition: transform 0.2s;

  &.is-open {
    transform: rotate(180deg);
  }
}

.select-dropdown {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  z-index: 1000;
  background-color: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.dropdown-inner {
  max-height: 280px;
  overflow-y: auto;

  /* 自定义滚动条 */
  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background-color: var(--color-border);
    border-radius: 3px;

    &:hover {
      background-color: var(--color-border-hover);
    }
  }
}

.select-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  font-size: 14px;
  color: var(--color-text-primary);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background-color: var(--color-bg-hover);
  }

  &.is-selected {
    color: var(--color-primary);
    background-color: var(--color-bg-active);
    font-weight: 500;
  }
}

.option-label {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.check-icon {
  flex-shrink: 0;
  margin-left: 8px;
  color: var(--color-primary);
}

/* 下拉动画 */
.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.2s ease;
  transform-origin: top;
}

.dropdown-enter-from {
  opacity: 0;
  transform: scaleY(0.8) translateY(-8px);
}

.dropdown-leave-to {
  opacity: 0;
  transform: scaleY(0.8) translateY(-8px);
}
</style>

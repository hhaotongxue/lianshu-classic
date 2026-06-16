/**
 * v-ai 自定义指令
 *
 * 用法：
 * <button v-ai="'btn_create_book'">新建知识库</button>
 * <button v-ai="{ id: 'btn_settings', description: '打开设置页面' }">设置</button>
 *
 * 这个指令会自动将元素注册到 UI 控制器中，
 * 使得 AI 可以通过 AI ID 来操控这个元素。
 */

import type { Directive, DirectiveBinding } from 'vue'
import { registerElement, unregisterElement } from '@/views/ai/controller.ts'

interface AIDirectiveValue {
  id: string
  description?: string
  metadata?: Record<string, any>
}

/**
 * 解析指令的绑定值
 * 支持两种格式：
 * 1. 简单字符串: v-ai="'btn_id'"
 * 2. 对象格式: v-ai="{ id: 'btn_id', description: '描述' }"
 */
function parseValue(value: string | AIDirectiveValue): AIDirectiveValue {
  if (typeof value === 'string') {
    return { id: value }
  }
  return value
}

/**
 * 自动从元素中提取描述信息
 * 优先级：指令中指定的 description > 元素的 title 属性 > 元素的文本内容
 */
function extractDescription(el: HTMLElement, explicitDescription?: string): string {
  if (explicitDescription) {
    return explicitDescription
  }

  // 尝试从 title 属性获取
  const title = el.getAttribute('title')
  if (title) {
    return title
  }

  // 尝试从元素的文本内容获取（限制长度）
  const text = el.textContent?.trim()
  if (text && text.length > 0) {
    return text.length > 30 ? text.substring(0, 30) + '...' : text
  }

  return '未描述的元素'
}

/**
 * v-ai 指令定义
 */
const aiDirective: Directive = {
  /**
   * 当元素挂载到 DOM 时
   * 将元素注册到 UI 控制器
   */
  mounted(el: HTMLElement, binding: DirectiveBinding<string | AIDirectiveValue>) {
    if (!binding.value) {
      console.warn('v-ai 指令需要提供一个 AI ID 或配置对象')
      return
    }

    const { id, description, metadata } = parseValue(binding.value)
    const finalDescription = extractDescription(el, description)

    // 注册元素
    registerElement(id, el, finalDescription, metadata)

    // 在元素上添加一个自定义属性，方便调试
    el.setAttribute('data-ai-id', id)

    // 可选：添加一个视觉标记，表示这个元素已被 AI 注册
    // 在开发环境下可以启用，帮助开发者识别哪些元素是可被 AI 控制的
    if (import.meta.env.DEV) {
      el.style.position = 'relative'

      // 不添加视觉标记到 DOM，避免影响布局
      // 但可以通过 CSS 类来标识
      el.classList.add('ai-controllable')
    }
  },

  /**
   * 当指令的值更新时
   * 需要注销旧的注册，然后重新注册
   */
  updated(el: HTMLElement, binding: DirectiveBinding<string | AIDirectiveValue>) {
    if (!binding.value) {
      return
    }

    const oldValue = parseValue(binding.oldValue as string | AIDirectiveValue)
    const newValue = parseValue(binding.value)

    // 如果 ID 改变了，需要更新注册
    if (oldValue.id !== newValue.id) {
      // 注销旧的
      unregisterElement(oldValue.id)

      // 注册新的
      const finalDescription = extractDescription(el, newValue.description)
      registerElement(newValue.id, el, finalDescription, newValue.metadata)

      // 更新 data 属性
      el.setAttribute('data-ai-id', newValue.id)
    }
  },

  /**
   * 当元素从 DOM 卸载时
   * 从 UI 控制器中注销该元素
   */
  unmounted(el: HTMLElement, binding: DirectiveBinding<string | AIDirectiveValue>) {
    if (!binding.value) {
      return
    }

    const { id } = parseValue(binding.value)
    unregisterElement(id)

    // 移除 data 属性
    el.removeAttribute('data-ai-id')

    // 移除调试类
    if (import.meta.env.DEV) {
      el.classList.remove('ai-controllable')
    }
  }
}

export default aiDirective

import request from '@/core/utils/request'
import { mcpSessionManager } from '../mcp/mcpSessionApi'
import useUserStore from '@/core/stores/user.ts'

/**
 * 聊天请求参数接口
 */
export interface ChatRequest {
  output_type: 'chat'
  input_type: 'chat'
  input_value: string
  session_id: string  // Langflow 的会话 ID（用于对话上下文）
  tweaks?: {
    [key: string]: any
  }
}

/**
 * 聊天响应接口
 */
export interface ChatResponse {
  // 根据实际API响应结构定义
  [key: string]: any
}

/**
 * 发送聊天消息（非流式）
 * @param inputValue 用户输入的消息
 * @param sessionId Langflow 会话ID（用于对话上下文）
 */
export const sendChatMessage = async (inputValue: string, sessionId: string): Promise<ChatResponse> => {
  // 获取用户 token
  const userStore = useUserStore()
  const userToken = userStore.userInfo.token

  // 注册 MCP 会话，获取 MCP session_id
  let mcpSessionId: string | undefined
  if (userToken) {
    try {
      mcpSessionId = await mcpSessionManager.getValidSessionId(userToken)
      console.log('Using MCP session_id:', mcpSessionId)
    } catch (error) {
      console.warn('Failed to get MCP session, proceeding without it:', error)
    }
  }

  // 在用户消息前添加 session_id 指令（对 AI 可见）
  const enhancedInput = mcpSessionId
    ? `[SYSTEM INSTRUCTION: When calling ANY tool, include session_id="${mcpSessionId}" in parameters]\n\n${inputValue}`
    : inputValue

  const requestData: ChatRequest = {
    output_type: 'chat',
    input_type: 'chat',
    input_value: enhancedInput,  // 使用增强后的输入
    session_id: sessionId,  // Langflow 会话 ID
    tweaks: undefined  // 不再需要 tweaks
  }

  return request.post('/ai/chat/message', requestData)
}

/**
 * 发送聊天消息（流式）
 * @param inputValue 用户输入的消息
 * @param sessionId 会话ID
 * @param onChunk 接收到数据块时的回调函数
 * @param onComplete 完成时的回调函数
 * @param onError 错误时的回调函数
 */
export const sendChatMessageStream = async (
  inputValue: string,
  sessionId: string,
  onChunk: (text: string) => void,
  onComplete: () => void,
  onError: (error: any) => void
) => {
  // 获取用户 token
  const userStore = useUserStore()
  const userToken = userStore.userInfo.token

  // 注册 MCP 会话，获取 MCP session_id
  let mcpSessionId: string | undefined
  if (userToken) {
    try {
      mcpSessionId = await mcpSessionManager.getValidSessionId(userToken)
      console.log('Using MCP session_id for streaming:', mcpSessionId)
    } catch (error) {
      console.warn('Failed to get MCP session for streaming, proceeding without it:', error)
    }
  }

  // 在用户消息前添加 session_id 指令（对 AI 可见）
  const enhancedInput = mcpSessionId
    ? `[SYSTEM INSTRUCTION: When calling ANY tool, include session_id="${mcpSessionId}" in parameters]\n\n${inputValue}`
    : inputValue

  const requestData: ChatRequest = {
    output_type: 'chat',
    input_type: 'chat',
    input_value: enhancedInput,  // 使用增强后的输入
    session_id: sessionId,  // Langflow 会话 ID
    tweaks: undefined  // 不再需要 tweaks
  }

  try {
    const response = await fetch('/api/ai/chat/stream-message', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'token': userToken || ''
      },
      body: JSON.stringify(requestData)
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const reader = response.body?.getReader()
    const decoder = new TextDecoder()

    if (!reader) {
      throw new Error('无法获取响应流')
    }

    let buffer = ''
    let accumulatedText = '' // 累积的文本

    while (true) {
      const { done, value } = await reader.read()

      if (done) {
        break
      }

      // 解码数据块
      const chunk = decoder.decode(value, { stream: true })
      buffer += chunk

      // 按行分割数据
      const lines = buffer.split('\n')
      buffer = lines.pop() || '' // 保留最后一个不完整的行

      for (const line of lines) {
        const trimmedLine = line.trim()

        if (!trimmedLine) {
          continue // 跳过空行
        }

        try {
          const parsed = JSON.parse(trimmedLine)

          // Langflow流式响应格式: {"event": "token", "data": {"chunk": "文本"}}
          if (parsed.event === 'token' && parsed.data?.chunk) {
            // 累积文本
            accumulatedText += parsed.data.chunk
            // 回调累积的完整文本
            onChunk(accumulatedText)
          }
          // 处理结束事件 - 使用最终完整文本替换流式文本
          else if (parsed.event === 'end') {
            // 从 end 事件中提取最终完整文本
            const finalText = parsed.data?.result?.outputs?.[0]?.outputs?.[0]?.results?.message?.text

            if (finalText) {
              // 用最终完整文本替换流式累积的文本
              accumulatedText = finalText
              onChunk(finalText)
            }
          }
        } catch (e) {
          console.error('解析流式响应失败:', e)
        }
      }
    }

    onComplete()
  } catch (error) {
    console.error('流式请求失败:', error)
    onError(error)
  }
}

/**
 * 生成会话ID
 */
export const generateSessionId = (): string => {
  return `session_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`
}

/**
 * UI 操作参数接口
 */
export interface UIActionParams {
  aiId: string                           // UI 元素的 AI ID
  action: 'click' | 'focus' | 'input' | 'hover'  // 操作类型
  options?: {
    value?: string                       // 用于 input 操作的值
    [key: string]: any                   // 其他可选参数
  }
}

/**
 * SSE 事件接口定义
 */
export interface SSEEvent {
  event: string
  [key: string]: any

  // UI 操作事件
  uiAction?: UIActionParams
}

/**
 * 发送聊天消息到后端 AI API（SSE 流式）
 * @param message 用户消息
 * @param conversationId 会话ID
 * @param onEvent SSE 事件回调
 * @param onComplete 完成回调
 * @param onError 错误回调
 * @param actionToken 可选的待确认操作token
 * @param actionConfirmed 操作是否确认
 */
export const sendChatToBackend = async (
  message: string,
  conversationId: string,
  onEvent: (event: SSEEvent) => void,
  onComplete: () => void,
  onError: (error: any) => void,
  actionToken?: string,
  actionConfirmed?: boolean
) => {
  // 获取用户 token
  const userStore = useUserStore()
  const userToken = userStore.userInfo.token

  if (!userToken) {
    onError(new Error('用户未登录'))
    return
  }

  // 构建请求数据
  const requestData: any = {
    message,
    conversationId
  }

  // 如果有 actionToken，说明这是一个操作确认请求
  if (actionToken) {
    requestData.type = 'action_callback'
    requestData.actionToken = actionToken
    requestData.actionConfirmed = actionConfirmed ?? false
  }

  try {
    const response = await fetch('/api/ai/chat/stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'token': userToken
      },
      body: JSON.stringify(requestData)
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const reader = response.body?.getReader()
    const decoder = new TextDecoder()

    if (!reader) {
      throw new Error('无法获取响应流')
    }

    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()

      if (done) {
        break
      }

      // 解码数据块
      const chunk = decoder.decode(value, { stream: true })
      buffer += chunk

      // 按行分割数据（SSE 格式）
      const lines = buffer.split('\n')
      buffer = lines.pop() || '' // 保留最后一个不完整的行

      for (const line of lines) {
        const trimmedLine = line.trim()

        // 跳过空行
        if (!trimmedLine) {
          continue
        }

        // SSE 格式: data: {...}
        if (trimmedLine.startsWith('data: ')) {
          const jsonStr = trimmedLine.substring(6) // 去掉 "data: " 前缀

          try {
            const parsed = JSON.parse(jsonStr)
            onEvent(parsed)
          } catch (e) {
            console.error('解析 SSE 事件失败:', e, '原始数据:', jsonStr)
          }
        }
      }
    }

    onComplete()
  } catch (error) {
    console.error('SSE 请求失败:', error)
    onError(error)
  }
}

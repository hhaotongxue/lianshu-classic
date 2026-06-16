import { invoke } from '@tauri-apps/api/core'
import { configureBackendAsync } from '@/core/api/backend'
import { getDatabasePath } from '@/core/data/db/utils'

let AGENT_SERVER_PORT: number | null = null
let BACKEND_CONFIGURED = false // 标记后端是否已配置

/**
 * Skill 接口定义（参考 MyAgents）
 */
export interface Skill {
  name: string
  description: string
  scope: 'user' | 'project'
  path: string
  folderName: string
  author?: string
}

/**
 * Skill 详情接口
 */
export interface SkillDetail {
  name: string
  description: string
  content: string
  folderName: string
  path: string
  author?: string
}

/**
 * Agent 聊天请求参数
 */
export interface AgentChatRequest {
  message: string
}

/**
 * Agent 聊天响应
 */
export interface AgentChatResponse {
  success: boolean
  response?: any
  error?: string
}

/**
 * Skills 列表响应
 */
export interface SkillsListResponse {
  success: boolean
  skills?: Skill[]
  error?: string
}

/**
 * Sidecar 状态
 */
export interface SidecarStatus {
  running: boolean
  port?: number
}

/**
 * 启动 Agent Server
 */
export const startAgentServer = async (): Promise<number> => {
  try {
    const port = await invoke<number>('cmd_start_sidecar')
    AGENT_SERVER_PORT = port
    return port
  } catch (error: any) {
    console.error('Failed to start agent server:', error)
    throw new Error(error)
  }
}

/**
 * 停止 Agent Server
 */
export const stopAgentServer = async (): Promise<void> => {
  try {
    await invoke<void>('cmd_stop_sidecar')
    AGENT_SERVER_PORT = null
  } catch (error: any) {
    console.error('Failed to stop agent server:', error)
    throw new Error(error)
  }
}

/**
 * 获取 Agent Server 状态
 */
export const getAgentServerStatus = async (): Promise<SidecarStatus> => {
  try {
    const status = await invoke<SidecarStatus>('cmd_get_sidecar_status')
    if (status.running && status.port) {
      AGENT_SERVER_PORT = status.port
    }
    return status
  } catch (error: any) {
    console.error('Failed to get agent server status:', error)
    return { running: false }
  }
}

/**
 * 确保 Agent Server 正在运行
 */
export const ensureAgentServerRunning = async (): Promise<number> => {
  const status = await getAgentServerStatus()
  if (status.running && status.port) {
    return status.port
  }
  return await startAgentServer()
}

/**
 * 检查 Agent Server 是否运行（兼容旧接口）
 */
export const checkAgentServer = async (): Promise<boolean> => {
  const status = await getAgentServerStatus()
  return status.running
}

/**
 * 检查是否在开发模式（Vite dev server）
 */
const isDevelopment = (): boolean => {
  return import.meta.env.DEV
}

/**
 * 获取 Agent Server URL
 * 开发模式：使用 Vite 代理（/agent-api）
 * 生产模式：使用实际端口（http://127.0.0.1:port）
 */
const getAgentServerUrl = async (): Promise<string> => {
  // 开发模式：使用 Vite 代理
  if (isDevelopment()) {
    return '/agent-api'
  }

  // 生产模式：确保服务器运行并获取端口
  const status = await getAgentServerStatus()
  if (status.running && status.port) {
    AGENT_SERVER_PORT = status.port
    return `http://127.0.0.1:${status.port}`
  }

  // 如果没有运行，启动它
  const port = await startAgentServer()
  return `http://127.0.0.1:${port}`
}

/**
 * 发送消息到 Agent
 */
export const sendAgentMessage = async (message: string): Promise<AgentChatResponse> => {
  try {
    const baseUrl = await getAgentServerUrl()

    // 使用 HTTP fetch（MyAgents 主流方式）
    const response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ message })
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    return await response.json()
  } catch (error: any) {
    console.error('Failed to send agent message:', error)
    return {
      success: false,
      error: error.message || error
    }
  }
}

/**
 * 获取 Skills 列表
 */
export const getSkillsList = async (scope?: string, projectPath?: string): Promise<SkillsListResponse> => {
  try {
    const baseUrl = await getAgentServerUrl()
    const params = new URLSearchParams()
    params.set('scope', scope || 'user')
    if (projectPath) params.set('projectPath', projectPath)

    const response = await fetch(`${baseUrl}/api/skills?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    return await response.json()
  } catch (error: any) {
    console.error('Failed to get skills list:', error)
    return {
      success: false,
      error: error.message || error
    }
  }
}

/**
 * 获取 Skill 详情
 */
export const getSkillDetail = async (folderName: string, scope?: string, projectPath?: string): Promise<{ success: boolean; skill?: SkillDetail; error?: string }> => {
  try {
    const baseUrl = await getAgentServerUrl()
    const params = new URLSearchParams()
    if (scope) params.set('scope', scope)
    if (projectPath) params.set('projectPath', projectPath)
    const qs = params.toString()

    const response = await fetch(`${baseUrl}/api/skill/${folderName}${qs ? '?' + qs : ''}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    return await response.json()
  } catch (error: any) {
    console.error('Failed to get skill detail:', error)
    return {
      success: false,
      error: error.message || error
    }
  }
}

/**
 * 创建 Skill
 */
export const createSkill = async (params: { name: string; description?: string; content?: string; scope?: string; projectPath?: string }): Promise<{ success: boolean; folderName?: string; error?: string }> => {
  try {
    const baseUrl = await getAgentServerUrl()

    const response = await fetch(`${baseUrl}/api/skill/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(params)
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    return await response.json()
  } catch (error: any) {
    console.error('Failed to create skill:', error)
    return {
      success: false,
      error: error.message || error
    }
  }
}

/**
 * 创建或更新 Skill（兼容旧接口）
 */
export const saveSkill = async (skill: { name: string; description?: string; content: string; folderName?: string; scope?: string; projectPath?: string }): Promise<{ success: boolean; folderName?: string; error?: string }> => {
  try {
    const baseUrl = await getAgentServerUrl()

    const response = await fetch(`${baseUrl}/api/skill/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(skill)
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    return await response.json()
  } catch (error: any) {
    console.error('Failed to save skill:', error)
    return {
      success: false,
      error: error.message || error
    }
  }
}

/**
 * 更新 Skill 内容
 */
export const updateSkill = async (folderName: string, content: string, scope?: string, projectPath?: string): Promise<{ success: boolean; error?: string }> => {
  try {
    const baseUrl = await getAgentServerUrl()

    const response = await fetch(`${baseUrl}/api/skill/${folderName}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ content, scope, projectPath })
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    return await response.json()
  } catch (error: any) {
    console.error('Failed to update skill:', error)
    return {
      success: false,
      error: error.message || error
    }
  }
}

/**
 * 删除 Skill
 */
export const deleteSkill = async (folderName: string, scope?: string, projectPath?: string): Promise<{ success: boolean; error?: string }> => {
  try {
    const baseUrl = await getAgentServerUrl()
    const params = new URLSearchParams()
    if (scope) params.set('scope', scope)
    if (projectPath) params.set('projectPath', projectPath)
    const qs = params.toString()

    const response = await fetch(`${baseUrl}/api/skill/${folderName}${qs ? '?' + qs : ''}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json'
      }
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    return await response.json()
  } catch (error: any) {
    console.error('Failed to delete skill:', error)
    return {
      success: false,
      error: error.message || error
    }
  }
}

/**
 * 导入 Skill 文件夹
 */
export const importSkillFolder = async (folderPath: string, scope?: string, projectPath?: string): Promise<{ success: boolean; folderName?: string; error?: string }> => {
  try {
    const baseUrl = await getAgentServerUrl()

    const response = await fetch(`${baseUrl}/api/skill/import-folder`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ folderPath, scope, projectPath })
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    return await response.json()
  } catch (error: any) {
    console.error('Failed to import skill folder:', error)
    return {
      success: false,
      error: error.message || error
    }
  }
}

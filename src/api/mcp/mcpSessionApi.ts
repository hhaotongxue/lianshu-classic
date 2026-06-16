/**
 * MCP 会话管理 API
 * 用于在调用 AI 工具前注册用户 token
 */

import request from '@/core/utils/request'

/**
 * 会话注册请求参数
 */
export interface RegisterSessionRequest {
  user_token: string  // 用户的认证 token
  session_ttl?: number  // 会话过期时间（秒），默认 3600（1小时）
}

/**
 * 会话注册响应
 */
export interface RegisterSessionResponse {
  session_id: string  // 生成的会话 ID
  expires_in: number  // 过期时间（秒）
}

/**
 * 会话信息响应
 */
export interface SessionInfo {
  session_id: string
  created_at: string  // ISO格式时间
  expires_at: string  // ISO格式时间
  is_expired: boolean
}

/**
 * 注册 MCP 会话
 *
 * @param userToken 用户的认证 token
 * @param sessionTTL 会话过期时间（秒），默认 3600
 * @returns 会话 ID
 */
export const registerMCPSession = async (
  userToken: string,
  sessionTTL: number = 3600
): Promise<string> => {
  try {
    const requestData: RegisterSessionRequest = {
      user_token: userToken,
      session_ttl: sessionTTL
    }

    const response = await request.post<any, RegisterSessionResponse>(
      '/ai/mcp/register-session',
      requestData
    )

    console.log('MCP Session registered:', response.session_id)

    return response.session_id
  } catch (error) {
    console.error('Failed to register MCP session:', error)
    throw error
  }
}

/**
 * 获取会话信息
 *
 * @param sessionId 会话 ID
 * @returns 会话信息
 */
export const getMCPSessionInfo = async (sessionId: string): Promise<SessionInfo> => {
  try {
    const response = await request.get<any, SessionInfo>(
      '/ai/mcp/session-info',
      {
        params: {
          session_id: sessionId
        }
      }
    )

    return response
  } catch (error) {
    console.error('Failed to get MCP session info:', error)
    throw error
  }
}

/**
 * MCP 会话管理器
 * 用于管理会话的生命周期
 */
export class MCPSessionManager {
  private sessionId: string | null = null
  private expiresAt: number = 0

  /**
   * 获取有效的会话 ID
   * 如果会话不存在或已过期，自动注册新会话
   *
   * @param userToken 用户的认证 token
   * @returns 有效的会话 ID
   */
  async getValidSessionId(userToken: string): Promise<string> {
    // 检查当前会话是否有效
    if (this.sessionId && Date.now() < this.expiresAt) {
      console.log('Using existing MCP session:', this.sessionId)
      return this.sessionId
    }

    // 注册新会话
    console.log('Registering new MCP session...')
    const sessionId = await registerMCPSession(userToken, 3600)

    this.sessionId = sessionId
    this.expiresAt = Date.now() + (3600 * 1000)  // 1小时后过期

    return sessionId
  }

  /**
   * 清除当前会话
   */
  clearSession() {
    this.sessionId = null
    this.expiresAt = 0
  }

  /**
   * 获取当前会话 ID（不自动刷新）
   */
  getCurrentSessionId(): string | null {
    if (this.sessionId && Date.now() < this.expiresAt) {
      return this.sessionId
    }
    return null
  }
}

// 导出单例实例
export const mcpSessionManager = new MCPSessionManager()

/**
 * AI 会话数据仓库
 */
import { getDb } from './database'

/** 会话记录 */
export interface AIConversation {
  id: string
  title: string
  workspace: string  // 必填，不再是可选
  status: 'active' | 'archived' | 'deleted'
  messageCount: number
  firstMessageAt?: string
  lastMessageAt?: string
  metadataJson?: string
  deleted: number
  deleteTime?: string
  createTime: string
  updateTime: string
}

/** 消息记录 */
export interface AIMessage {
  id: string
  conversationId: string
  role: 'user' | 'assistant' | 'system'
  content: string
  contentJson?: string
  thinkingJson?: string
  toolCallsJson?: string
  tokenUsageJson?: string
  durationMs?: number
  attachmentsJson?: string
  messageIndex: number
  createTime: string
}

/** 思考过程数据 */
export interface ThinkingData {
  message?: string
  nodes?: Array<{ type: string; label?: string; status?: string }>
  todoList?: Array<{ content: string; activeForm?: string; status: string }>
  progress?: { completed: number; total: number; percentage: number }
  toolResults?: Array<{ id?: string; name: string; args?: any; result?: string; isError?: boolean; isLoading?: boolean }>
}

/** Token 使用统计 */
export interface TokenUsage {
  inputTokens: number
  outputTokens: number
  totalTokens: number
  cacheReadTokens?: number
  cacheCreationTokens?: number
}

/** 附件 */
export interface Attachment {
  id: string
  name: string
  mimeType: string
  path: string
  size: number
}

/**
 * 生成 UUID
 */
function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0
    const v = c === 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}

/**
 * 创建新会话
 * @param title 会话标题
 * @param workspace 工作区路径（必填）
 */
export async function createConversation(
  title: string,
  workspace: string  // 必填，不再是可选
): Promise<AIConversation> {
  const db = await getDb()
  const now = new Date().toISOString()
  const id = generateUUID()

  const conversation: AIConversation = {
    id,
    title,
    workspace,
    status: 'active',
    messageCount: 0,
    deleted: 0,
    createTime: now,
    updateTime: now
  }

  await db.execute(
    `INSERT INTO ai_conversation
     (id, title, workspace, status, message_count, deleted, create_time, update_time)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, title, workspace, 'active', 0, 0, now, now]
  )

  return conversation
}

/**
 * 获取会话列表（严格按工作区过滤）
 * @param workspace 工作区路径（必填）
 * @param limit 返回数量限制
 */
export async function getConversations(
  workspace: string,  // 必填，不再是可选
  limit = 50
): Promise<AIConversation[]> {
  const db = await getDb()

  const sql = `
    SELECT * FROM ai_conversation
    WHERE deleted = 0 AND workspace = ?
    ORDER BY COALESCE(last_message_at, create_time) DESC
    LIMIT ?
  `

  const results = await db.select<any[]>(sql, [workspace, limit])

  return results.map(row => ({
    id: row.id,
    title: row.title,
    workspace: row.workspace,
    status: row.status,
    messageCount: row.message_count,
    firstMessageAt: row.first_message_at,
    lastMessageAt: row.last_message_at,
    metadataJson: row.metadata_json,
    deleted: row.deleted,
    deleteTime: row.delete_time,
    createTime: row.create_time,
    updateTime: row.update_time
  }))
}

/**
 * 获取单个会话
 */
export async function getConversation(id: string): Promise<AIConversation | null> {
  const db = await getDb()

  const results = await db.select<any[]>(
    `SELECT * FROM ai_conversation WHERE id = ? AND deleted = 0`,
    [id]
  )

  if (results.length === 0) {
    return null
  }

  const row = results[0]
  return {
    id: row.id,
    title: row.title,
    workspace: row.workspace,
    status: row.status,
    messageCount: row.message_count,
    firstMessageAt: row.first_message_at,
    lastMessageAt: row.last_message_at,
    metadataJson: row.metadata_json,
    deleted: row.deleted,
    deleteTime: row.delete_time,
    createTime: row.create_time,
    updateTime: row.update_time
  }
}

/**
 * 添加消息
 */
export async function addMessage(
  conversationId: string,
  role: 'user' | 'assistant' | 'system',
  content: string,
  options?: {
    thinkingData?: ThinkingData
    toolCalls?: any[]
    tokenUsage?: TokenUsage
    durationMs?: number
    attachments?: Attachment[]
  }
): Promise<AIMessage> {
  const db = await getDb()
  const now = new Date().toISOString()
  const id = generateUUID()

  // 获取当前消息数量作为索引
  const result = await db.select<Array<{ message_count: number }>>(
    `SELECT message_count FROM ai_conversation WHERE id = ?`,
    [conversationId]
  )
  const messageIndex = result[0]?.message_count || 0

  const message: AIMessage = {
    id,
    conversationId,
    role,
    content,
    thinkingJson: options?.thinkingData ? JSON.stringify(options.thinkingData) : undefined,
    toolCallsJson: options?.toolCalls ? JSON.stringify(options.toolCalls) : undefined,
    tokenUsageJson: options?.tokenUsage ? JSON.stringify(options.tokenUsage) : undefined,
    durationMs: options?.durationMs,
    attachmentsJson: options?.attachments ? JSON.stringify(options.attachments) : undefined,
    messageIndex,
    createTime: now
  }

  // 插入消息
  await db.execute(
    `INSERT INTO ai_message
     (id, conversation_id, role, content, thinking_json, tool_calls_json,
      token_usage_json, duration_ms, attachments_json, message_index, create_time)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      conversationId,
      role,
      content,
      message.thinkingJson || null,
      message.toolCallsJson || null,
      message.tokenUsageJson || null,
      message.durationMs || null,
      message.attachmentsJson || null,
      messageIndex,
      now
    ]
  )

  // 更新会话统计
  await db.execute(
    `UPDATE ai_conversation
     SET message_count = message_count + 1,
         last_message_at = ?,
         first_message_at = COALESCE(first_message_at, ?),
         update_time = ?
     WHERE id = ?`,
    [now, now, now, conversationId]
  )

  return message
}

/**
 * 获取会话的所有消息
 */
export async function getMessages(
  conversationId: string
): Promise<AIMessage[]> {
  const db = await getDb()

  const results = await db.select<any[]>(
    `SELECT * FROM ai_message
     WHERE conversation_id = ?
     ORDER BY message_index ASC`,
    [conversationId]
  )

  return results.map(row => ({
    id: row.id,
    conversationId: row.conversation_id,
    role: row.role,
    content: row.content,
    contentJson: row.content_json,
    thinkingJson: row.thinking_json,
    toolCallsJson: row.tool_calls_json,
    tokenUsageJson: row.token_usage_json,
    durationMs: row.duration_ms,
    attachmentsJson: row.attachments_json,
    messageIndex: row.message_index,
    createTime: row.create_time
  }))
}

/**
 * 更新会话标题
 */
export async function updateConversationTitle(
  conversationId: string,
  title: string
): Promise<void> {
  const db = await getDb()
  const now = new Date().toISOString()

  await db.execute(
    `UPDATE ai_conversation
     SET title = ?, update_time = ?
     WHERE id = ?`,
    [title, now, conversationId]
  )
}

/**
 * 删除会话 (软删除)
 */
export async function deleteConversation(
  conversationId: string
): Promise<void> {
  const db = await getDb()
  const now = new Date().toISOString()

  await db.execute(
    `UPDATE ai_conversation
     SET deleted = 1, delete_time = ?, update_time = ?
     WHERE id = ?`,
    [now, now, conversationId]
  )
}

/**
 * 更新会话状态
 */
export async function updateConversationStatus(
  conversationId: string,
  status: 'active' | 'archived'
): Promise<void> {
  const db = await getDb()
  const now = new Date().toISOString()

  await db.execute(
    `UPDATE ai_conversation
     SET status = ?, update_time = ?
     WHERE id = ?`,
    [status, now, conversationId]
  )
}

/**
 * 清空会话的所有消息
 */
export async function clearConversationMessages(
  conversationId: string
): Promise<void> {
  const db = await getDb()
  const now = new Date().toISOString()

  // 删除所有消息
  await db.execute(
    `DELETE FROM ai_message WHERE conversation_id = ?`,
    [conversationId]
  )

  // 重置会话统计
  await db.execute(
    `UPDATE ai_conversation
     SET message_count = 0,
         first_message_at = NULL,
         last_message_at = NULL,
         update_time = ?
     WHERE id = ?`,
    [now, conversationId]
  )
}

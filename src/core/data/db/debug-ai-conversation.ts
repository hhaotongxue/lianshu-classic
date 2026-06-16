/**
 * AI 会话调试工具
 * 用于检查数据库状态和排查问题
 */
import { getDb } from './database'

/**
 * 检查数据库表是否存在
 */
export async function checkTables() {
  console.log('🔍 检查数据库表...')

  try {
    const db = await getDb()

    // 检查 ai_conversation 表
    const conversationTable = await db.select<any[]>(
      `SELECT name FROM sqlite_master WHERE type='table' AND name='ai_conversation'`
    )
    console.log('ai_conversation 表:', conversationTable.length > 0 ? '✅ 存在' : '❌ 不存在')

    // 检查 ai_message 表
    const messageTable = await db.select<any[]>(
      `SELECT name FROM sqlite_master WHERE type='table' AND name='ai_message'`
    )
    console.log('ai_message 表:', messageTable.length > 0 ? '✅ 存在' : '❌ 不存在')

    return {
      conversationTableExists: conversationTable.length > 0,
      messageTableExists: messageTable.length > 0
    }
  } catch (error) {
    console.error('❌ 检查表失败:', error)
    return {
      conversationTableExists: false,
      messageTableExists: false
    }
  }
}

/**
 * 查看所有会话
 */
export async function viewAllConversations() {
  console.log('📋 查看所有会话...')

  try {
    const db = await getDb()

    const conversations = await db.select<any[]>(
      `SELECT * FROM ai_conversation ORDER BY create_time DESC`
    )

    console.log(`找到 ${conversations.length} 个会话:`)
    conversations.forEach((conv, idx) => {
      console.log(`\n会话 ${idx + 1}:`)
      console.log('  ID:', conv.id)
      console.log('  标题:', conv.title)
      console.log('  工作区:', conv.workspace || '(无)')
      console.log('  消息数:', conv.message_count)
      console.log('  状态:', conv.status)
      console.log('  已删除:', conv.deleted === 1 ? '是' : '否')
      console.log('  创建时间:', conv.create_time)
      console.log('  最后消息:', conv.last_message_at || '(无)')
    })

    return conversations
  } catch (error) {
    console.error('❌ 查看会话失败:', error)
    return []
  }
}

/**
 * 查看指定会话的所有消息
 */
export async function viewConversationMessages(conversationId: string) {
  console.log('💬 查看会话消息:', conversationId)

  try {
    const db = await getDb()

    const messages = await db.select<any[]>(
      `SELECT * FROM ai_message WHERE conversation_id = ? ORDER BY message_index`,
      [conversationId]
    )

    console.log(`找到 ${messages.length} 条消息:`)
    messages.forEach((msg, idx) => {
      console.log(`\n消息 ${idx + 1}:`)
      console.log('  ID:', msg.id)
      console.log('  角色:', msg.role)
      console.log('  内容:', msg.content.substring(0, 50) + (msg.content.length > 50 ? '...' : ''))
      console.log('  序号:', msg.message_index)
      console.log('  创建时间:', msg.create_time)
      if (msg.thinking_json) {
        console.log('  有思考过程: ✅')
      }
      if (msg.token_usage_json) {
        console.log('  有 Token 统计: ✅')
      }
    })

    return messages
  } catch (error) {
    console.error('❌ 查看消息失败:', error)
    return []
  }
}

/**
 * 清空所有会话数据（谨慎使用！）
 */
export async function clearAllData() {
  console.log('⚠️ 清空所有会话数据...')

  try {
    const db = await getDb()

    await db.execute(`DELETE FROM ai_message`)
    await db.execute(`DELETE FROM ai_conversation`)

    console.log('✅ 所有数据已清空')
    return true
  } catch (error) {
    console.error('❌ 清空数据失败:', error)
    return false
  }
}

/**
 * 完整的数据库诊断
 */
export async function diagnose() {
  console.log('🔬 开始数据库诊断...\n')

  // 1. 检查表
  console.log('=== 步骤 1: 检查表结构 ===')
  const tables = await checkTables()

  if (!tables.conversationTableExists || !tables.messageTableExists) {
    console.error('❌ 数据库表不存在！请确保已运行 initAllDatabases()')
    return
  }

  // 2. 查看会话
  console.log('\n=== 步骤 2: 查看所有会话 ===')
  const conversations = await viewAllConversations()

  // 3. 查看消息
  if (conversations.length > 0) {
    console.log('\n=== 步骤 3: 查看第一个会话的消息 ===')
    await viewConversationMessages(conversations[0].id)
  }

  // 4. 总结
  console.log('\n=== 诊断总结 ===')
  console.log('✅ 表结构: 正常')
  console.log(`📊 会话数量: ${conversations.length}`)
  console.log(`💬 总消息数: ${conversations.reduce((sum, c) => sum + (c.message_count || 0), 0)}`)

  if (conversations.length === 0) {
    console.log('\n💡 提示: 没有会话数据。请尝试:')
    console.log('   1. 打开 AI 主页面')
    console.log('   2. 发送一条消息')
    console.log('   3. 再次运行诊断')
  }
}

// 导出到全局，方便在控制台调用
if (typeof window !== 'undefined') {
  (window as any).aiDebug = {
    checkTables,
    viewAllConversations,
    viewConversationMessages,
    clearAllData,
    diagnose
  }
  console.log('💡 调试工具已加载，可以在控制台使用:')
  console.log('   window.aiDebug.diagnose() - 完整诊断')
  console.log('   window.aiDebug.checkTables() - 检查表')
  console.log('   window.aiDebug.viewAllConversations() - 查看所有会话')
  console.log('   window.aiDebug.viewConversationMessages(id) - 查看会话消息')
  console.log('   window.aiDebug.clearAllData() - 清空所有数据')
}

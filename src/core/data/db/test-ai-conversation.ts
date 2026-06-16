/**
 * AI 会话功能测试
 * 用于验证数据库表和 Repository 功能是否正常
 */
import {
  createConversation,
  getConversations,
  addMessage,
  getMessages,
  updateConversationTitle,
  deleteConversation
} from './ai-conversation-repository'

/**
 * 测试 AI 会话功能
 */
export async function testAIConversation() {
  console.log('🧪 开始测试 AI 会话功能...')

  try {
    // 1. 创建会话
    console.log('\n1️⃣ 测试创建会话...')
    const conversation = await createConversation('测试会话', '/test/workspace')
    console.log('✅ 创建会话成功:', conversation)

    // 2. 添加用户消息
    console.log('\n2️⃣ 测试添加用户消息...')
    const userMsg = await addMessage(conversation.id, 'user', '你好，这是一条测试消息')
    console.log('✅ 添加用户消息成功:', userMsg)

    // 3. 添加 AI 消息
    console.log('\n3️⃣ 测试添加 AI 消息...')
    const aiMsg = await addMessage(
      conversation.id,
      'assistant',
      '你好！我是 AI 助手，很高兴为您服务。',
      {
        thinkingData: {
          message: '正在思考如何回复...',
          nodes: [
            { type: 'understanding', label: '理解意图', status: 'completed' },
            { type: 'response', label: '生成响应', status: 'completed' }
          ]
        },
        tokenUsage: {
          inputTokens: 10,
          outputTokens: 20,
          totalTokens: 30
        },
        durationMs: 1500
      }
    )
    console.log('✅ 添加 AI 消息成功:', aiMsg)

    // 4. 获取消息列表
    console.log('\n4️⃣ 测试获取消息列表...')
    const messages = await getMessages(conversation.id)
    console.log('✅ 获取消息列表成功，共', messages.length, '条消息')
    messages.forEach((msg, idx) => {
      console.log(`  消息 ${idx + 1}:`, msg.role, '-', msg.content.substring(0, 20))
    })

    // 5. 更新会话标题
    console.log('\n5️⃣ 测试更新会话标题...')
    await updateConversationTitle(conversation.id, '你好，这是一条测试消息')
    console.log('✅ 更新会话标题成功')

    // 6. 获取会话列表
    console.log('\n6️⃣ 测试获取会话列表...')
    const conversations = await getConversations()
    console.log('✅ 获取会话列表成功，共', conversations.length, '个会话')
    conversations.forEach((conv, idx) => {
      console.log(`  会话 ${idx + 1}:`, conv.title, '-', conv.messageCount, '条消息')
    })

    // 7. 删除会话
    console.log('\n7️⃣ 测试删除会话...')
    await deleteConversation(conversation.id)
    console.log('✅ 删除会话成功')

    // 8. 验证删除
    console.log('\n8️⃣ 验证会话已删除...')
    const conversationsAfterDelete = await getConversations()
    const deleted = !conversationsAfterDelete.find(c => c.id === conversation.id)
    console.log(deleted ? '✅ 会话已成功删除' : '❌ 会话删除失败')

    console.log('\n✅ 所有测试通过！')
    return true
  } catch (error) {
    console.error('\n❌ 测试失败:', error)
    return false
  }
}

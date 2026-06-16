/**
 * 消息修剪器
 * 自动压缩历史消息，避免上下文溢出
 */

/**
 * 创建消息修剪器
 * 策略：保留系统消息 + 最近 N 条消息
 */
export function createMessageModifier() {
  const MAX_MESSAGES = 20;  // 保留最近 20 条消息

  return async (messages: any[]) => {
    if (messages.length <= MAX_MESSAGES) {
      return messages;
    }

    console.log(`[MessageModifier] 消息数量 ${messages.length} 超过限制，执行压缩...`);

    // 策略：保留系统消息 + 最近 N 条消息
    const systemMessages = messages.filter(m => m.role === 'system');
    const nonSystemMessages = messages.filter(m => m.role !== 'system');

    // 计算需要压缩的消息
    const messagesToCompress = nonSystemMessages.slice(0, -MAX_MESSAGES);
    const recentMessages = nonSystemMessages.slice(-MAX_MESSAGES);

    // 生成摘要（简单版本：提取关键信息）
    let summary = '对话历史摘要：\n';
    const userMessages = messagesToCompress.filter(m => m.role === 'user');
    if (userMessages.length > 0) {
      summary += `- 用户提出了 ${userMessages.length} 个问题\n`;
      summary += `- 讨论的主题包括：${userMessages.slice(0, 3).map(m => m.content.substring(0, 30)).join('、')}...\n`;
    }

    console.log(`[MessageModifier] 压缩前: ${messages.length} 条，压缩后: ${recentMessages.length + 1} 条（含摘要）`);

    // 返回：系统消息 + 摘要 + 最近消息
    return [
      ...systemMessages,
      { role: 'system', content: summary },
      ...recentMessages
    ];
  };
}

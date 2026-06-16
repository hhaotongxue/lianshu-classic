/**
 * 流式数据解析工具
 */

/**
 * 从流式 chunk 中提取文本内容
 * 支持多种格式：
 * - 直接的 content 字段
 * - content 数组
 * - kwargs.content
 * - 消息数组中的最后一条 AI 消息
 */
export function extractTextFromChunk(data: unknown): string {
  if (!data || typeof data !== 'object') return '';

  // 尝试多种格式
  const obj = data as any;

  // 格式1: 直接的 content 字段
  if (typeof obj.content === 'string') {
    return obj.content;
  }

  // 格式2: content 是数组
  if (Array.isArray(obj.content)) {
    return obj.content
      .filter((block: any) => block && block.type === 'text' && block.text)
      .map((block: any) => block.text)
      .join('');
  }

  // 格式3: kwargs.content
  if (obj.kwargs && typeof obj.kwargs.content === 'string') {
    return obj.kwargs.content;
  }

  // 格式4: 消息数组中的最后一条 AI 消息
  if (Array.isArray(obj)) {
    for (let i = obj.length - 1; i >= 0; i--) {
      const msg = obj[i];
      if (msg && (msg.type === 'ai' || msg._getType?.() === 'ai')) {
        if (typeof msg.content === 'string') return msg.content;
        if (Array.isArray(msg.content)) {
          return msg.content
            .filter((block: any) => block && block.type === 'text')
            .map((block: any) => block.text)
            .join('');
        }
      }
    }
  }

  return '';
}

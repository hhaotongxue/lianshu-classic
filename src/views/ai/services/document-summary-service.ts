/**
 * 文档归纳整理服务
 * 收集当前文档的所有子文档内容，发送给 AI 进行归纳总结
 */

import { queryDocuments, queryDocumentById, type DbDocument } from '@/core/data/db/document-repository'
import { generateAIText, streamAIText } from './ai-service'

/**
 * 收集文档及其所有子文档的内容
 */
async function collectDocumentContent(documentId: string): Promise<{
  mainDocument: DbDocument
  subDocuments: DbDocument[]
  totalContent: string
}> {
  // 获取主文档
  const mainDocument = await queryDocumentById(documentId)
  if (!mainDocument) {
    throw new Error('文档不存在')
  }

  // 获取所有子文档（递归获取）
  const subDocuments: DbDocument[] = []

  async function collectChildren(parentId: string) {
    const children = await queryDocuments({
      parentId,
      deleted: false
    })

    for (const child of children) {
      subDocuments.push(child)
      // 递归获取子文档的子文档
      await collectChildren(child.id)
    }
  }

  await collectChildren(documentId)

  // 组合所有内容
  let totalContent = `# ${mainDocument.title}\n\n`

  if (mainDocument.content_md) {
    totalContent += `${mainDocument.content_md}\n\n`
  } else if (mainDocument.content) {
    totalContent += `${mainDocument.content}\n\n`
  }

  // 添加子文档内容
  if (subDocuments.length > 0) {
    totalContent += `## 子文档内容\n\n`

    for (const doc of subDocuments) {
      totalContent += `### ${doc.title}\n\n`

      if (doc.content_md) {
        totalContent += `${doc.content_md}\n\n`
      } else if (doc.content) {
        totalContent += `${doc.content}\n\n`
      }
    }
  }

  return {
    mainDocument,
    subDocuments,
    totalContent
  }
}

/**
 * 归纳整理文档（非流式）
 */
export async function summarizeDocument(
  documentId: string,
  options?: {
    customPrompt?: string
    includeStructure?: boolean
  }
): Promise<{
  summary: string
  documentCount: number
  wordCount: number
}> {
  const { mainDocument, subDocuments, totalContent } = await collectDocumentContent(documentId)

  const systemPrompt = `你是一个专业的文档整理助手。你的任务是阅读用户提供的文档内容，并进行归纳总结。

要求：
1. 提取文档的核心要点和关键信息
2. 保持逻辑清晰，结构合理
3. 使用 Markdown 格式输出
4. 如果文档包含多个子主题，请分别总结
5. 总结要简洁明了，突出重点

${options?.includeStructure ? '6. 在总结开始前，先列出文档的整体结构' : ''}`

  const userPrompt = options?.customPrompt
    ? `${options.customPrompt}\n\n文档内容：\n\n${totalContent}`
    : `请对以下文档进行归纳总结：\n\n${totalContent}`

  const summary = await generateAIText(userPrompt, {
    systemPrompt,
    temperature: 0.7,
    maxTokens: 4000
  })

  return {
    summary,
    documentCount: subDocuments.length + 1,
    wordCount: totalContent.length
  }
}

/**
 * 归纳整理文档（流式）
 */
export async function* summarizeDocumentStream(
  documentId: string,
  options?: {
    customPrompt?: string
    includeStructure?: boolean
  }
): AsyncGenerator<string, void, unknown> {
  const { mainDocument, subDocuments, totalContent } = await collectDocumentContent(documentId)

  const systemPrompt = `你是一个专业的文档整理助手。你的任务是阅读用户提供的文档内容，并进行归纳总结。

要求：
1. 提取文档的核心要点和关键信息
2. 保持逻辑清晰，结构合理
3. 使用 Markdown 格式输出
4. 如果文档包含多个子主题，请分别总结
5. 总结要简洁明了，突出重点

${options?.includeStructure ? '6. 在总结开始前，先列出文档的整体结构' : ''}`

  const userPrompt = options?.customPrompt
    ? `${options.customPrompt}\n\n文档内容：\n\n${totalContent}`
    : `请对以下文档进行归纳总结：\n\n${totalContent}`

  yield* streamAIText(userPrompt, {
    systemPrompt,
    temperature: 0.7,
    maxTokens: 4000
  })
}

/**
 * 获取文档统计信息
 */
export async function getDocumentStats(documentId: string): Promise<{
  mainDocument: DbDocument
  subDocumentCount: number
  totalWordCount: number
  maxDepth: number
}> {
  const mainDocument = await queryDocumentById(documentId)
  if (!mainDocument) {
    throw new Error('文档不存在')
  }

  let subDocumentCount = 0
  let totalWordCount = mainDocument.word_count || 0
  let maxDepth = 0

  async function countChildren(parentId: string, depth: number) {
    const children = await queryDocuments({
      parentId,
      deleted: false
    })

    if (children.length > 0) {
      maxDepth = Math.max(maxDepth, depth)
    }

    for (const child of children) {
      subDocumentCount++
      totalWordCount += child.word_count || 0
      await countChildren(child.id, depth + 1)
    }
  }

  await countChildren(documentId, 1)

  return {
    mainDocument,
    subDocumentCount,
    totalWordCount,
    maxDepth
  }
}

/**
 * 文档内容服务
 * 负责编辑器内容与数据库之间的交互
 */
import { queryDocumentById, updateDocument } from '../db/document-repository';

/**
 * 从数据库加载文档内容到编辑器
 */
export async function loadDocumentToEditor(
  docId: string,
  editorInstance: any
): Promise<any | null> {
  try {
    // 1. 从 DB 获取文档（含 content_md）
    const doc = await queryDocumentById(docId);
    if (!doc) {
      console.error('文档不存在:', docId);
      return null;
    }

    // 2. 加载到编辑器
    const markdown = doc.content_md || '';

    if (editorInstance && typeof editorInstance.setMarkdown === 'function') {
      // 如果文档较大（超过 50KB 或 500 行），先加载预览
      const isLargeDocument = markdown.length > 50000 || markdown.split('\n').length > 500;

      if (isLargeDocument) {
        const lines = markdown.split('\n');
        const previewLines = Math.min(300, lines.length);
        const preview = lines.slice(0, previewLines).join('\n');

        // 先快速显示预览部分
        editorInstance.setMarkdown(preview);
        console.log(`⚡ 快速预览前 ${previewLines} 行（文档较大，完整加载中...）`);

        // 延迟加载完整内容
        if (typeof requestIdleCallback !== 'undefined') {
          requestIdleCallback(() => {
            editorInstance.setMarkdown(markdown);
            console.log('✅ 完整文档加载完成');
          }, { timeout: 200 });
        } else {
          setTimeout(() => {
            editorInstance.setMarkdown(markdown);
            console.log('✅ 完整文档加载完成');
          }, 100);
        }
      } else {
        // 小文档直接加载
        editorInstance.setMarkdown(markdown);
        console.log('✅ 从数据库加载文档（Markdown）');
      }
    }

    return doc;
  } catch (error) {
    console.error('❌ 加载文档失败:', error);
    return null;
  }
}

/**
 * 从编辑器保存文档内容到数据库
 *
 * @param docId - 文档ID
 * @param editorInstance - 编辑器实例（需要有getMarkdown和getJSON方法）
 * @param title - 文档标题
 * @returns 是否保存成功
 */
export async function saveDocumentFromEditor(
  docId: string,
  editorInstance: any,
  title?: string
): Promise<boolean> {
  try {
    // 1. 从编辑器获取内容
    if (!editorInstance) {
      console.error('编辑器实例无效');
      return false;
    }

    // 获取markdown内容（优先保存格式）
    const markdownContent = typeof editorInstance.getMarkdown === 'function'
      ? editorInstance.getMarkdown()
      : '';

    // 获取JSON内容（用于兼容旧数据）
    const jsonContent = typeof editorInstance.getJSON === 'function'
      ? editorInstance.getJSON()
      : null;

    // 获取纯文本内容（用于搜索和统计）
    const textContent = typeof editorInstance.getText === 'function'
      ? editorInstance.getText()
      : '';

    console.log('📝 从编辑器获取内容');

    // 2. 从数据库获取文档信息
    const doc = await queryDocumentById(docId);
    if (!doc) {
      console.error('文档不存在:', docId);
      return false;
    }

    // 3. 更新数据库
    await updateDocument(docId, {
      title: title || doc.title,
      content: textContent,           // 纯文本（用于搜索）
      contentJson: jsonContent,        // JSON格式（兼容旧数据）
      contentMd: markdownContent,      // Markdown格式（主要存储格式）
      wordCount: textContent.length || markdownContent.length,
    });

    console.log('✅ 文档保存成功:', docId);
    return true;
  } catch (error) {
    console.error('❌ 保存文档失败:', error);
    return false;
  }
}

/**
 * 获取文档的markdown内容（从数据库）
 *
 * @param docId - 文档ID
 * @returns markdown内容
 */
export async function getDocumentMarkdown(docId: string): Promise<string | null> {
  try {
    const doc = await queryDocumentById(docId);
    if (!doc) return null;

    // 优先返回 content_md，如果没有才返回 content
    return doc.content_md || doc.content || '';
  } catch (error) {
    console.error('❌ 获取文档markdown失败:', error);
    return null;
  }
}

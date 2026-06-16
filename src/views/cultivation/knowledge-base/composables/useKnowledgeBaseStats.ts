/**
 * useKnowledgeBaseStats - 知识库统计信息
 *
 * 负责：
 * - 计算文档数量
 * - 计算字数统计
 * - 计算最后更新时间
 */

import { computed, type Ref } from 'vue';

export interface Document {
  id?: string;
  title?: string;
  wordCount?: number;
  updateTime?: string;
  createTime?: string;
  children?: Document[];
  [key: string]: any;
}

export function useKnowledgeBaseStats(documents: Ref<Document[]>) {
  /**
   * 统计信息
   */
  const stats = computed(() => {
    const docs = documents.value;

    if (!docs || docs.length === 0) {
      return {
        topLevelChapterCount: 0,
        chapterCount: 0,
        wordCount: 0,
        updateTime: null,
      };
    }

    // 递归统计
    let totalCount = 0;
    let totalWords = 0;
    let latestUpdate: Date | null = null;

    const traverse = (nodes: Document[]) => {
      nodes.forEach(node => {
        totalCount++;
        totalWords += node.wordCount || 0;

        // 更新最新时间
        if (node.updateTime) {
          const updateDate = new Date(node.updateTime);
          if (!latestUpdate || updateDate > latestUpdate) {
            latestUpdate = updateDate;
          }
        }

        // 递归子节点
        if (node.children && node.children.length > 0) {
          traverse(node.children);
        }
      });
    };

    traverse(docs);

    return {
      topLevelChapterCount: docs.length, // 顶层章节数
      chapterCount: totalCount, // 总文档数
      wordCount: totalWords, // 总字数
      updateTime: latestUpdate, // 最后更新时间
    };
  });

  /**
   * 格式化字数
   */
  const formatWordCount = (count: number): string => {
    if (count >= 10000) {
      return `${(count / 10000).toFixed(1)}万`;
    }
    return count.toString();
  };

  /**
   * 格式化日期
   */
  const formatDate = (date: Date | string | null): string => {
    if (!date) return '未知';
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  /**
   * 格式化日期时间
   */
  const formatDateTime = (date: Date | string | null): string => {
    if (!date) return '未知';
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return {
    stats,
    formatWordCount,
    formatDate,
    formatDateTime,
  };
}

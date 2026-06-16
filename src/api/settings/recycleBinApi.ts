/**
 * 回收站 API 层
 * 统一管理各类型数据的回收站操作
 */

import {
  queryDeletedFlashes, restoreFlash, permanentlyDeleteFlash, permanentlyDeleteAllFlashes
} from '@/core/data/db/flash-repository';
import {
  queryDeletedDocuments, restoreDocument, permanentlyDeleteDocument, permanentlyDeleteAllDocuments
} from '@/core/data/db/document-repository';
import {
  queryDeletedKnowledgeBases, restoreKnowledgeBase, permanentlyDeleteKnowledgeBase, permanentlyDeleteAllKnowledgeBases
} from '@/core/data/db/knowledge-base-repository';
import {
  queryDeletedTags, restoreTag, permanentlyDeleteTag, permanentlyDeleteAllTags
} from '@/core/data/db/tag-repository';
import {
  queryDeletedCheckIns, restoreCheckIn, permanentlyDeleteCheckIn, permanentlyDeleteAllCheckIns
} from '@/core/data/db/check-in-repository';
import {
  queryDeletedReadingBooks, restoreReadingBook, permanentlyDeleteReadingBook, permanentlyDeleteAllReadingBooks
} from '@/core/data/db/reading-repository';

// 回收站数据类型
export type RecycleType = 'flash' | 'document' | 'knowledge_base' | 'tag' | 'check_in' | 'reading';

// 统一的回收站数据项
export interface RecycleItem {
  id: string;
  name: string;
  type: RecycleType;
  originalLocation: string;
  deleteTime: string;
}

/**
 * 获取指定类型的已删除数据
 */
export async function getDeletedItems(type: RecycleType): Promise<RecycleItem[]> {
  try {
    switch (type) {
      case 'flash': {
        const items = await queryDeletedFlashes();
        return items.map(item => ({
          id: item.id,
          name: item.title || '无标题闪念',
          type: 'flash' as RecycleType,
          originalLocation: '闪念笔记',
          deleteTime: item.delete_time || '',
        }));
      }
      case 'document': {
        const items = await queryDeletedDocuments();
        return items.map(item => ({
          id: item.id,
          name: item.title || '无标题文档',
          type: 'document' as RecycleType,
          originalLocation: (item as any).knowledge_base_name || '未知知识库',
          deleteTime: item.delete_time || '',
        }));
      }
      case 'knowledge_base': {
        const items = await queryDeletedKnowledgeBases();
        return items.map(item => ({
          id: item.id,
          name: item.name || '未命名知识库',
          type: 'knowledge_base' as RecycleType,
          originalLocation: '知识库',
          deleteTime: item.delete_time || '',
        }));
      }
      case 'tag': {
        const items = await queryDeletedTags();
        return items.map(item => ({
          id: item.id,
          name: item.name || '未命名标签',
          type: 'tag' as RecycleType,
          originalLocation: item.tag_type === 'GLOBAL' ? '全局标签' : '标签',
          deleteTime: item.delete_time || '',
        }));
      }
      case 'check_in': {
        const items = await queryDeletedCheckIns();
        return items.map(item => ({
          id: item.id,
          name: item.title || '未命名打卡',
          type: 'check_in' as RecycleType,
          originalLocation: '打卡设置',
          deleteTime: item.updateTime || '',
        }));
      }
      case 'reading': {
        const items = await queryDeletedReadingBooks();
        return items.map(item => ({
          id: item.id,
          name: item.title || '未命名书籍',
          type: 'reading' as RecycleType,
          originalLocation: item.author ? `作者: ${item.author}` : '阅读',
          deleteTime: item.delete_time || '',
        }));
      }
      default:
        return [];
    }
  } catch (error) {
    console.error(`获取回收站数据失败 [${type}]:`, error);
    return [];
  }
}

/**
 * 恢复指定数据
 */
export async function restoreItem(type: RecycleType, id: string): Promise<void> {
  switch (type) {
    case 'flash': return restoreFlash(id);
    case 'document': return restoreDocument(id);
    case 'knowledge_base': return restoreKnowledgeBase(id);
    case 'tag': return restoreTag(id);
    case 'check_in': return restoreCheckIn(id);
    case 'reading': return restoreReadingBook(id);
  }
}

/**
 * 彻底删除指定数据
 */
export async function permanentlyDeleteItem(type: RecycleType, id: string): Promise<void> {
  switch (type) {
    case 'flash': return permanentlyDeleteFlash(id);
    case 'document': return permanentlyDeleteDocument(id);
    case 'knowledge_base': return permanentlyDeleteKnowledgeBase(id);
    case 'tag': return permanentlyDeleteTag(id);
    case 'check_in': return permanentlyDeleteCheckIn(id);
    case 'reading': return permanentlyDeleteReadingBook(id);
  }
}

/**
 * 清空指定类型的所有已删除数据
 */
export async function clearAll(type: RecycleType): Promise<void> {
  switch (type) {
    case 'flash': return permanentlyDeleteAllFlashes();
    case 'document': return permanentlyDeleteAllDocuments();
    case 'knowledge_base': return permanentlyDeleteAllKnowledgeBases();
    case 'tag': return permanentlyDeleteAllTags();
    case 'check_in': return permanentlyDeleteAllCheckIns();
    case 'reading': return permanentlyDeleteAllReadingBooks();
  }
}

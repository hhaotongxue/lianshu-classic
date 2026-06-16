/**
 * 全局搜索（FTS5 + LIKE 回退）
 * 关键词 ≥ 3 字符：使用 flash_fts / document_fts 虚拟表（trigram 全文检索）
 * 关键词 < 3 字符：回退到主表 LIKE 查询
 */

import { getDb } from './database';

export interface SearchResultItem {
  id: string;
  type: 'flash' | 'document';
  title: string;
  titleHighlighted: string;
  snippet: string;
  knowledgeBaseId?: string;
  updateTime: string;
}

/**
 * 将用户输入转为安全的 FTS5 短语查询
 * 用 "" 包裹实现精确子串匹配，对 trigram tokenizer 效果最好
 */
function buildFtsQuery(keyword: string): string {
  const escaped = keyword.trim().replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * 全局搜索（合并闪念 + 文档结果）
 * @param filterType 不传=全部, 'flash'=仅闪念, 'document'=仅文档
 */
export async function globalSearch(
  keyword: string,
  limit = 20,
  offset = 0,
  filterType?: 'flash' | 'document'
): Promise<SearchResultItem[]> {
  if (!keyword.trim()) return [];

  // trigram tokenizer 要求 >= 3 字符，否则回退 LIKE 查询
  if ([...keyword.trim()].length < 3) {
    return globalSearchLike(keyword.trim(), limit, offset, filterType);
  }

  const db = await getDb();
  const query = buildFtsQuery(keyword);
  const results: SearchResultItem[] = [];

  const perType = filterType ? limit : Math.ceil(limit / 2);

  // 搜索闪念
  if (!filterType || filterType === 'flash') {
    try {
      const rows = await db.select<Array<{
        id: string;
        title_highlighted: string;
        snippet: string;
        update_time: string;
      }>>(
        `SELECT
          f.id,
          highlight(flash_fts, 1, '<mark>', '</mark>') as title_highlighted,
          snippet(flash_fts, 2, '<mark>', '</mark>', '...', 60) as snippet,
          f.update_time
         FROM flash_fts
         JOIN flash f ON f.id = flash_fts.id
         WHERE flash_fts MATCH ? AND f.deleted = 0
         ORDER BY flash_fts.rank
         LIMIT ? OFFSET ?`,
        [query, perType, offset]
      );

      for (const r of rows) {
        results.push({
          id: r.id,
          type: 'flash',
          title: r.title_highlighted.replace(/<\/?mark>/g, ''),
          titleHighlighted: r.title_highlighted,
          snippet: r.snippet,
          updateTime: r.update_time,
        });
      }
    } catch (e) {
      console.warn('[Search] flash_fts 查询失败:', e);
    }
  }

  // 搜索文档
  if (!filterType || filterType === 'document') {
    try {
      const rows = await db.select<Array<{
        id: string;
        title_highlighted: string;
        snippet: string;
        knowledge_base_id: string;
        update_time: string;
      }>>(
        `SELECT
          d.id,
          highlight(document_fts, 2, '<mark>', '</mark>') as title_highlighted,
          snippet(document_fts, 3, '<mark>', '</mark>', '...', 128) as snippet,
          d.knowledge_base_id,
          d.update_time
         FROM document_fts
         JOIN document d ON d.id = document_fts.id
         WHERE document_fts MATCH ? AND d.deleted = 0
         ORDER BY document_fts.rank
         LIMIT ? OFFSET ?`,
        [query, perType, offset]
      );

      for (const r of rows) {
        results.push({
          id: r.id,
          type: 'document',
          title: r.title_highlighted.replace(/<\/?mark>/g, ''),
          titleHighlighted: r.title_highlighted,
          snippet: r.snippet,
          knowledgeBaseId: r.knowledge_base_id,
          updateTime: r.update_time,
        });
      }
    } catch (e) {
      console.warn('[Search] document_fts 查询失败:', e);
    }
  }

  return results;
}

/**
 * 短关键词（< 3 字符）回退：直接 LIKE 查询主表，手动插入 <mark> 标签
 */
function highlightLike(text: string | null, keyword: string): string {
  if (!text) return '';
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.replace(new RegExp(escaped, 'gi'), m => `<mark>${m}</mark>`);
}

function snippetLike(text: string | null, keyword: string, maxLen = 80): string {
  if (!text) return '';
  const idx = text.toLowerCase().indexOf(keyword.toLowerCase());
  if (idx === -1) return highlightLike(text.slice(0, maxLen), keyword);
  const start = Math.max(0, idx - 20);
  const end = Math.min(text.length, idx + maxLen - 20);
  const raw = (start > 0 ? '...' : '') + text.slice(start, end) + (end < text.length ? '...' : '');
  return highlightLike(raw, keyword);
}

async function globalSearchLike(
  keyword: string,
  limit: number,
  offset: number,
  filterType?: 'flash' | 'document'
): Promise<SearchResultItem[]> {
  const db = await getDb();
  const pattern = `%${keyword}%`;
  const results: SearchResultItem[] = [];
  const perType = filterType ? limit : Math.ceil(limit / 2);

  if (!filterType || filterType === 'flash') {
    try {
      const rows = await db.select<Array<{
        id: string;
        content_md: string | null;
        update_time: string;
      }>>(
        `SELECT id, content_md, update_time FROM flash
         WHERE deleted = 0 AND content_md LIKE ?
         ORDER BY update_time DESC LIMIT ? OFFSET ?`,
        [pattern, perType, offset]
      );
      for (const r of rows) {
        results.push({
          id: r.id,
          type: 'flash',
          title: '',
          titleHighlighted: '',
          snippet: snippetLike(r.content_md, keyword),
          updateTime: r.update_time,
        });
      }
    } catch (e) {
      console.warn('[Search] flash LIKE 查询失败:', e);
    }
  }

  if (!filterType || filterType === 'document') {
    try {
      const rows = await db.select<Array<{
        id: string;
        title: string;
        content_md: string | null;
        knowledge_base_id: string;
        update_time: string;
      }>>(
        `SELECT id, title, content_md, knowledge_base_id, update_time FROM document
         WHERE deleted = 0 AND (title LIKE ? OR content_md LIKE ?)
         ORDER BY update_time DESC LIMIT ? OFFSET ?`,
        [pattern, pattern, perType, offset]
      );
      for (const r of rows) {
        results.push({
          id: r.id,
          type: 'document',
          title: r.title,
          titleHighlighted: highlightLike(r.title, keyword),
          snippet: snippetLike(r.content_md, keyword),
          knowledgeBaseId: r.knowledge_base_id,
          updateTime: r.update_time,
        });
      }
    } catch (e) {
      console.warn('[Search] document LIKE 查询失败:', e);
    }
  }

  return results;
}

// ============ FTS 同步函数 ============

export async function upsertFlashFts(
  id: string,
  title: string | null,
  contentMd: string | null
): Promise<void> {
  try {
    const db = await getDb();
    await db.execute(
      'DELETE FROM flash_fts WHERE rowid IN (SELECT rowid FROM flash_fts WHERE id = ?)',
      [id]
    );
    await db.execute(
      'INSERT INTO flash_fts(id, title, content_md) VALUES (?, ?, ?)',
      [id, title ?? '', contentMd ?? '']
    );
  } catch (e) {
    console.warn('[Search] upsertFlashFts 失败:', e);
  }
}

export async function removeFlashFts(id: string): Promise<void> {
  try {
    const db = await getDb();
    await db.execute(
      'DELETE FROM flash_fts WHERE rowid IN (SELECT rowid FROM flash_fts WHERE id = ?)',
      [id]
    );
  } catch (e) {
    console.warn('[Search] removeFlashFts 失败:', e);
  }
}

export async function upsertDocumentFts(
  id: string,
  knowledgeBaseId: string,
  title: string,
  contentMd: string | null
): Promise<void> {
  try {
    const db = await getDb();
    await db.execute(
      'DELETE FROM document_fts WHERE rowid IN (SELECT rowid FROM document_fts WHERE id = ?)',
      [id]
    );
    await db.execute(
      'INSERT INTO document_fts(id, knowledge_base_id, title, content_md) VALUES (?, ?, ?, ?)',
      [id, knowledgeBaseId, title ?? '', contentMd ?? '']
    );
  } catch (e) {
    console.warn('[Search] upsertDocumentFts 失败:', e);
  }
}

export async function removeDocumentFts(id: string): Promise<void> {
  try {
    const db = await getDb();
    await db.execute(
      'DELETE FROM document_fts WHERE rowid IN (SELECT rowid FROM document_fts WHERE id = ?)',
      [id]
    );
  } catch (e) {
    console.warn('[Search] removeDocumentFts 失败:', e);
  }
}

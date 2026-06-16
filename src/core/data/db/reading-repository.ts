import Database from '@tauri-apps/plugin-sql';
import { ReadingBook, Chapter, ReadingNote } from '@/api/trajectory/reading/readingData';
import { getCurrentDateTime } from '../../utils/dateUtils';
import { getDb } from './database';

// ============ 数据结构定义 (DB) ============

export interface DbReadingBook {
    id: string;
    title: string;
    author: string | null;
    cover: string | null;
    description: string | null;
    current_progress: number | null;
    current_chapter_id: string | null;
    current_position: number | null;
    total_words: number;
    add_time: string;
    last_read_time: string | null;
    deleted: number;
    delete_time: string | null;
    create_time: string;
    update_time: string;
}

export interface DbReadingChapter {
    id: string;
    book_id: string;
    title: string | null;
    content: string | null;
    word_count: number;
    chapter_order: number;
    create_time: string;
    update_time: string;
}

export interface DbReadingNote {
    id: string;
    book_id: string;
    chapter_id: string;
    paragraph_index: number | null;
    selected_text: string | null;
    note_content: string | null;
    color: string | null;
    deleted: number;
    delete_time: string | null;
    create_time: string;
    update_time: string;
}

// ============ Helper Functions ============

function toChapter(dbChapter: DbReadingChapter, includeContent: boolean = true): Chapter {
    return {
        id: dbChapter.id,
        title: dbChapter.title || '',
        content: includeContent ? (dbChapter.content || '') : '',
        wordCount: dbChapter.word_count,
        order: dbChapter.chapter_order,
    };
}

function toReadingNote(dbNote: DbReadingNote): ReadingNote {
    return {
        id: dbNote.id,
        bookId: dbNote.book_id,
        chapterId: dbNote.chapter_id,
        paragraphIndex: dbNote.paragraph_index || 0,
        selectedText: dbNote.selected_text || '',
        noteContent: dbNote.note_content || '',
        createTime: dbNote.create_time,
        updateTime: dbNote.update_time,
        color: dbNote.color || undefined,
    };
}

// ============ Book CRUD ============

/**
 * 获取知识库列表 (List with lightweight chapters)
 * 为了列表展示，章节内容可以为空，减少数据传输
 */
export async function getReadingBookList(): Promise<ReadingBook[]> {
    const db = await getDb();

    // 1. 获取所有知识库
    const books = await db.select<DbReadingBook[]>('SELECT * FROM reading_book WHERE deleted = 0 ORDER BY last_read_time DESC, create_time DESC');

    const result: ReadingBook[] = [];

    for (const book of books) {
        // 2. 获取该书的章节列表 (exclude content field for performance if possible, but SELECT * is easier)
        // 为了性能，我们只选必要字段，content 设为空字符串
        const chapters = await db.select<DbReadingChapter[]>(
            'SELECT id, book_id, title, "" as content, word_count, chapter_order, create_time, update_time FROM reading_chapter WHERE book_id = ? ORDER BY chapter_order ASC',
            [book.id]
        );

        result.push({
            id: book.id,
            title: book.title,
            author: book.author || '',
            cover: book.cover || undefined,
            description: book.description || undefined,
            currentProgress: book.current_progress || 0,
            currentChapterId: book.current_chapter_id || undefined,
            currentPosition: book.current_position || 0,
            totalWords: book.total_words,
            addTime: book.add_time,
            lastReadTime: book.last_read_time || undefined,
            chapters: chapters.map(c => toChapter(c, false)),
        });
    }

    return result;
}

/**
 * 获取单个知识库详情 (Full content)
 */
export async function getReadingBookById(id: string): Promise<ReadingBook | null> {
    const db = await getDb();

    const books = await db.select<DbReadingBook[]>('SELECT * FROM reading_book WHERE id = ? AND deleted = 0', [id]);
    if (books.length === 0) return null;
    const book = books[0];

    // Fetch full chapters
    const chapters = await db.select<DbReadingChapter[]>(
        'SELECT * FROM reading_chapter WHERE book_id = ? ORDER BY chapter_order ASC',
        [book.id]
    );

    return {
        id: book.id,
        title: book.title,
        author: book.author || '',
        cover: book.cover || undefined,
        description: book.description || undefined,
        currentProgress: book.current_progress || 0,
        currentChapterId: book.current_chapter_id || undefined,
        currentPosition: book.current_position || 0,
        totalWords: book.total_words,
        addTime: book.add_time,
        lastReadTime: book.last_read_time || undefined,
        chapters: chapters.map(c => toChapter(c, true)),
    };
}

/**
 * 添加知识库 (包含章节)
 */
export async function addReadingBook(book: ReadingBook): Promise<void> {
    const db = await getDb();
    const now = getCurrentDateTime();

    // Insert Book
    await db.execute(
        `INSERT INTO reading_book (
      id, title, author, cover, description,
      current_progress, current_chapter_id, current_position, total_words,
      add_time, last_read_time, deleted, create_time, update_time
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
        [
            book.id,
            book.title,
            book.author || null,
            book.cover || null,
            book.description || null,
            book.currentProgress,
            book.currentChapterId || null,
            book.currentPosition || null,
            book.totalWords,
            book.addTime || now,
            book.lastReadTime || null,
            now,
            now
        ]
    );

    // Insert Chapters (Batch insert might be better but Tauri SQL plugin limitations apply)
    // Loop insert is slow but safe for now.
    // TODO: Optimize batch insert if possible or use transaction
    for (const chapter of book.chapters) {
        await db.execute(
            `INSERT INTO reading_chapter (
        id, book_id, title, content, word_count, chapter_order, create_time, update_time
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                chapter.id,
                book.id,
                chapter.title,
                chapter.content,
                chapter.wordCount,
                chapter.order,
                now,
                now
            ]
        );
    }
}

/**
 * 更新知识库元数据 (进度等)
 */
export async function updateReadingBook(id: string, updates: Partial<ReadingBook>): Promise<void> {
    const db = await getDb();
    const now = getCurrentDateTime();

    const fields: string[] = ['update_time = ?'];
    const values: any[] = [now];

    if (updates.title !== undefined) { fields.push('title = ?'); values.push(updates.title); }
    if (updates.author !== undefined) { fields.push('author = ?'); values.push(updates.author); }
    if (updates.cover !== undefined) { fields.push('cover = ?'); values.push(updates.cover); }
    if (updates.description !== undefined) { fields.push('description = ?'); values.push(updates.description); }
    if (updates.currentProgress !== undefined) { fields.push('current_progress = ?'); values.push(updates.currentProgress); }
    if (updates.currentChapterId !== undefined) { fields.push('current_chapter_id = ?'); values.push(updates.currentChapterId); }
    if (updates.currentPosition !== undefined) { fields.push('current_position = ?'); values.push(updates.currentPosition); }
    if (updates.totalWords !== undefined) { fields.push('total_words = ?'); values.push(updates.totalWords); }
    if (updates.lastReadTime !== undefined) { fields.push('last_read_time = ?'); values.push(updates.lastReadTime); }

    values.push(id);

    await db.execute(`UPDATE reading_book SET ${fields.join(', ')} WHERE id = ?`, values);
}

/**
 * 删除知识库 (软删除)
 */
export async function deleteReadingBook(id: string): Promise<void> {
    const db = await getDb();
    const now = getCurrentDateTime();
    await db.execute('UPDATE reading_book SET deleted = 1, delete_time = ?, update_time = ? WHERE id = ?', [now, now, id]);
    // Notes should also be deleted or hidden? Usually we keep them linked but if book is gone...
    // Implement strict soft delete.
}

// ============ Note CRUD ============

export async function getAllReadingNotes(): Promise<ReadingNote[]> {
    const db = await getDb();
    const notes = await db.select<DbReadingNote[]>('SELECT * FROM reading_note WHERE deleted = 0 ORDER BY create_time DESC');
    return notes.map(toReadingNote);
}

export async function saveReadingNote(note: ReadingNote): Promise<void> {
    const db = await getDb();
    const now = getCurrentDateTime();

    // Check existence
    const existing = await db.select<{ id: string }[]>('SELECT id FROM reading_note WHERE id = ?', [note.id]);

    if (existing.length > 0) {
        // Update
        await db.execute(
            `UPDATE reading_note SET
        note_content = ?, selected_text = ?, color = ?, update_time = ?
       WHERE id = ?`,
            [
                note.noteContent,
                note.selectedText,
                note.color || null,
                now,
                note.id
            ]
        );
    } else {
        // Insert
        await db.execute(
            `INSERT INTO reading_note (
        id, book_id, chapter_id, paragraph_index, selected_text, note_content, color,
        deleted, create_time, update_time
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
            [
                note.id,
                note.bookId,
                note.chapterId,
                note.paragraphIndex,
                note.selectedText,
                note.noteContent,
                note.color || null,
                now,
                now
            ]
        );
    }
}

export async function getNotesByBookId(bookId: string): Promise<ReadingNote[]> {
    const db = await getDb();
    const notes = await db.select<DbReadingNote[]>('SELECT * FROM reading_note WHERE book_id = ? AND deleted = 0 ORDER BY create_time DESC', [bookId]);
    return notes.map(toReadingNote);
}

export async function getNotesByChapterId(chapterId: string): Promise<ReadingNote[]> {
    const db = await getDb();
    const notes = await db.select<DbReadingNote[]>('SELECT * FROM reading_note WHERE chapter_id = ? AND deleted = 0 ORDER BY create_time DESC', [chapterId]);
    return notes.map(toReadingNote);
}

export async function deleteReadingNote(id: string): Promise<void> {
    const db = await getDb();
    const now = getCurrentDateTime();
    await db.execute('UPDATE reading_note SET deleted = 1, delete_time = ?, update_time = ? WHERE id = ?', [now, now, id]);
}

export async function deleteNotesByBookId(bookId: string): Promise<void> {
    const db = await getDb();
    const now = getCurrentDateTime();
    await db.execute('UPDATE reading_note SET deleted = 1, delete_time = ?, update_time = ? WHERE book_id = ?', [now, now, bookId]);
}

// ============ 回收站方法 ============

/**
 * 查询已删除的阅读书籍（回收站）
 */
export async function queryDeletedReadingBooks(): Promise<DbReadingBook[]> {
    const db = await getDb();
    const results = await db.select<DbReadingBook[]>(
        'SELECT * FROM reading_book WHERE deleted = 1 ORDER BY delete_time DESC'
    );
    return results;
}

/**
 * 恢复阅读书籍（从回收站恢复）
 */
export async function restoreReadingBook(id: string): Promise<void> {
    const db = await getDb();
    const now = getCurrentDateTime();
    await db.execute(
        'UPDATE reading_book SET deleted = 0, delete_time = NULL, update_time = ? WHERE id = ?',
        [now, id]
    );
}

/**
 * 彻底删除阅读书籍（物理删除）
 * 会同时删除关联的章节和笔记
 */
export async function permanentlyDeleteReadingBook(id: string): Promise<void> {
    const db = await getDb();
    // 物理删除关联笔记
    await db.execute('DELETE FROM reading_note WHERE book_id = ?', [id]);
    // 物理删除关联章节
    await db.execute('DELETE FROM reading_chapter WHERE book_id = ?', [id]);
    // 物理删除书籍
    await db.execute('DELETE FROM reading_book WHERE id = ?', [id]);
}

/**
 * 彻底删除所有已删除的阅读书籍（清空回收站）
 */
export async function permanentlyDeleteAllReadingBooks(): Promise<void> {
    const db = await getDb();
    const deleted = await db.select<{ id: string }[]>(
        'SELECT id FROM reading_book WHERE deleted = 1'
    );

    for (const { id } of deleted) {
        await db.execute('DELETE FROM reading_note WHERE book_id = ?', [id]);
        await db.execute('DELETE FROM reading_chapter WHERE book_id = ?', [id]);
    }
    await db.execute('DELETE FROM reading_book WHERE deleted = 1');
}

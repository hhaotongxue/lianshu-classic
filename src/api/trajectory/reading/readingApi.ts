import type { ReadingBook, ReadingNote, ReaderSettings, ReadMode, Chapter } from './readingData';
import { PRESET_THEMES } from './readingData';

// LocalStorage keys
// LocalStorage keys
const READER_SETTINGS_KEY = 'lianshu_reader_settings';

// ============ 知识库管理 API ============

import {
    getReadingBookList,
    getReadingBookById as getRepoBookById,
    addReadingBook as addRepoBook,
    updateReadingBook as updateRepoBook,
    deleteReadingBook as deleteRepoBook,
    getAllReadingNotes as getAllRepoNotes,
    saveReadingNote as saveRepoNote,
    deleteReadingNote as deleteRepoNote,
    deleteNotesByBookId as deleteRepoNotesByBookId,
    getNotesByBookId as getRepoNotesByBookId, // Changed name to avoid conflict if any, but actually ok to shadow
    getNotesByChapterId as getRepoNotesByChapterId
} from '@/core/data/db/reading-repository';

/**
 * 获取所有阅读知识库
 */
export const getReadingBooks = async (): Promise<ReadingBook[]> => {
    try {
        return await getReadingBookList();
    } catch (e) {
        console.error('获取阅读知识库失败:', e);
        return [];
    }
};

/**
 * 根据ID获取单本知识库
 */
export const getReadingBookById = async (id: string): Promise<ReadingBook | null> => { // Now Async
    try {
        return await getRepoBookById(id);
    } catch (e) {
        console.error('获取知识库失败:', e);
        return null;
    }
};

/**
 * 添加新知识库
 */
export const addReadingBook = async (book: ReadingBook): Promise<boolean> => { // Now Async
    try {
        await addRepoBook(book);
        return true;
    } catch (e) {
        console.error('添加知识库失败:', e);
        return false;
    }
};

/**
 * 更新知识库信息
 */
export const updateReadingBook = async (id: string, updates: Partial<ReadingBook>): Promise<boolean> => { // Now Async
    try {
        await updateRepoBook(id, updates);
        return true;
    } catch (e) {
        console.error('更新知识库失败:', e);
        return false;
    }
};

/**
 * 删除知识库
 */
export const deleteReadingBook = async (id: string): Promise<boolean> => { // Now Async
    try {
        await deleteRepoBook(id);
        // Notes deleted via constraint or manual check, repo currently has soft delete for book.
        // We should also delete notes.
        await deleteRepoNotesByBookId(id);
        return true;
    } catch (e) {
        console.error('删除知识库失败:', e);
        return false;
    }
};

/**
 * 更新阅读进度
 */
export const updateReadProgress = async (
    id: string,
    chapterId: string,
    position: number,
    progress: number
): Promise<boolean> => {
    return updateReadingBook(id, {
        currentChapterId: chapterId,
        currentPosition: position,
        currentProgress: progress,
        lastReadTime: new Date().toISOString()
    });
};

// ============ 笔记管理 API ============

/**
 * 获取所有笔记
 */
export const getAllNotes = async (): Promise<ReadingNote[]> => {
    try {
        return await getAllRepoNotes();
    } catch (e) {
        console.error('获取笔记失败:', e);
        return [];
    }
};

/**
 * 根据知识库ID获取笔记
 */
export const getNotesByBookId = async (bookId: string): Promise<ReadingNote[]> => {
    try {
        return await getRepoNotesByBookId(bookId);
    } catch (e) {
        console.error('获取笔记失败:', e);
        return [];
    }
};

/**
 * 根据章节ID获取笔记
 */
export const getNotesByChapterId = async (chapterId: string): Promise<ReadingNote[]> => {
    try {
        return await getRepoNotesByChapterId(chapterId);
    } catch (e) {
        console.error('获取笔记失败:', e);
        return [];
    }
};

/**
 * 保存笔记
 */
export const saveReadingNote = async (note: ReadingNote): Promise<boolean> => {
    try {
        await saveRepoNote(note);
        return true;
    } catch (e) {
        console.error('保存笔记失败:', e);
        return false;
    }
};

/**
 * 删除笔记
 */
export const deleteReadingNote = async (id: string): Promise<boolean> => {
    try {
        await deleteRepoNote(id);
        return true;
    } catch (e) {
        console.error('删除笔记失败:', e);
        return false;
    }
};

/**
 * 删除某本书的所有笔记
 */
export const deleteNotesByBookId = async (bookId: string): Promise<boolean> => {
    try {
        await deleteRepoNotesByBookId(bookId);
        return true;
    } catch (e) {
        console.error('删除笔记失败:', e);
        return false;
    }
};

// ============ 阅读设置 API ============

/**
 * 获取阅读器设置 (Keep LocalStorage for Settings)
 */
export const getReaderSettings = (): ReaderSettings => {
    try {
        const stored = localStorage.getItem(READER_SETTINGS_KEY);
        if (stored) {
            return JSON.parse(stored);
        }
    } catch (e) {
        console.error('获取阅读器设置失败:', e);
    }

    // 返回默认设置
    return {
        mode: 'scroll' as ReadMode,
        theme: PRESET_THEMES[0], // 默认跟随系统主题
        autoSave: true
    };
};

/**
 * 保存阅读器设置 (Keep LocalStorage for Settings)
 */
export const saveReaderSettings = (settings: ReaderSettings): boolean => {
    try {
        localStorage.setItem(READER_SETTINGS_KEY, JSON.stringify(settings));
        return true;
    } catch (e) {
        console.error('保存阅读器设置失败:', e);
        return false;
    }
};

// ============ 工具函数 ============

/**
 * 生成唯一ID
 */
export const generateId = (): string => {
    return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * 计算知识库总字数
 */
export const calculateTotalWords = (chapters: Chapter[]): number => {
    return chapters.reduce((total, chapter) => total + chapter.wordCount, 0);
};

/**
 * 计算阅读进度百分比
 */
export const calculateProgress = (
    chapters: Chapter[],
    currentChapterId: string,
    currentPosition: number
): number => {
    const currentIndex = chapters.findIndex(ch => ch.id === currentChapterId);
    if (currentIndex === -1) return 0;

    // 计算已读完章节的字数
    let readWords = 0;
    for (let i = 0; i < currentIndex; i++) {
        readWords += chapters[i].wordCount;
    }

    // 加上当前章节已读字数
    readWords += currentPosition;

    // 计算总字数
    const totalWords = calculateTotalWords(chapters);

    return totalWords > 0 ? Math.min((readWords / totalWords) * 100, 100) : 0;
};

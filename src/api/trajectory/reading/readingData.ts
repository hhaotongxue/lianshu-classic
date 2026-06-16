// 阅读知识库数据类型
export interface ReadingBook {
    id: string;
    title: string;
    author: string;
    cover?: string;
    chapters: Chapter[];
    currentProgress: number; // 0-100
    currentChapterId?: string; // 当前阅读的章节ID
    currentPosition?: number; // 当前章节内的位置(字符索引)
    totalWords: number;
    addTime: string;
    lastReadTime?: string;
    description?: string;
}

// 章节数据类型
export interface Chapter {
    id: string;
    title: string;
    content: string;
    wordCount: number;
    order: number; // 章节顺序
}

// 阅读笔记数据类型
export interface ReadingNote {
    id: string;
    bookId: string;
    chapterId: string;
    paragraphIndex: number; // 段落索引
    selectedText: string; // 选中的原文
    noteContent: string; // 笔记内容
    createTime: string;
    updateTime?: string;
    color?: string; // 高亮颜色
}

// 阅读主题数据类型
export interface ReaderTheme {
    id: string;
    name: string;
    background: string;
    textColor: string;
    fontSize: number;
    fontFamily: string;
    lineHeight: number;
    pageWidth: number; // 阅读区域宽度
}

// 阅读模式
export enum ReadMode {
    SCROLL = 'scroll', // 滚动模式
    PAGE = 'page' // 翻页模式
}

// 阅读设置
export interface ReaderSettings {
    mode: ReadMode;
    theme: ReaderTheme;
    autoSave: boolean; // 是否自动保存进度
}

// 预设主题
export const PRESET_THEMES: ReaderTheme[] = [
    {
        id: 'system',
        name: '跟随系统',
        background: 'var(--color-bg-primary)',
        textColor: 'var(--color-text-primary)',
        fontSize: 18,
        fontFamily: 'system-ui, -apple-system, sans-serif',
        lineHeight: 1.8,
        pageWidth: 800
    },
    {
        id: 'light',
        name: '白天',
        background: '#ffffff',
        textColor: '#1f2937',
        fontSize: 18,
        fontFamily: 'system-ui, -apple-system, sans-serif',
        lineHeight: 1.8,
        pageWidth: 800
    },
    {
        id: 'dark',
        name: '夜间',
        background: '#1a1a1a',
        textColor: '#e5e7eb',
        fontSize: 18,
        fontFamily: 'system-ui, -apple-system, sans-serif',
        lineHeight: 1.8,
        pageWidth: 800
    },
    {
        id: 'sepia',
        name: '护眼',
        background: '#f5f1e8',
        textColor: '#5c4a3c',
        fontSize: 18,
        fontFamily: 'system-ui, -apple-system, sans-serif',
        lineHeight: 1.8,
        pageWidth: 800
    },
    {
        id: 'parchment',
        name: '羊皮纸',
        background: '#f4e8d8',
        textColor: '#4a3728',
        fontSize: 18,
        fontFamily: 'Georgia, serif',
        lineHeight: 1.9,
        pageWidth: 750
    }
];

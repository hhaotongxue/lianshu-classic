<template>
  <div class="reader-page" :style="themeStyles">
    <!-- 顶部工具栏 -->
    <div class="reader-toolbar" :class="{ visible: showToolbar }">
      <div class="toolbar-left">
        <button class="tool-btn" @click="goBack" title="返回书架">
          <ArrowLeft :size="20" />
        </button>
        <span class="book-title-mini">{{ currentBook?.title }}</span>
      </div>
      
      <div class="toolbar-right">
        <button class="tool-btn" @click="toggleToc" title="目录">
          <List :size="20" />
        </button>
        <button class="tool-btn" @click="toggleNotes" title="笔记">
          <FileText :size="20" />
          <span v-if="chapterNotes.length > 0" class="notes-badge">{{ chapterNotes.length }}</span>
        </button>
        <button class="tool-btn" @click="toggleSettings" title="设置">
          <Settings :size="20" />
        </button>
      </div>
    </div>

    <!-- 左侧目录面板 -->
    <transition name="slide-right">
      <div v-if="showToc" class="toc-panel">
        <div class="panel-header">
          <h3>目录</h3>
          <button class="close-btn" @click="showToc = false">
            <X :size="18" />
          </button>
        </div>
        <div class="toc-list">
          <div
            v-for="chapter in currentBook?.chapters"
            :key="chapter.id"
            class="toc-item"
            :class="{ active: currentChapterId === chapter.id }"
            @click="jumpToChapter(chapter.id)"
          >
            <span class="chapter-order">{{ chapter.order }}</span>
            <span class="chapter-title">{{ chapter.title }}</span>
          </div>
        </div>
      </div>
    </transition>

    <!-- 右侧笔记面板 -->
    <transition name="slide-left">
      <div v-if="showNotes" class="notes-panel">
        <div class="panel-header">
          <h3>笔记</h3>
          <button class="close-btn" @click="showNotes = false">
            <X :size="18" />
          </button>
        </div>
        <div class="notes-list">
          <div v-if="chapterNotes.length === 0" class="empty-notes">
            <StickyNote :size="32" class="empty-icon" />
            <p>暂无笔记</p>
          </div>
          <div
            v-for="note in chapterNotes"
            :key="note.id"
            class="note-item"
          >
            <div class="note-quote">"{{ note.selectedText }}"</div>
            <div class="note-content">{{ note.noteContent }}</div>
            <div class="note-footer">
              <span class="note-time">{{ formatNoteTime(note.createTime) }}</span>
              <button class="note-delete" @click="deleteNote(note.id)">
                <Trash2 :size="14" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- 右侧设置面板 -->
    <transition name="slide-left">
      <div v-if="showSettings" class="settings-panel">
        <div class="panel-header">
          <h3>阅读设置</h3>
          <button class="close-btn" @click="showSettings = false">
            <X :size="18" />
          </button>
        </div>
        
        <div class="settings-content">
          <!-- 阅读模式 -->
          <div class="setting-group">
            <label>阅读模式</label>
            <div class="mode-tabs">
              <button
                class="mode-tab"
                :class="{ active: settings.mode === 'scroll' }"
                @click="changeMode('scroll')"
              >
                <AlignJustify :size="16" />
                滚动
              </button>
              <button
                class="mode-tab"
                :class="{ active: settings.mode === 'page' }"
                @click="changeMode('page')"
              >
                <BookOpen :size="16" />
                翻页
              </button>
            </div>
          </div>

          <!-- 主题选择 -->
          <div class="setting-group">
            <label>主题</label>
            <div class="theme-grid">
              <div
                v-for="theme in presetThemes"
                :key="theme.id"
                class="theme-option"
                :class="{ active: settings.theme.id === theme.id }"
                @click="changeTheme(theme)"
              >
                <div class="theme-preview" :style="{ background: theme.background, color: theme.textColor }">
                  Aa
                </div>
                <span>{{ theme.name }}</span>
              </div>
            </div>
          </div>

          <!-- 字体大小 -->
          <div class="setting-group">
            <label>字体大小</label>
            <div class="slider-group">
              <button @click="changeFontSize(-2)">
                <Minus :size="16" />
              </button>
              <input
                type="range"
                min="14"
                max="28"
                step="2"
                v-model="settings.theme.fontSize"
                @input="saveSettings"
              />
              <button @click="changeFontSize(2)">
                <Plus :size="16" />
              </button>
              <span class="size-value">{{ settings.theme.fontSize }}px</span>
            </div>
          </div>

          <!-- 行高 -->
          <div class="setting-group">
            <label>行高</label>
            <div class="slider-group">
              <input
                type="range"
                min="1.0"
                max="2.4"
                step="0.1"
                v-model="settings.theme.lineHeight"
                @input="saveSettings"
              />
              <span class="size-value">{{ settings.theme.lineHeight }}</span>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- 阅读区域 -->
    <div
      ref="readerContainer"
      class="reader-container"
      :class="{ 'page-mode': settings.mode === 'page' }"
      @mouseup="handleTextSelection"
      @click="toggleToolbar"
    >
      <div v-if="currentChapter" class="chapter-content" :style="contentStyles">
        <h1 class="chapter-title">{{ currentChapter.title }}</h1>
        <div class="chapter-text" v-html="formatContent(currentChapter.content)"></div>
        
        <!-- 翻页模式导航 -->
        <div v-if="settings.mode === 'page'" class="page-navigation">
          <button
            class="nav-btn prev"
            :disabled="!hasPrevChapter"
            @click.stop="prevChapter"
          >
            <ChevronLeft :size="24" />
          </button>
          <button
            class="nav-btn next"
            :disabled="!hasNextChapter"
            @click.stop="nextChapter"
          >
            <ChevronRight :size="24" />
          </button>
        </div>
      </div>
    </div>

    <!-- 底部进度条 -->
    <div class="reader-footer" :class="{ visible: showToolbar }">
      <div class="progress-info">
        <span>{{ currentChapterOrder }}/{{ totalChapters }}</span>
        <span>{{ Math.round(readProgress) }}%</span>
      </div>
      <div class="progress-bar-container">
        <div class="progress-bar-fill" :style="{ width: readProgress + '%' }"></div>
      </div>
    </div>

    <!-- 笔记创建弹窗 -->
    <div v-if="showNoteModal" class="modal-overlay" @click="closeNoteModal">
      <div class="note-modal" @click.stop>
        <div class="note-modal-header">
          <h4>添加笔记</h4>
          <button @click="closeNoteModal">
            <X :size="18" />
          </button>
        </div>
        <div class="note-modal-body">
          <div class="selected-quote">"{{ selectedText }}"</div>
          <textarea
            ref="noteInput"
            v-model="noteContent"
            placeholder="写下你的想法..."
            rows="4"
          ></textarea>
        </div>
        <div class="note-modal-footer">
          <button class="btn-cancel" @click="closeNoteModal">取消</button>
          <button class="btn-save" @click="saveNote">保存</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import {
  ArrowLeft,
  List,
  FileText,
  Settings,
  X,
  StickyNote,
  Trash2,
  AlignJustify,
  BookOpen,
  Minus,
  Plus,
  ChevronLeft,
  ChevronRight
} from 'lucide-vue-next';
import type { ReadingBook, Chapter, ReadingNote, ReaderSettings, ReaderTheme } from '@/api/trajectory/reading/readingData';
import { PRESET_THEMES, ReadMode } from '@/api/trajectory/reading/readingData';
import {
  getReadingBookById,
  updateReadProgress,
  getNotesByChapterId,
  saveReadingNote,
  deleteReadingNote as deleteNoteApi,
  getReaderSettings,
  saveReaderSettings,
  generateId,
  calculateProgress
} from '@/api/trajectory/reading/readingApi';

const router = useRouter();
const route = useRoute();

// 状态
const currentBook = ref<ReadingBook | null>(null);
const currentChapterId = ref<string>('');
const showToolbar = ref(true);
const showToc = ref(false);
const showNotes = ref(false);
const showSettings = ref(false);
const showNoteModal = ref(false);
const selectedText = ref('');
const noteContent = ref('');
const chapterNotes = ref<ReadingNote[]>([]);
const settings = ref<ReaderSettings>(getReaderSettings());
const presetThemes = PRESET_THEMES;
const readerContainer = ref<HTMLElement>();
const noteInput = ref<HTMLTextAreaElement>();

// 计算属性
const currentChapter = computed(() => {
  if (!currentBook.value) return null;
  return currentBook.value.chapters.find(ch => ch.id === currentChapterId.value) || null;
});

const currentChapterOrder = computed(() => currentChapter.value?.order || 0);
const totalChapters = computed(() => currentBook.value?.chapters.length || 0);

const hasPrevChapter = computed(() => {
  if (!currentBook.value) return false;
  const currentOrder = currentChapterOrder.value;
  return currentOrder > 1;
});

const hasNextChapter = computed(() => {
  if (!currentBook.value) return false;
  const currentOrder = currentChapterOrder.value;
  return currentOrder < totalChapters.value;
});

const readProgress = computed(() => {
  if (!currentBook.value) return 0;
  return currentBook.value.currentProgress;
});

const themeStyles = computed(() => ({
  backgroundColor: settings.value.theme.background,
  color: settings.value.theme.textColor
}));

const contentStyles = computed(() => ({
  fontSize: `${settings.value.theme.fontSize}px`,
  lineHeight: settings.value.theme.lineHeight,
  fontFamily: settings.value.theme.fontFamily,
  maxWidth: `${settings.value.theme.pageWidth}px`
}));

// 加载知识库
const loadBook = async () => {
  const bookId = route.params.id as string;
  const book = await getReadingBookById(bookId);
  
  if (!book) {
    router.push('/cultivation/reading');
    return;
  }
  
  currentBook.value = book;
  
  // 加载上次阅读位置
  if (book.currentChapterId) {
    currentChapterId.value = book.currentChapterId;
  } else {
    // 默认第一章
    currentChapterId.value = book.chapters[0]?.id || '';
  }
  
  await loadChapterNotes();
};

// 加载章节笔记
const loadChapterNotes = async () => {
  if (currentChapterId.value) {
    chapterNotes.value = await getNotesByChapterId(currentChapterId.value);
  }
};

// 返回书架
const goBack = () => {
  router.push('/cultivation/reading');
};

// 切换工具栏
const toggleToolbar = () => {
  showToolbar.value = !showToolbar.value;
};

// 切换目录
const toggleToc = () => {
  showToc.value = !showToc.value;
  showNotes.value = false;
  showSettings.value = false;
};

// 切换笔记
const toggleNotes = () => {
  showNotes.value = !showNotes.value;
  showToc.value = false;
  showSettings.value = false;
};

// 切换设置
const toggleSettings = () => {
  showSettings.value = !showSettings.value;
  showToc.value = false;
  showNotes.value = false;
};

// 跳转章节
const jumpToChapter = async (chapterId: string) => {
  currentChapterId.value = chapterId;
  showToc.value = false;
  await loadChapterNotes();
  await updateProgress();
  
  // 滚动到顶部
  if (readerContainer.value) {
    readerContainer.value.scrollTop = 0;
  }
};

// 上一章
const prevChapter = () => {
  if (!currentBook.value || !hasPrevChapter.value) return;
  const currentOrder = currentChapterOrder.value;
  const prevChapter = currentBook.value.chapters.find(ch => ch.order === currentOrder - 1);
  if (prevChapter) {
    jumpToChapter(prevChapter.id);
  }
};

// 下一章
const nextChapter = () => {
  if (!currentBook.value || !hasNextChapter.value) return;
  const currentOrder = currentChapterOrder.value;
  const nextChapter = currentBook.value.chapters.find(ch => ch.order === currentOrder + 1);
  if (nextChapter) {
    jumpToChapter(nextChapter.id);
  }
};

// 更新进度
const updateProgress = async () => {
  if (!currentBook.value) return;
  
  const progress = calculateProgress(
    currentBook.value.chapters,
    currentChapterId.value,
    0
  );
  
  await updateReadProgress(currentBook.value.id, currentChapterId.value, 0, progress);
  if (currentBook.value) {
    currentBook.value.currentProgress = progress;
  }
};

// 格式化内容
const formatContent = (content: string): string => {
  // 将换行转换为段落
  return content
    .split('\n')
    .filter(line => line.trim())
    .map(line => `<p>${line.trim()}</p>`)
    .join('');
};

// 处理文本选中
const handleTextSelection = () => {
  const selection = window.getSelection();
  const text = selection?.toString().trim();
  
  if (text && text.length > 0 && text.length < 500) {
    selectedText.value = text;
    showNoteModal.value = true;
    noteContent.value = '';
    
    nextTick(() => {
      noteInput.value?.focus();
    });
  }
};

// 关闭笔记弹窗
const closeNoteModal = () => {
  showNoteModal.value = false;
  selectedText.value = '';
  noteContent.value = '';
  window.getSelection()?.removeAllRanges();
};

// 保存笔记
const saveNote = async () => {
  if (!noteContent.value.trim() || !currentBook.value) {
    closeNoteModal();
    return;
  }
  
  const note: ReadingNote = {
    id: generateId(),
    bookId: currentBook.value.id,
    chapterId: currentChapterId.value,
    paragraphIndex: 0, // 简化处理
    selectedText: selectedText.value,
    noteContent: noteContent.value.trim(),
    createTime: new Date().toISOString()
  };
  
  await saveReadingNote(note);
  await loadChapterNotes();
  closeNoteModal();
};

// 删除笔记
const deleteNote = async (noteId: string) => {
  if (confirm('确定删除这条笔记吗?')) {
    await deleteNoteApi(noteId);
    await loadChapterNotes();
  }
};

// 格式化笔记时间
const formatNoteTime = (timeStr: string): string => {
  const date = new Date(timeStr);
  return `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
};

// 更改阅读模式
const changeMode = (mode: ReadMode) => {
  settings.value.mode = mode;
  saveSettings();
};

// 更改主题
const changeTheme = (theme: ReaderTheme) => {
  settings.value.theme = { ...theme };
  saveSettings();
};

// 更改字体大小
const changeFontSize = (delta: number) => {
  const newSize = settings.value.theme.fontSize + delta;
  if (newSize >= 14 && newSize <= 28) {
    settings.value.theme.fontSize = newSize;
    saveSettings();
  }
};

// 保存设置
const saveSettings = () => {
  saveReaderSettings(settings.value);
};

// 键盘快捷键
const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'ArrowLeft') {
    prevChapter();
  } else if (e.key === 'ArrowRight') {
    nextChapter();
  }
};

onMounted(() => {
  loadBook();
  document.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown);
  updateProgress();
});
</script>

<style scoped>
.reader-page {
  width: 100%;
  height: 100vh;
  position: relative;
  overflow: hidden; /* Prevent parent scrollbar from toolbar/footer overflow */
  transition: background-color 0.3s, color 0.3s;
}

/* 工具栏 */
.reader-toolbar {
  position: absolute;
  top: -60px;
  left: 0;
  right: 0;
  height: 60px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 24px;
  background: var(--color-bg-secondary);
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text-primary);
  backdrop-filter: blur(10px);
  z-index: 100;
  transition: top 0.3s;
}

.reader-toolbar.visible {
  top: 0;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.book-title-mini {
  color: var(--color-text-primary);
  font-size: 16px;
  font-weight: 600;
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tool-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background: var(--color-bg-hover);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  color: var(--color-text-primary);
  cursor: pointer;
  transition: all 0.2s;
}

.tool-btn:hover {
  background: var(--color-bg-active);
}

.notes-badge {
  position: absolute;
  top: 6px;
  right: 6px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  background: #ef4444;
  border-radius: 8px;
  font-size: 10px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 侧边面板通用样式 */
.toc-panel,
.notes-panel,
.settings-panel {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 320px;
  background: var(--color-bg-card);
  color: var(--color-text-primary);
  box-shadow: 0 0 20px rgba(0, 0, 0, 0.2);
  z-index: 110;
  display: flex;
  flex-direction: column;
}

.toc-panel {
  left: 0;
}

.notes-panel,
.settings-panel {
  right: 0;
}

.panel-header {
  display: flex;
 justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid var(--color-border);
}

.panel-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.close-btn {
  background: transparent;
  border: none;
  color: var(--color-text-secondary);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: all 0.2s;
}

.close-btn:hover {
  background: rgba(0, 0, 0, 0.05);
}

/* 目录列表 */
.toc-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.toc-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.toc-item:hover {
  background: var(--color-bg-hover);
}

.toc-item.active {
  background: var(--color-bg-active);
  font-weight: 600;
}

.chapter-order {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg-hover);
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
}

.chapter-title {
  flex: 1;
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 笔记列表 */
.notes-list {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.empty-notes {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: #9ca3af;
  gap: 12px;
}

.empty-icon {
  opacity: 0.3;
}

.note-item {
  padding: 16px;
  background: var(--color-bg-secondary);
  border-radius: 8px;
  margin-bottom: 12px;
}

.note-quote {
  font-size: 13px;
  font-style: italic;
  color: var(--color-text-secondary);
  margin-bottom: 8px;
  padding-left: 12px;
  border-left: 3px solid var(--color-border);
}

.note-content {
  font-size: 14px;
  line-height: 1.6;
  margin-bottom: 8px;
}

.note-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.note-time {
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.note-delete {
  background: transparent;
  border: none;
  color: var(--color-text-tertiary);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: all 0.2s;
}

.note-delete:hover {
  color: #ef4444;
  background: rgba(239, 68, 68, 0.1);
}

/* 设置面板 */
.settings-content {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.setting-group {
  margin-bottom: 28px;
}

.setting-group label {
  display: block;
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 12px;
}

.mode-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.mode-tab {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 12px;
  background: var(--color-bg-secondary);
  border: 1px solid transparent;
  border-radius: 8px;
  color: var(--color-text-primary);
  cursor: pointer;
  transition: all 0.2s;
  font-size: 14px;
}

.mode-tab:hover {
  background: var(--color-bg-hover);
}

.mode-tab.active {
  background: var(--color-bg-active);
  border-color: currentColor;
  font-weight: 600;
}

.theme-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.theme-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 12px;
  border: 2px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.theme-option:hover {
  border-color: rgba(0, 0, 0, 0.2);
}

.theme-option.active {
  border-color: currentColor;
}

.theme-preview {
  width: 80px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  font-size: 24px;
  font-weight: 600;
}

.slider-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.slider-group button {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg-secondary);
  border: none;
  border-radius: 6px;
  color: var(--color-text-primary);
  cursor: pointer;
  transition: all 0.2s;
}

.slider-group button:hover {
  background: var(--color-bg-hover);
}

.slider-group input[type="range"] {
  flex: 1;
}

.size-value {
  flex-shrink: 0;
  min-width: 50px;
  font-size: 13px;
  font-weight: 600;
  text-align: right;
}

/* 阅读区域 */
.reader-container {
  width: 100%;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 80px 0;
  display: flex;
  justify-content: center;
}

.reader-container.page-mode {
  overflow: hidden;
}

.chapter-content {
  width: 100%;
  padding: 40px;
  margin: 0 auto;
  position: relative;
  transition: all 0.3s;
}

.chapter-title {
  font-size: 32px;
  font-weight: 700;
  margin: 0 0 40px;
  text-align: center;
}

.chapter-text :deep(p) {
  margin: 0 0 1.5em;
  text-indent: 2em;
  text-align: justify;
}

.page-navigation {
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  transform: translateY(-50%);
  display: flex;
  justify-content: space-between;
  padding: 0 20px;
  pointer-events: none;
  z-index: 10;
}

.nav-btn {
  pointer-events: auto;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.2);
  border: none;
  border-radius: 50%;
  color: currentColor;
  cursor: pointer;
  transition: all 0.2s;
  opacity: 0.6;
}

.nav-btn:hover:not(:disabled) {
  opacity: 1;
  background: rgba(0, 0, 0, 0.3);
}

.nav-btn:disabled {
  opacity: 0.2;
  cursor: not-allowed;
}

/* 底部进度条 */
.reader-footer {
  position: absolute;
  bottom: -60px;
  left: 0;
  right: 0;
  height: 60px;
  background: var(--color-bg-secondary);
  border-top: 1px solid var(--color-border);
  color: var(--color-text-primary);
  backdrop-filter: blur(10px);
  z-index: 100;
  padding: 12px 24px;
  transition: bottom 0.3s;
}

.reader-footer.visible {
  bottom: 0;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  color: var(--color-text-secondary);
  font-size: 13px;
  margin-bottom: 8px;
}

.progress-bar-container {
  height: 4px;
  background: var(--color-bg-hover);
  border-radius: 2px;
  overflow: hidden;
}

.progress-bar-fill {
  height: 100%;
  background: #10b981;
  transition: width 0.3s;
}

/* 笔记弹窗 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 200;
}

.note-modal {
  background: var(--color-bg-card);
  color: var(--color-text-primary);
  border-radius: 12px;
  width: 90%;
  max-width: 500px;
  overflow: hidden;
}

.note-modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid var(--color-border);
}

.note-modal-header h4 {
  margin: 0;
  font-size: 16px;
}

.note-modal-header button {
  background: transparent;
  border: none;
  cursor: pointer;
  color: #6b7280;
}

.note-modal-body {
  padding: 20px;
}

.selected-quote {
  font-size: 14px;
  font-style: italic;
  color: #6b7280;
  margin-bottom: 12px;
  padding: 12px;
  background: #f3f4f6;
  border-radius: 8px;
  border-left: 3px solid #6366f1;
}

.note-modal-body textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 14px;
  font-family: inherit;
  resize: none;
  box-sizing: border-box;
}

.note-modal-body textarea:focus {
  outline: none;
  border-color: #6366f1;
}

.note-modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 16px 20px;
  border-top: 1px solid #e5e7eb;
}

.note-modal-footer button {
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-cancel {
  background: #f3f4f6;
  color: #6b7280;
}

.btn-cancel:hover {
  background: #e5e7eb;
}

.btn-save {
  background: #1f2937;
  color: #ffffff;
}

.btn-save:hover {
  background: #374151;
}

/* 过渡动画 */
.slide-right-enter-active,
.slide-right-leave-active,
.slide-left-enter-active,
.slide-left-leave-active {
  transition: transform 0.3s;
}

.slide-right-enter-from,
.slide-right-leave-to {
  transform: translateX(-100%);
}

.slide-left-enter-from,
.slide-left-leave-to {
  transform: translateX(100%);
}
</style>

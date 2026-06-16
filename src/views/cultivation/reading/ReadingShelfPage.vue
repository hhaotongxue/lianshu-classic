<template>
  <div class="reading-shelf-page">
    <div class="shelf-container">
        <!-- 页面头部 -->
        <div class="shelf-header">
          <h1 class="shelf-title">我的书架</h1>
          <div class="header-actions">
            <button class="weread-btn" @click="openWeread" title="打开微信读书">
              <ExternalLink :size="16" />
              <span>微信读书</span>
            </button>
            <button class="shelf-add-btn" @click="showAddBookModal = true">
              <Plus :size="16" />
              <span>添加知识库</span>
            </button>
          </div>
        </div>

        <!-- 知识库网格 -->
        <div v-if="books.length > 0" class="books-grid">
        <div
          v-for="book in books"
          :key="book.id"
          class="book-card"
          @click="openBook(book.id)"
        >
          <div class="book-cover">
            <img v-if="book.cover" :src="book.cover" :alt="book.title" />
            <div v-else class="default-cover">
              <BookOpen :size="48" />
            </div>
            
            <!-- 阅读进度条 -->
            <div v-if="book.currentProgress > 0" class="progress-overlay">
              <div class="progress-bar" :style="{ width: book.currentProgress + '%' }"></div>
              <span class="progress-text">{{ Math.round(book.currentProgress) }}%</span>
            </div>
          </div>
          
          <div class="book-info">
            <h3 class="book-title">{{ book.title }}</h3>
            <p class="book-author">{{ book.author }}</p>
            <div class="book-meta">
              <span class="meta-item">
                <FileText :size="12" />
                {{ book.chapters.length }}章
              </span>
              <span class="meta-item">
                <Type :size="12" />
                {{ formatWordCount(book.totalWords) }}字
              </span>
            </div>
            <div v-if="book.lastReadTime" class="last-read">
              最后阅读: {{ formatLastRead(book.lastReadTime) }}
            </div>
          </div>

          <!-- 操作按钮 -->
          <div class="book-actions">
            <button class="action-btn" @click.stop="editBook(book)" title="编辑">
              <Edit3 :size="14" />
            </button>
            <button class="action-btn delete" @click.stop="confirmDelete(book)" title="删除">
              <Trash2 :size="14" />
            </button>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-else class="empty-state">
        <BookOpen :size="64" class="empty-icon" />
        <h3 class="empty-title">书架空空如也</h3>
        <p class="empty-desc">点击上方按钮添加你的第一本书吧</p>
      </div>
    </div>

    <!-- 添加知识库弹窗 -->
    <div v-if="showAddBookModal" class="modal-overlay" @click="closeAddBookModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2>添加知识库</h2>
          <button class="close-btn" @click="closeAddBookModal">
            <X :size="20" />
          </button>
        </div>
        
        <div class="modal-body">
          <div class="form-group">
            <label>书名 *</label>
            <input v-model="newBook.title" placeholder="请输入书名" />
          </div>
          
          <div class="form-group">
            <label>作者 *</label>
            <input v-model="newBook.author" placeholder="请输入作者" />
          </div>
          
          <div class="form-group">
            <label>简介</label>
            <textarea v-model="newBook.description" placeholder="请输入简介" rows="3"></textarea>
          </div>
          
          <div class="form-group">
            <label>内容 *</label>
            <textarea
              v-model="newBook.content"
              placeholder="粘贴知识库内容，使用空行分隔章节"
              rows="10"
            ></textarea>
            <p class="form-hint">提示: 使用 "第X章" 或 "Chapter X" 格式自动识别章节</p>
          </div>
        </div>
        
        <div class="modal-footer">
          <button class="btn btn-cancel" @click="closeAddBookModal">取消</button>
          <button class="btn btn-primary" @click="handleAddBook" :disabled="!canAddBook">
            添加
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { Plus, BookOpen, FileText, Type, Edit3, Trash2, X, ExternalLink } from 'lucide-vue-next';
import type { ReadingBook, Chapter } from '@/api/trajectory/reading/readingData';
import {
  getReadingBooks,
  addReadingBook,
  deleteReadingBook,
  generateId,
  calculateTotalWords
} from '@/api/trajectory/reading/readingApi';

const router = useRouter();

// 检测是否在 Tauri 环境中
const isTauri = typeof window !== 'undefined' && '__TAURI__' in window;

// 打开微信读书
const openWeread = async () => {
  if (isTauri) {
    // 在 Tauri 环境中，创建新窗口
    try {
      const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow');

      // 使用时间戳创建唯一的窗口标签，避免冲突
      const label = `weread_${Date.now()}`;

      // 创建新的 webview 窗口
      const webview = new WebviewWindow(label, {
        url: 'https://weread.qq.com/',
        title: '微信读书',
        width: 1200,
        height: 800,
        minWidth: 800,
        minHeight: 600,
        resizable: true,
        center: true,
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      });

      // 监听窗口创建完成
      webview.once('tauri://created', () => {
        console.log('微信读书窗口已创建');
      });

      // 监听窗口创建错误
      webview.once('tauri://error', (e) => {
        console.error('创建微信读书窗口失败:', e);
      });
    } catch (error) {
      console.error('打开微信读书失败:', error);
      // 降级到浏览器打开
      window.open('https://weread.qq.com/', '_blank');
    }
  } else {
    // 在浏览器环境中，直接打开新标签页
    window.open('https://weread.qq.com/', '_blank');
  }
};

// 状态
const books = ref<ReadingBook[]>([]);
const showAddBookModal = ref(false);
const newBook = ref({
  title: '',
  author: '',
  description: '',
  content: ''
});

// 加载知识库
const loadBooks = async () => {
  books.value = await getReadingBooks();
  // 按最后阅读时间排序
  books.value.sort((a, b) => {
    const timeA = a.lastReadTime ? new Date(a.lastReadTime).getTime() : 0;
    const timeB = b.lastReadTime ? new Date(b.lastReadTime).getTime() : 0;
    return timeB - timeA;
  });
};

// ...

// 处理添加知识库
const handleAddBook = async () => {
  if (!canAddBook.value) return;
  
  const chapters = parseChapters(newBook.value.content);
  const totalWords = calculateTotalWords(chapters);
  
  const book: ReadingBook = {
    id: generateId(),
    title: newBook.value.title.trim(),
    author: newBook.value.author.trim(),
    description: newBook.value.description.trim(),
    chapters,
    currentProgress: 0,
    totalWords,
    addTime: new Date().toISOString()
  };
  
  await addReadingBook(book);
  await loadBooks();
  closeAddBookModal();
};

// ...

// 确认删除
const confirmDelete = async (book: ReadingBook) => {
  if (confirm(`确定要删除《${book.title}》吗?`)) {
    await deleteReadingBook(book.id);
    await loadBooks();
  }
};

onMounted(() => {
  loadBooks();
});

// 计算属性：是否可以添加知识库
const canAddBook = computed(() => {
  return newBook.value.title.trim() && 
         newBook.value.author.trim() && 
         newBook.value.content.trim();
});

// 关闭添加知识库弹窗
const closeAddBookModal = () => {
  showAddBookModal.value = false;
  // 重置表单
  newBook.value = {
    title: '',
    author: '',
    description: '',
    content: ''
  };
};

// 解析章节
const parseChapters = (content: string): Chapter[] => {
  const lines = content.split('\n');
  const chapters: Chapter[] = [];
  let currentChapter: Partial<Chapter> | null = null;
  let currentContent: string[] = [];

  const chapterRegex = /^(第[0-9一二三四五六七八九十百千]+章|Chapter\s+\d+)/;

  lines.forEach((line) => {
    const trimmedLine = line.trim();
    if (chapterRegex.test(trimmedLine)) {
      // 如果已经有正在处理的章节，保存它
      if (currentChapter) {
        currentChapter.content = currentContent.join('\n');
        currentChapter.wordCount = currentChapter.content.length;
        chapters.push(currentChapter as Chapter);
      }
      
      // 开始新章节
      currentChapter = {
        id: generateId(),
        title: trimmedLine,
        order: chapters.length + 1
      };
      currentContent = [];
    } else {
      currentContent.push(line);
    }
  });

  // 处理最后一个章节
  if (currentChapter) {
    currentChapter.content = currentContent.join('\n');
    currentChapter.wordCount = currentChapter.content.length;
    chapters.push(currentChapter as Chapter);
  } else {
    // 如果没有识别出章节，将整个内容作为一个章节
    chapters.push({
      id: generateId(),
      title: '全文',
      content: content,
      wordCount: content.length,
      order: 1
    });
  }

  return chapters;
};

// 格式化字数
const formatWordCount = (count: number) => {
  if (count < 10000) {
    return count.toString();
  }
  return (count / 10000).toFixed(1) + '万';
};

// 格式化最后阅读时间
const formatLastRead = (timeStr: string) => {
  if (!timeStr) return '';
  const date = new Date(timeStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  
  // 以前、昨天、今天
  if (diff < 24 * 60 * 60 * 1000 && date.getDate() === now.getDate()) {
    return `今天 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  }
  
  return `${date.getMonth() + 1}月${date.getDate()}日`;
};

// 打开知识库 (跳转到阅读器)
const openBook = (id: string) => {
  router.push(`/cultivation/reading/${id}`);
};

// 编辑知识库 (暂未实现)
const editBook = (book: ReadingBook) => {
  // TODO: 实现编辑功能
  console.log('Edit book not implemented yet', book);
};
</script>

<style scoped>
.reading-shelf-page {
  width: 100%;
  height: 100vh;
  background: var(--color-bg-primary);
  display: flex;
  justify-content: center;
  overflow: hidden;
}

.shelf-container {
  width: 100%;
  max-width: 1200px;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 32px 40px;
  box-sizing: border-box;
  overflow-y: auto;
}

/* 头部 */
.shelf-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
  flex-shrink: 0;
}

.shelf-title {
  font-size: 28px;
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.weread-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.weread-btn:hover {
  background: var(--color-bg-hover);
  border-color: var(--color-text-primary);
  transform: translateY(-1px);
}



.shelf-add-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.shelf-add-btn:hover {
  background: var(--color-bg-hover);
  border-color: var(--color-text-primary);
  transform: translateY(-1px);
}

/* 知识库网格 */
.books-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 24px;
  padding-bottom: 24px;
}

.book-card {
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 16px;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
  display: flex;
  flex-direction: column;
}

.book-card:hover {
  border-color: var(--color-text-primary);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1);
  transform: translateY(-4px);
}

.book-card:hover .book-actions {
  opacity: 1;
}

.book-cover {
  width: 100%;
  aspect-ratio: 3/4;
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 12px;
  position: relative;
  background: var(--color-bg-hover);
}

.book-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.default-cover {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #ffffff;
}

.progress-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 24px;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
}

.progress-bar {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  background: #10b981;
  transition: width 0.3s;
}

.progress-text {
  position: relative;
  font-size: 11px;
  font-weight: 600;
  color: #ffffff;
  z-index: 1;
}

.book-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.book-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
  line-height: 1.3;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.book-author {
  font-size: 13px;
  color: var(--color-text-secondary);
  margin: 0;
}

.book-meta {
  display: flex;
  gap: 12px;
  margin-top: 4px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.last-read {
  font-size: 11px;
  color: var(--color-text-tertiary);
  margin-top: 4px;
}

.book-actions {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s;
}

.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  color: var(--color-text-secondary);
}

.action-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.action-btn.delete:hover {
  background: #fef2f2;
  border-color: #ef4444;
  color: #ef4444;
}

/* 空状态 */
.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  color: var(--color-text-tertiary);
  padding: 80px 20px;
}

.empty-icon {
  opacity: 0.3;
  color: var(--color-text-tertiary);
}

.empty-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-secondary);
  margin: 0;
}

.empty-desc {
  font-size: 14px;
  color: var(--color-text-tertiary);
  margin: 0;
}

/* 弹窗样式 */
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
  z-index: 1000;
}

.modal-content {
  background: var(--color-bg-primary);
  border-radius: 12px;
  width: 90%;
  max-width: 600px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid var(--color-border);
}

.modal-header h2 {
  font-size: 18px;
  font-weight: 600;
  margin: 0;
  color: var(--color-text-primary);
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
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.modal-body {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
  margin-bottom: 8px;
}

.form-group input,
.form-group textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  font-size: 14px;
  font-family: inherit;
  transition: all 0.2s;
  box-sizing: border-box;
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
}

.form-group input:focus,
.form-group textarea:focus {
  outline: none;
  border-color: var(--color-text-primary);
}

.form-hint {
  font-size: 12px;
  color: var(--color-text-secondary);
  margin: 6px 0 0;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 24px;
  border-top: 1px solid var(--color-border);
}

.btn {
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-cancel {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
  border: 1px solid var(--color-border);
}

.btn-cancel:hover {
  background: var(--color-bg-secondary);
}

.btn-primary {
  background: var(--color-text-primary);
  color: var(--color-bg-primary);
}

.btn-primary:hover:not(:disabled) {
  opacity: 0.85;
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 响应式 */
@media (max-width: 768px) {
  .shelf-container {
    padding: 20px 16px;
  }

  .shelf-title {
    font-size: 24px;
  }

  .header-actions {
    flex-direction: column;
    gap: 8px;
  }

  .weread-btn,
  .shelf-add-btn {
    width: 100%;
    justify-content: center;
  }

  .books-grid {
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 16px;
  }
}
</style>

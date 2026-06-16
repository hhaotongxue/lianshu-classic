<template>
  <div class="book-list-page">
    <div class="page-header">
      <h1 class="page-title">{{ $t('cultivation.noteBook') }}</h1>
      <button class="create-btn" @click="openCreateBookModal">
        <Plus :size="16" />
        <span>{{ $t('cultivation.addNewBook') }}</span>
      </button>
    </div>

    <div v-if="loading" class="loading-container">
      <div class="loading-spinner"></div>
      <span>{{ $t('common.loading') }}...</span>
    </div>

    <template v-else>
      <!-- 常用知识库区域 -->
      <div v-if="frequentKnowledgeBases.length > 0" class="section">
        <h2 class="section-title">
          <Pin :size="18" class="section-icon" />
          <span>常用</span>
          <span class="section-count">{{ frequentKnowledgeBases.length }}</span>
        </h2>
        <div class="books-grid">
          <div
            v-for="book in frequentKnowledgeBases"
            :key="book.id"
            class="book-card"
            @click="navigateToKnowledgeBase(book.id)"
          >
            <div class="book-cover" :class="{ 'has-cover': book.cover }">
              <img v-if="book.cover" :src="book.cover" alt="封面" class="cover-img" />
              <Notebook v-else class="book-icon" :size="32" />
              <!-- 右上角操作区 -->
              <div class="card-actions" @click.stop>
                <button 
                  class="pin-btn frequent" 
                  @click="toggleFrequent(book)"
                  title="移出常用"
                >
                  <Pin :size="16" class="pin-icon-filled" />
                </button>
                <button 
                  class="menu-btn" 
                  @click="openContextMenu(book, $event)"
                  title="更多操作"
                >
                  <MoreHorizontal :size="16" />
                </button>
              </div>
            </div>
            <div class="book-info">
              <h3 class="book-name">
                {{ book.name }}
                <Globe v-if="book.groupType === 'PUBLIC'" class="public-icon" :size="16" />
              </h3>
            </div>
          </div>
        </div>
      </div>

      <!-- 非常用知识库区域 -->
      <div v-if="unfrequentKnowledgeBases.length > 0" class="section">
        <h2 class="section-title">
          <PinOff :size="18" class="section-icon" />
          <span>其他</span>
          <span class="section-count">{{ unfrequentKnowledgeBases.length }}</span>
        </h2>
        <div class="books-grid">
          <div
            v-for="book in unfrequentKnowledgeBases"
            :key="book.id"
            class="book-card"
            @click="navigateToKnowledgeBase(book.id)"
          >
            <div class="book-cover" :class="{ 'has-cover': book.cover }">
              <img v-if="book.cover" :src="book.cover" alt="封面" class="cover-img" />
              <Notebook v-else class="book-icon" :size="32" />
              <!-- 右上角操作区 -->
              <div class="card-actions" @click.stop>
                <button 
                  class="pin-btn" 
                  @click="toggleFrequent(book)"
                  title="添加到常用"
                >
                  <Pin :size="16" />
                </button>
                <button 
                  class="menu-btn" 
                  @click="openContextMenu(book, $event)"
                  title="更多操作"
                >
                  <MoreHorizontal :size="16" />
                </button>
              </div>
            </div>
            <div class="book-info">
              <h3 class="book-name">
                {{ book.name }}
                <Globe v-if="book.groupType === 'PUBLIC'" class="public-icon" :size="16" />
              </h3>
            </div>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-if="knowledgeBases.length === 0" class="empty-state">
        <div class="empty-content">
          <Notebook :size="48" class="empty-icon" />
          <h3>暂无知识库</h3>
          <p>开始创建你的第一本知识库吧</p>
          <button class="create-btn large" @click="openCreateBookModal">
            <Plus :size="20" />
            <span>创建知识库</span>
          </button>
        </div>
      </div>
    </template>

    <!-- 右键菜单 -->
    <Teleport to="body">
      <div 
        v-if="contextMenuBook" 
        class="context-menu" 
        :style="contextMenuPosition"
        @click.stop
      >
        <div class="context-menu-item" @click="handleContextAction('toggleFrequent')">
          <component :is="contextMenuBook.frequent === 1 ? Scissors : Pin" class="context-icon" />
          <span>{{ contextMenuBook.frequent === 1 ? '移出常用' : '添加到常用' }}</span>
        </div>
        <div class="context-menu-item" @click="handleContextAction('permissions')">
          <Lock class="context-icon" />
          <span>权限</span>
        </div>
        <div class="context-menu-item" @click="handleContextAction('settings')">
          <Settings class="context-icon" />
          <span>更多设置</span>
        </div>
        <div class="context-menu-divider"></div>
        <div class="context-menu-item danger" @click="handleContextAction('delete')">
          <Trash class="context-icon" />
          <span>删除</span>
        </div>
      </div>
      <!-- 点击遮罩关闭菜单 -->
      <div v-if="contextMenuBook" class="context-menu-overlay" @click="closeContextMenu"></div>
    </Teleport>

    <!-- 创建新书弹窗 -->
    <CreateKnowledgeBaseModal
      :visible="showCreateBookModal"
      @close="showCreateBookModal = false"
      @create="handleCreateBook"
    />

    <!-- 知识库设置弹窗 -->
    <BookSettingsModal
      :visible="showKnowledgeBaseSettingsModal"
      :knowledge-base="settingsModalBook"
      :initialTab="settingsModalTab"
      @close="showKnowledgeBaseSettingsModal = false"
      @saved="handleKnowledgeBaseSettingsSaved"
    />

    <!-- 删除确认弹窗 -->
    <div v-if="showDeleteKnowledgeBaseModal" class="modal-overlay" @click="showDeleteKnowledgeBaseModal = false">
      <div class="modal-content delete-modal" @click.stop>
        <div class="modal-header">
          <h3 class="modal-title">{{ $t('cultivation.deleteBook') }}</h3>
          <button class="close-btn" @click="showDeleteKnowledgeBaseModal = false">
            <X class="close-icon" />
          </button>
        </div>
        <div class="modal-body">
          <p class="confirm-text">{{ $t('cultivation.confirmDeleteBook', { name: knowledgeBaseToDelete?.name }) }}</p>
          <p class="warning-text">{{ $t('cultivation.deleteBookWarning') }}</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-cancel" @click="showDeleteKnowledgeBaseModal = false">{{ $t('common.cancel') }}</button>
          <button class="btn btn-delete" @click="deleteKnowledgeBase">{{ $t('common.delete') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import {
  getKnowledgeBaseListAPI,
  saveKnowledgeBaseAPI,
  deleteKnowledgeBaseByIdAPI,
  updateKnowledgeBaseFrequentAPI
} from '@/api/trajectory/knowledge-base/knowledgeBaseApi';
import { generateUUIDv7 } from '@/core/utils/uuid';
import {
  Notebook, Plus, Pin, PinOff, MoreHorizontal,
  Scissors, Lock, Settings, Trash, X, Globe
} from 'lucide-vue-next';
import type { KnowledgeBase } from '@/api/trajectory/knowledge-base/knowledgeBaseData';
import CreateKnowledgeBaseModal from '@/views/cultivation/knowledge-base/components/CreateKnowledgeBaseModal.vue';
import BookSettingsModal from '@/core/components/book/BookSettingsModal.vue';

const router = useRouter();
const knowledgeBases = ref<KnowledgeBase[]>([]);
const loading = ref(true);

// 计算属性：分类知识库
const frequentKnowledgeBases = computed(() => knowledgeBases.value.filter(b => b.frequent === 1));
const unfrequentKnowledgeBases = computed(() => knowledgeBases.value.filter(b => b.frequent !== 1));

// 右键菜单状态
const contextMenuBook = ref<KnowledgeBase | null>(null);
const contextMenuPosition = ref({ top: '0px', left: '0px' });

// 弹窗状态
const showCreateBookModal = ref(false);
const showKnowledgeBaseSettingsModal = ref(false);
const settingsModalBook = ref<KnowledgeBase | null>(null);
const settingsModalTab = ref('settings');
const showDeleteKnowledgeBaseModal = ref(false);
const knowledgeBaseToDelete = ref<KnowledgeBase | null>(null);

const loadKnowledgeBases = async () => {
  try {
    loading.value = true;
    const res = await getKnowledgeBaseListAPI({});
    if (res.code === 200 && res.data) {
      knowledgeBases.value = res.data;
    }
  } catch (error) {
    console.error('Failed to load knowledge-base:', error);
  } finally {
    loading.value = false;
  }
};

const navigateToKnowledgeBase = (knowledgeBaseId: string | undefined) => {
  if (knowledgeBaseId) {
    router.push(`/cultivation/knowledge-base/${knowledgeBaseId}`);
  }
};

// 切换常用状态
const toggleFrequent = async (book: KnowledgeBase) => {
  if (!book.id) return;

  const newFrequent = book.frequent === 1 ? 0 : 1;

  // 乐观更新
  book.frequent = newFrequent;

  try {
    await updateKnowledgeBaseFrequentAPI(book.id, newFrequent);
    console.log('[BookListPage] ✅ 常用状态更新成功:', book.name, '->', newFrequent);
  } catch (error) {
    console.error('[BookListPage] ❌ 常用状态更新失败:', error);
    // 回滚
    book.frequent = newFrequent === 1 ? 0 : 1;
  }
};

// 右键菜单操作
const openContextMenu = (book: KnowledgeBase, event: MouseEvent) => {
  const target = event.target as HTMLElement;
  const rect = target.getBoundingClientRect();
  contextMenuBook.value = book;
  contextMenuPosition.value = {
    top: `${rect.bottom + 5}px`,
    left: `${Math.min(rect.left, window.innerWidth - 180)}px`
  };
};

const closeContextMenu = () => {
  contextMenuBook.value = null;
};

const handleContextAction = async (action: string) => {
  const book = contextMenuBook.value;
  closeContextMenu();

  if (!book) return;

  switch (action) {
    case 'toggleFrequent':
      toggleFrequent(book);
      break;
    case 'permissions':
      settingsModalBook.value = book;
      settingsModalTab.value = 'permissions';
      showKnowledgeBaseSettingsModal.value = true;
      break;
    case 'settings':
      settingsModalBook.value = book;
      settingsModalTab.value = 'settings';
      showKnowledgeBaseSettingsModal.value = true;
      break;
    case 'delete':
      knowledgeBaseToDelete.value = book;
      showDeleteKnowledgeBaseModal.value = true;
      break;
  }
};

// 创建知识库
const openCreateBookModal = () => {
  showCreateBookModal.value = true;
};

const handleCreateBook = async (bookData: any) => {
  try {
    const id = generateUUIDv7();
    const submitData = {
      id,
      name: bookData.name.trim(),
      description: bookData.description?.trim() || '',
      cultivateType: bookData.cultivateType,
      frequent: 1  // 新书默认为常用
    };

    // 乐观更新
    const newBook: KnowledgeBase = {
      ...submitData,
      createTime: new Date(),
      updateTime: new Date()
    };
    knowledgeBases.value = [newBook, ...knowledgeBases.value];
    showCreateBookModal.value = false;

    // 保存到后端
    const response = await saveKnowledgeBaseAPI(submitData);
    if (response.code === 200) {
      console.log('[BookListPage] ✅ 知识库保存成功:', id);
      // 跳转到新知识库
      router.push(`/cultivation/knowledge-base/${id}`);
    } else {
      console.warn('[BookListPage] ⚠️ 知识库保存失败:', response.msg);
      knowledgeBases.value = knowledgeBases.value.filter(b => b.id !== id);
    }
  } catch (error) {
    console.error('[BookListPage] 创建知识库出错:', error);
  }
};

// 删除知识库
const deleteKnowledgeBase = async () => {
  if (!knowledgeBaseToDelete.value?.id) return;

  try {
    const response = await deleteKnowledgeBaseByIdAPI(knowledgeBaseToDelete.value.id);
    if (response.code === 200) {
      knowledgeBases.value = knowledgeBases.value.filter(b => b.id !== knowledgeBaseToDelete.value?.id);
      showDeleteKnowledgeBaseModal.value = false;
    }
  } catch (error) {
    console.error('删除知识库出错:', error);
  }
};

// 设置保存回调
const handleKnowledgeBaseSettingsSaved = () => {
  showKnowledgeBaseSettingsModal.value = false;
  loadKnowledgeBases();
};

// 点击外部关闭菜单
const handleClickOutside = (event: MouseEvent) => {
  if (contextMenuBook.value && !(event.target as HTMLElement).closest('.context-menu')) {
    closeContextMenu();
  }
};

onMounted(() => {
  loadKnowledgeBases();
  document.addEventListener('click', handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
});
</script>

<style scoped>
.book-list-page {
  padding: 24px;
  height: 100%;
  overflow-y: auto;
  background-color: var(--color-bg-primary);
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.create-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background-color: var(--color-primary);
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.2s;
}

.create-btn:hover {
  background-color: var(--color-primary-hover);
}

/* 分区样式 */
.section {
  margin-bottom: 32px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-secondary);
  margin: 0 0 16px 0;
}

.section-icon {
  color: var(--color-primary);
}

.section-count {
  font-size: 12px;
  color: var(--color-text-tertiary);
  background: var(--color-bg-hover);
  padding: 2px 8px;
  border-radius: 10px;
}

.books-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 20px;
}

.book-card {
  background: var(--color-bg-secondary);
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  border: 1px solid var(--color-border);
}

.book-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.book-cover {
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg-hover);
  border-bottom: 1px solid var(--color-border);
  position: relative;
}

.book-icon {
  color: var(--color-text-tertiary);
}

.cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.book-cover.has-cover {
  background: transparent;
}

/* 卡片右上角操作区 */
.card-actions {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s;
}

.book-card:hover .card-actions {
  opacity: 1;
}

.pin-btn,
.menu-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: rgba(255, 255, 255, 0.9);
  border: none;
  border-radius: 6px;
  cursor: pointer;
  color: var(--color-text-secondary);
  transition: background 0.2s, color 0.2s;
}

.pin-btn:hover,
.menu-btn:hover {
  background: white;
  color: var(--color-primary);
}

.pin-btn.frequent {
  color: var(--color-primary);
}

.pin-btn.frequent:hover {
  color: var(--color-primary-hover);
}

.book-info {
  padding: 12px;
}

.book-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

/* 公开图标样式 */
.public-icon {
  color: #0ea5e9;
  flex-shrink: 0;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 400px;
}

.empty-content {
  text-align: center;
  color: var(--color-text-tertiary);
}

.empty-icon {
  margin-bottom: 16px;
  color: var(--color-text-tertiary);
}

.create-btn.large {
  margin-top: 16px;
  padding: 10px 24px;
  font-size: 16px;
}

/* 右键菜单样式 */
.context-menu {
  position: fixed;
  background: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 4px;
  min-width: 160px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  z-index: 1001;
}

.context-menu-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
}

.context-menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  font-size: 14px;
  color: var(--color-text-primary);
  cursor: pointer;
  border-radius: 6px;
  transition: background 0.15s;
}

.context-menu-item:hover {
  background: var(--color-bg-hover);
}

.context-menu-item.danger {
  color: #ef4444;
}

.context-icon {
  width: 16px;
  height: 16px;
}

.context-menu-divider {
  height: 1px;
  background: var(--color-border);
  margin: 4px 0;
}

/* 删除弹窗样式 */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1010;
}

.modal-content {
  background: var(--color-bg-primary);
  border-radius: 12px;
  width: 90%;
  max-width: 400px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid var(--color-border);
}

.modal-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.close-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--color-text-tertiary);
  padding: 4px;
}

.modal-body {
  padding: 20px;
}

.confirm-text {
  margin: 0 0 8px 0;
  color: var(--color-text-primary);
}

.warning-text {
  margin: 0;
  font-size: 13px;
  color: var(--color-text-tertiary);
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid var(--color-border);
}

.btn {
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-cancel {
  background: var(--color-bg-hover);
  border: 1px solid var(--color-border);
  color: var(--color-text-primary);
}

.btn-delete {
  background: #ef4444;
  border: none;
  color: white;
}

.btn-delete:hover {
  background: #dc2626;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 200px;
  gap: 16px;
  color: var(--color-text-tertiary);
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>

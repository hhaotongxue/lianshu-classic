<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div v-if="visible" class="global-search-modal" @click.self="handleClose">
        <div class="search-container" :class="{ 'dark-theme': isDarkTheme }">
          <!-- 搜索输入框 -->
          <div class="search-header">
            <div class="search-input-wrapper">
              <Search :size="20" class="search-icon" />
              <input
                ref="searchInputRef"
                v-model="searchKeyword"
                type="text"
                class="search-input"
                placeholder="搜索闪念、文档、知识库..."
                @keydown.esc="handleClose"
                @keydown.up.prevent="moveSelection(-1)"
                @keydown.down.prevent="moveSelection(1)"
                @keydown.enter="handleEnter"
              />
            </div>
            <button v-if="searchKeyword" class="clear-btn" @click="clearSearch" style="margin-left: auto; margin-right: 4px;">
              <X :size="16" />
            </button>
          </div>

          <!-- Tab 筛选 -->
          <div class="search-tabs">
            <button
              v-for="tab in tabs"
              :key="tab.value"
              class="tab-btn"
              :class="{ active: activeTab === tab.value }"
              @click="setTab(tab.value)"
            >
              {{ tab.label }}
            </button>
          </div>

          <div class="divider"></div>

          <!-- 搜索结果 -->
          <div class="search-results" ref="resultsRef" @scroll="handleResultsScroll">
            <!-- 初始状态 -->
            <div v-if="!searchKeyword" class="empty-state">
              <Search :size="48" class="empty-icon" />
              <p class="empty-title">全局搜索</p>
              <p class="empty-desc">搜索闪念、文档内容...</p>
            </div>

            <!-- 搜索中 -->
            <div v-else-if="isSearching" class="loading-state">
              <div class="loading-spinner"></div>
              <p>搜索中...</p>
            </div>

            <!-- 无结果 -->
            <div v-else-if="results.length === 0" class="empty-state">
              <Search :size="48" class="empty-icon" />
              <p class="empty-title">没有找到相关内容</p>
              <p class="empty-desc">试试其他关键词</p>
            </div>

            <!-- 结果列表 -->
            <div v-else class="results-list">
              <div
                v-for="(item, index) in results"
                :key="item.id"
                class="result-item"
                :class="{ active: selectedIndex === index }"
                @click="handleSelect(item)"
                @mouseenter="selectedIndex = index"
              >
                <div class="result-icon">
                  <Zap v-if="item.type === 'flash'" :size="18" />
                  <FileText v-else :size="18" />
                </div>
                <div class="result-content">
                  <div
                    v-if="item.titleHighlighted || item.title || item.type !== 'flash'"
                    class="result-title"
                    v-html="item.titleHighlighted || item.title || '无标题'"
                  ></div>
                  <div v-if="item.snippet" class="result-desc" v-html="stripMarkdown(item.snippet)"></div>
                </div>
                <div class="result-meta">
                  <span class="result-type">{{ item.type === 'flash' ? '闪念' : '文档' }}</span>
                </div>
              </div>

              <!-- 加载更多 / 没有更多 — 紧跟在列表最后一项下方 -->
              <div v-if="loadingMore" class="load-more-tip">加载更多...</div>
              <div v-else-if="!hasMore" class="load-more-tip no-more">没有更多了</div>
            </div>
          </div>

          <div class="divider"></div>

          <!-- 底部提示（固定） -->
          <div class="search-footer">
            <div class="footer-tips">
              <span class="tip-item">
                <kbd>↑</kbd><kbd>↓</kbd> 切换
              </span>
              <span class="tip-item">
                <kbd>Enter</kbd> 打开
              </span>
              <span class="tip-item">
                <kbd>Esc</kbd> 关闭
              </span>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, inject, type Ref } from 'vue';
import { Search, X, Zap, FileText } from 'lucide-vue-next';
import { useRouter } from 'vue-router';
import { globalSearch, type SearchResultItem } from '@/core/data/db/search-repository';

const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));
const router = useRouter();

const props = defineProps<{
  visible: boolean;
  initialKeyword?: string;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const searchInputRef = ref<HTMLInputElement>();
const resultsRef = ref<HTMLElement>();
const searchKeyword = ref('');
const results = ref<SearchResultItem[]>([]);
const selectedIndex = ref(0);
const isSearching = ref(false);
const activeTab = ref<'all' | 'flash' | 'document'>('all');
const hasMore = ref(false);
const loadingMore = ref(false);
const pageSize = 20;
const currentOffset = ref(0);

const tabs = [
  { label: '全部', value: 'all' as const },
  { label: '文档', value: 'document' as const },
  { label: '闪念', value: 'flash' as const },
];

const setTab = (tab: 'all' | 'flash' | 'document') => {
  activeTab.value = tab;
};

// 去除 markdown 语法符号，保留 HTML 标签（如 <mark>）
function stripMarkdown(text: string): string {
  return text
    .replace(/^#+\s+/gm, '') // 标题 ##
    .replace(/[*_`]/g, '') // 粗体/斜体/代码符号
    .replace(/^[-+]\s+/gm, '') // 列表
    .replace(/^>\s+/gm, '') // 引用
    .trim();
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

const doSearch = async (reset: boolean) => {
  const kw = searchKeyword.value.trim();
  if (!kw) {
    results.value = [];
    hasMore.value = false;
    return;
  }

  if (reset) {
    currentOffset.value = 0;
    results.value = [];
    selectedIndex.value = 0;
    isSearching.value = true;
  } else {
    loadingMore.value = true;
  }

  try {
    const filterType = activeTab.value === 'all' ? undefined : activeTab.value;
    const newItems = await globalSearch(kw, pageSize, currentOffset.value, filterType);

    if (reset) {
      results.value = newItems;
    } else {
      results.value = [...results.value, ...newItems];
    }

    hasMore.value = newItems.length >= pageSize;
    currentOffset.value += filterType ? pageSize : Math.ceil(pageSize / 2);
  } catch (e) {
    console.error('[GlobalSearch] 搜索失败:', e);
  } finally {
    isSearching.value = false;
    loadingMore.value = false;
  }
};

// 监听搜索词变化，防抖 300ms
watch(searchKeyword, (val) => {
  if (debounceTimer) clearTimeout(debounceTimer);
  if (!val.trim()) {
    results.value = [];
    hasMore.value = false;
    return;
  }
  debounceTimer = setTimeout(() => doSearch(true), 300);
});

// 切换 tab 重新搜索
watch(activeTab, () => {
  if (searchKeyword.value.trim()) doSearch(true);
});

// 滚动到底部加载更多
const handleResultsScroll = () => {
  if (!resultsRef.value || loadingMore.value || !hasMore.value) return;
  const { scrollTop, scrollHeight, clientHeight } = resultsRef.value;
  if (scrollTop + clientHeight >= scrollHeight - 60) {
    doSearch(false);
  }
};

// 结果渲染后，把每个 snippet 的 scrollLeft 滚到 <mark> 中心，确保关键词可见
const centerSnippetHighlights = () => {
  nextTick(() => {
    requestAnimationFrame(() => {
      const descEls = resultsRef.value?.querySelectorAll('.result-desc');
      descEls?.forEach(el => {
        const htmlEl = el as HTMLElement;
        const mark = htmlEl.querySelector('mark') as HTMLElement | null;
        if (!mark) return;
        const containerRect = htmlEl.getBoundingClientRect();
        const markRect = mark.getBoundingClientRect();
        // mark 在完整内容中的实际位置（含当前 scrollLeft 偏移）
        const markLeftInContent = htmlEl.scrollLeft + (markRect.left - containerRect.left);
        const targetScroll = markLeftInContent - htmlEl.clientWidth / 2 + markRect.width / 2;
        htmlEl.scrollLeft = Math.max(0, targetScroll);
      });
    });
  });
};

watch(results, centerSnippetHighlights);

// 键盘上下移动
const moveSelection = (delta: number) => {
  if (results.value.length === 0) return;
  selectedIndex.value = (selectedIndex.value + delta + results.value.length) % results.value.length;
  nextTick(() => {
    const items = resultsRef.value?.querySelectorAll('.result-item');
    items?.[selectedIndex.value]?.scrollIntoView({ block: 'nearest' });
  });
};

// 回车确认
const handleEnter = () => {
  const item = results.value[selectedIndex.value];
  if (item) handleSelect(item);
};

// 选中跳转
const handleSelect = (item: SearchResultItem) => {
  handleClose();
  if (item.type === 'flash') {
    router.push(`/cultivation/flash?flashId=${item.id}`);
  } else if (item.type === 'document' && item.knowledgeBaseId) {
    router.push(`/cultivation/knowledge-base/${item.knowledgeBaseId}?documentId=${item.id}`);
  }
};

const clearSearch = () => {
  searchKeyword.value = '';
  results.value = [];
  searchInputRef.value?.focus();
};

const handleClose = () => {
  emit('close');
};

// 监听 visible，聚焦 & 初始关键词
watch(() => props.visible, (newVal) => {
  if (newVal) {
    if (props.initialKeyword) {
      searchKeyword.value = props.initialKeyword;
    }
    nextTick(() => {
      searchInputRef.value?.focus();
      if (props.initialKeyword && searchInputRef.value) {
        const length = searchInputRef.value.value.length;
        searchInputRef.value.setSelectionRange(length, length);
      }
    });
  } else {
    if (debounceTimer) clearTimeout(debounceTimer);
    searchKeyword.value = '';
    results.value = [];
    selectedIndex.value = 0;
    hasMore.value = false;
    currentOffset.value = 0;
    activeTab.value = 'all';
  }
});
</script>

<style scoped>
.global-search-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  z-index: 10000;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 10vh;
}

.search-container {
  width: 90%;
  max-width: 640px;
  background: var(--color-bg-card);
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  display: flex;
  flex-direction: column;
  max-height: 70vh;
  overflow: hidden;
}

/* Tab 筛选 */
.search-tabs {
  display: flex;
  gap: 4px;
  padding: 4px 16px 8px 16px;
  flex-shrink: 0;
}

.tab-btn {
  padding: 4px 12px;
  border: none;
  border-radius: 6px;
  background: transparent;
  font-size: 13px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.15s;
}

.tab-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.tab-btn.active {
  background: var(--color-bg-active);
  color: var(--color-text-primary);
  font-weight: 500;
}

/* 加载更多 */
.load-more-tip {
  text-align: center;
  padding: 12px;
  font-size: 12px;
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}

.load-more-tip.no-more {
  color: var(--color-border);
}

/* 搜索头部 */
.search-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  flex-shrink: 0;
}

.divider {
  height: 1px;
  background: var(--color-border);
  margin: 0 16px;
  flex-shrink: 0;
}

.search-input-wrapper {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--color-bg-secondary);
  border-radius: 10px;
  padding: 8px 14px;
  height: 40px;
  width: 260px;
}

.search-icon {
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}

.search-input {
  flex: 1;
  border: none;
  background: transparent;
  outline: none;
  font-size: 16px;
  color: var(--color-text-primary);
}

.search-input::placeholder {
  color: var(--color-text-tertiary);
}

.clear-btn {
  background: transparent;
  border: none;
  color: var(--color-text-tertiary);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.clear-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-secondary);
}

/* 搜索结果 */
.search-results {
  flex: 1;
  overflow-y: auto;
  min-height: 200px;
}

/* 加载状态 */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: var(--color-text-tertiary);
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-bottom: 16px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: var(--color-text-tertiary);
}

.empty-icon {
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-title {
  font-size: 16px;
  font-weight: 500;
  color: var(--color-text-secondary);
  margin-bottom: 8px;
}

.empty-desc {
  font-size: 14px;
  color: var(--color-text-tertiary);
}

/* 结果列表 */
.results-list {
  padding: 8px;
}

.result-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  margin-bottom: 4px;
}

.result-item:hover,
.result-item.active {
  background: var(--color-bg-hover);
}

.result-icon {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background: var(--color-bg-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-primary);
  flex-shrink: 0;
}

.result-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.result-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.result-title :deep(mark) {
  background: transparent;
  color: var(--color-primary);
  font-weight: 600;
}

.result-desc {
  font-size: 13px;
  color: var(--color-text-secondary);
  overflow: hidden;
  white-space: nowrap;
}

.result-desc :deep(mark) {
  background: transparent;
  color: var(--color-primary);
  font-weight: 600;
}

.result-meta {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.result-type {
  padding: 2px 8px;
  background: var(--color-bg-secondary);
  border-radius: 4px;
  font-size: 12px;
  color: var(--color-text-tertiary);
}

/* 底部提示 */
.search-footer {
  padding: 12px 20px;
  background: var(--color-bg-secondary);
  flex-shrink: 0;
}

.footer-tips {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.tip-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

kbd {
  padding: 2px 6px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 4px;
  font-size: 11px;
  font-family: monospace;
  color: var(--color-text-secondary);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

/* 动画 */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.2s ease;
}

.modal-fade-enter-active .search-container,
.modal-fade-leave-active .search-container {
  transition: all 0.2s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-fade-enter-from .search-container,
.modal-fade-leave-to .search-container {
  transform: scale(0.95) translateY(-20px);
  opacity: 0;
}

/* 响应式 */
@media (max-width: 768px) {
  .global-search-modal {
    padding-top: 5vh;
  }

  .search-container {
    width: 95%;
    max-height: 80vh;
  }
}
</style>

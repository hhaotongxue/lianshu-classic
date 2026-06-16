import { ref, watch } from 'vue';
import type { Tag } from '@/core/components/common/TagInput.vue';

const STORAGE_KEY = 'flash_drafts';

interface DraftData {
  contentMd: string; // Markdown 格式内容
  tags: Tag[];
  priority?: number;
  timestamp: number;
}

interface DraftStorage {
  new?: DraftData;
  edit: Record<string, DraftData>;
}

/**
 * 从 localStorage 读取所有草稿
 */
function loadDrafts(): DraftStorage {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Failed to load drafts:', error);
  }
  return { edit: {} };
}

/**
 * 保存所有草稿到 localStorage
 */
function saveDrafts(drafts: DraftStorage) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
  } catch (error) {
    console.error('Failed to save drafts:', error);
  }
}

/**
 * 保存新增草稿
 */
export function saveNewDraft(contentMd: string, tags: Tag[], priority: number) {
  console.log('💾 [草稿] 保存新增草稿:', {
    contentMd: contentMd.substring(0, 50) + (contentMd.length > 50 ? '...' : ''),
    contentLength: contentMd.length,
    tags: tags.map(t => t.name),
    priority
  });
  const drafts = loadDrafts();
  drafts.new = {
    contentMd,
    tags,
    priority,
    timestamp: Date.now()
  };
  saveDrafts(drafts);
}

/**
 * 读取新增草稿
 */
export function loadNewDraft(): DraftData | null {
  const drafts = loadDrafts();
  const draft = drafts.new || null;
  console.log('📖 [草稿] 加载新增草稿:', draft ? {
    contentMd: draft.contentMd.substring(0, 50) + (draft.contentMd.length > 50 ? '...' : ''),
    contentLength: draft.contentMd.length,
    tags: draft.tags.map(t => t.name),
    priority: draft.priority
  } : '无草稿');
  return draft;
}

/**
 * 清除新增草稿
 */
export function clearNewDraft() {
  console.log('🗑️ [草稿] 清除新增草稿');
  const drafts = loadDrafts();
  delete drafts.new;
  saveDrafts(drafts);
}

/**
 * 保存编辑草稿
 */
export function saveEditDraft(flashId: string, contentMd: string, tags: Tag[]) {
  const drafts = loadDrafts();
  drafts.edit[flashId] = {
    contentMd,
    tags,
    timestamp: Date.now()
  };
  saveDrafts(drafts);
}

/**
 * 读取编辑草稿
 */
export function loadEditDraft(flashId: string): DraftData | null {
  const drafts = loadDrafts();
  return drafts.edit[flashId] || null;
}

/**
 * 清除编辑草稿
 */
export function clearEditDraft(flashId: string) {
  const drafts = loadDrafts();
  delete drafts.edit[flashId];
  saveDrafts(drafts);
}

/**
 * 清除所有草稿
 */
export function clearAllDrafts() {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * 防抖函数
 */
function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  return function (this: any, ...args: Parameters<T>) {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

/**
 * 用于新增输入框的草稿管理 hook
 */
export function useNewFlashDraft() {
  const contentMd = ref('');
  const tags = ref<Tag[]>([]);
  const priority = ref(2);
  const isRestored = ref(false);

  // 恢复草稿
  const restoreDraft = () => {
    const draft = loadNewDraft();
    if (draft) {
      contentMd.value = draft.contentMd;
      tags.value = draft.tags;
      priority.value = draft.priority || 2;
      isRestored.value = true;
    }
  };

  // 防抖保存
  const debouncedSave = debounce(() => {
    // 只有内容不为空时才保存
    if (contentMd.value) {
      saveNewDraft(contentMd.value, tags.value, priority.value);
    }
  }, 500);

  // 监听变化，自动保存
  watch([contentMd, tags, priority], () => {
    debouncedSave();
  }, { deep: true });

  // 清除草稿
  const clear = () => {
    clearNewDraft();
    contentMd.value = '';
    tags.value = [];
    priority.value = 2;
  };

  return {
    contentMd,
    tags,
    priority,
    isRestored,
    restoreDraft,
    clear
  };
}

/**
 * 用于编辑卡片的草稿管理 hook
 */
export function useEditFlashDraft(flashId: string) {
  const contentMd = ref('');
  const tags = ref<Tag[]>([]);
  const isRestored = ref(false);

  // 恢复草稿
  const restoreDraft = () => {
    const draft = loadEditDraft(flashId);
    if (draft) {
      contentMd.value = draft.contentMd;
      tags.value = draft.tags;
      isRestored.value = true;
      return true;
    }
    return false;
  };

  // 防抖保存
  const debouncedSave = debounce(() => {
    // 只有内容不为空时才保存
    if (contentMd.value) {
      saveEditDraft(flashId, contentMd.value, tags.value);
    }
  }, 500);

  // 监听变化，自动保存
  watch([contentMd, tags], () => {
    debouncedSave();
  }, { deep: true });

  // 清除草稿
  const clear = () => {
    clearEditDraft(flashId);
  };

  return {
    contentMd,
    tags,
    isRestored,
    restoreDraft,
    clear
  };
}

<template>
  <div
    class="flash-item-container"
    :class="{
      'done': flash.done,
      'pinned': flash.pinned,
      'editing': isEditing
    }"
    :data-flash-id="flash.id"
    @dblclick="handleDoubleClick"
  >
    <!-- 编辑模式 -->
    <div v-if="isEditing" class="flash-edit-wrapper styled-wrapper">
      <!-- 编辑器区域 -->
      <div class="editor-container">
        <FlashEditor
          ref="editorRef"
          v-model="editingContent"
          format="markdown"
          :editable="true"
          :theme="'light'"
          :image="imageConfig"
          class="borderless-editor"
        />
      </div>
      
      <!-- 底部操作栏 -->
      <div class="edit-actions">
        <div class="action-left">
          <TagInput
            v-model="editingTags"
            :module-types="['FLASH', 'GLOBAL']"
          />
        </div>
        <div class="action-right">
          <button class="cancel-icon-btn" @click.stop="cancelEditing" title="取消">
            <X :size="16" />
          </button>
          <button class="save-arrow-btn" @click.stop="saveContent" title="保存">
            <ArrowUp :size="20" />
          </button>
        </div>
      </div>
    </div>

    <!-- 只读模式 -->
    <template v-else>
      <div class="flash-card-wrapper styled-wrapper">
        <!-- 头部：时间和更多操作 -->
        <div class="card-header">
          <div class="card-meta">
            <span class="meta-time">{{ formatTime(flash.done ? flash.doneDate : flash.createTime) }}</span>
          </div>

          <div class="header-actions">
            <!-- 任务日期选择 -->
            <div class="task-date-picker">
              <CommonDatePicker
                :model-value="flash.taskDate || null"
                @update:model-value="handleUpdateTaskDate"
              >
                <template #trigger="{ toggle, isOpen }">
                  <button
                    class="calendar-btn"
                    :class="{ 'has-date': flash.taskDate, 'active': isOpen }"
                    title="设置任务日期"
                    @click.stop="toggle"
                  >
                    <Calendar :size="15" />
                  </button>
                </template>
              </CommonDatePicker>
            </div>

            <!-- 置顶按钮 -->
            <button
              class="pin-btn"
              :class="{ 'pinned': flash.pinned }"
              @click.stop="handleTogglePin"
              :title="flash.pinned ? '取消置顶' : '置顶'"
            >
              <Pin :size="15" />
            </button>

            <!-- 状态菜单 -->
            <div class="status-selector" @click.stop>
              <button 
                class="current-status-btn"
                :class="'status-' + (flash.status || 'todo')"
                @click.stop="toggleStatusMenu"
              >
                <span>{{ statusLabels[flash.status || 'todo' as keyof typeof statusLabels] || '未知' }}</span>
              </button>

              <div v-if="isStatusMenuOpen" class="status-dropdown">
                <div 
                  v-for="(label, value) in statusLabels" 
                  :key="value"
                  class="status-dropdown-item"
                  :class="{ active: (flash.status || 'todo') === value }"
                  @click.stop="handleStatusChange(value as string)"
                >
                  <span class="status-dot-small" :class="'bg-status-' + value"></span>
                  <span>{{ label }}</span>
                </div>
              </div>
              <div v-if="isStatusMenuOpen" class="status-backdrop" @click.stop="isStatusMenuOpen = false"></div>
            </div>

            <!-- 归档按钮 -->
            <button
              class="archive-btn"
              @click.stop="isArchiveModalOpen = true"
              title="归档到知识库"
            >
              <Archive :size="16" />
            </button>

            <!-- 更多菜单 -->
            <div class="menu-container">
              <button class="more-btn" @click.stop="toggleMenu">
                <MoreHorizontal :size="16" />
              </button>

              <!-- 下拉菜单 -->
              <div v-if="isMenuOpen" class="dropdown-menu" @click.stop>
                <div class="menu-item delete" @click="handleDelete">
                  <Trash2 :size="14" />
                  <span>删除</span>
                </div>
              </div>

              <!-- 遮罩，用于点击外部关闭 -->
              <div v-if="isMenuOpen" class="menu-backdrop" @click.stop="closeMenu"></div>
            </div>
          </div>
        </div>

        <!-- 内容区 -->
        <div class="card-content">
          <FlashEditor
            v-model="localContentMd"
            format="markdown"
            :editable="false"
            :theme="'light'"
            :image="imageConfig"
            class="content-editor-readonly"
          />
          <!-- 标签显示 -->
          <div v-if="displayTags && displayTags.length > 0" class="card-tags">
            <TagChip
              v-for="tag in displayTags"
              :key="tag.id"
              :tag="tag"
            />
          </div>
        </div>
      </div>
    </template>
  </div>

  <!-- 归档弹窗 -->
  <ArchiveFlashModal
    :visible="isArchiveModalOpen"
    :flash="flash"
    @close="isArchiveModalOpen = false"
    @archived="handleArchived"
  />
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import {
  MoreHorizontal,
  Trash2,
  ArrowUp,
  Check,
  X,
  Archive,
  Pin,
  Calendar
} from 'lucide-vue-next';
import ArchiveFlashModal from './ArchiveFlashModal.vue';
import { FlashEditor } from 'lianshu-editor';
// 注意：样式已经在父组件或全局引入，这里也可以只引入 scoped 样式
// 为了确保样式一致性，我们将相关 CSS 复制到这里 scoped
import 'lianshu-editor/style.css';
import TagInput from '@/core/components/common/TagInput.vue';
import CommonDatePicker from '@/core/components/common/CommonDatePicker.vue';
import TagChip from '@/core/components/common/TagChip.vue';
import { uploadDocumentFile } from '@/api/admin/oss/ossAPI.ts';
import { errorMessage } from '@/core/utils/messageUtils';
import type { Flash } from '@/api/trajectory/flash/flashData';
import type { Tag } from '@/core/composables/useGlobalTags';
import { saveEditDraft, loadEditDraft, clearEditDraft } from '@/core/composables/useFlashDraft';

// 定义 Props
interface FlashWithTags extends Flash {
  tags?: Tag[];
  // 为了兼容 TagsPage，tags 可能从外部传入或在 flash 对象中
}

const props = defineProps<{
  flash: FlashWithTags;
  isEditing: boolean; // 是否处于编辑状态 (由父组件控制或内部申请)
}>();

const emit = defineEmits<{
  (e: 'update:isEditing', value: boolean): void;
  (e: 'start-edit', flash: FlashWithTags): void; // 通知父组件开始编辑 (如果父组件需要管理互斥)
  (e: 'save', data: { flash: FlashWithTags; contentMd: string; tags: Tag[] }): void;
  (e: 'delete', flash: FlashWithTags): void;
  (e: 'change-status', status: string): void;
  (e: 'change-task-date', taskDate: string | null): void;
  (e: 'toggle-pin', flash: FlashWithTags): void;
  (e: 'cancel-edit'): void;
}>();

// === 状态 ===
const isMenuOpen = ref(false);
const isArchiveModalOpen = ref(false);
const isStatusMenuOpen = ref(false);
const editingContent = ref(''); // Markdown 格式
const editingTags = ref<Tag[]>([]);
const editorRef = ref<any>(null);

const statusLabels: Record<string, string> = {
  'todo': '待处理',
  'in_progress': '进行中',
  'done': '已完成'
};

// 防抖函数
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

// 防抖保存编辑草稿
const debouncedSaveEditDraft = debounce(() => {
  if (props.isEditing && props.flash.id && editingContent.value) {
    saveEditDraft(props.flash.id, editingContent.value, editingTags.value);
  }
}, 500);

// 内容同步
const localContentMd = computed(() => props.flash.contentMd || '');

// 标签显示
const displayTags = computed(() => props.flash.tags);

// === 方法 ===

// 格式化时间
const formatTime = (timeStr: string | undefined): string => {
  if (!timeStr) return '';
  const date = new Date(timeStr);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

// 菜单操作
const toggleMenu = () => {
  isMenuOpen.value = !isMenuOpen.value;
};

const closeMenu = () => {
  isMenuOpen.value = false;
};

const handleTogglePin = () => {
  emit('toggle-pin', props.flash);
  closeMenu();
};

const handleDelete = () => {
  emit('delete', props.flash);
  closeMenu();
};

const handleStatusChange = (status: string) => {
  emit('change-status', status);
  isStatusMenuOpen.value = false;
};

const handleUpdateTaskDate = (date: string | null) => {
  emit('change-task-date', date);
};



const toggleStatusMenu = () => {
  isStatusMenuOpen.value = !isStatusMenuOpen.value;
};

const handleArchived = () => {
  isArchiveModalOpen.value = false;
  // 触发与点完成相同的乐观更新逻辑
  emit('change-status', 'done');
};

// 编辑操作
const handleDoubleClick = () => {
  // 触发开始编辑事件
  emit('start-edit', props.flash);
};

// 监听编辑状态变化，初始化编辑数据
watch(() => props.isEditing, (newVal) => {
  if (newVal) {
    // 先尝试恢复草稿
    const draft = loadEditDraft(props.flash.id);
    if (draft && draft.contentMd) {
      // 使用草稿内容
      editingContent.value = draft.contentMd;
      editingTags.value = draft.tags ? [...draft.tags] : [];
    } else {
      // 使用原始内容
      editingContent.value = props.flash.contentMd || '';
      editingTags.value = props.flash.tags ? [...props.flash.tags] : [];
    }
  }
});

// 监听编辑内容变化，自动保存草稿
watch([editingContent, editingTags], () => {
  if (props.isEditing) {
    debouncedSaveEditDraft();
  }
}, { deep: true });

const cancelEditing = () => {
  // 清除草稿
  if (props.flash.id) {
    clearEditDraft(props.flash.id);
  }
  emit('cancel-edit');
};

const saveContent = () => {
  const contentMd = editingContent.value || '';

  emit('save', {
    flash: props.flash,
    contentMd: contentMd,
    tags: editingTags.value
  });

  // 保存成功后清除草稿
  if (props.flash.id) {
    clearEditDraft(props.flash.id);
  }
};

// 图片上传配置
const customImageUploader = (file: File) => {
  return uploadDocumentFile(file).then(response => {
    if (response.code === 200 || response.code === 0) {
      return {
        errorCode: 0,
        data: {
          src: response.data,
          alt: file.name
        }
      };
    } else {
      throw new Error(response.msg || '上传失败');
    }
  });
};

const imageConfig = computed(() => {
  return {
    uploader: customImageUploader,
    maxSize: 30,
    acceptTypes: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    onError: errorMessage
  };
});
</script>

<style scoped>
/* 复制 FlashHome.vue 中相关的样式 */

/* 卡片项容器 */
.flash-item-container {
  margin-bottom: 12px;
  cursor: default;
}

.flash-edit-wrapper {
  background: var(--color-bg-card);
  border: 1px solid #3B82F6;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.1);
  overflow: visible;
}

/* 标签显示样式 */
.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.read-tag-item {
  display: inline-flex;
  align-items: center;
  font-size: 14px;
  color: #3B82F6;
  background: rgba(59, 130, 246, 0.08);
  padding: 2px 6px;
  border-radius: 4px;
}

.flash-item-container.done {
  opacity: 0.6;
}

.flash-item-container.done .card-content {
  text-decoration: line-through;
  color: var(--color-text-tertiary);
}

/* 闪念卡片包装器 */
.flash-card-wrapper.styled-wrapper {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.02);
  transition: all 0.2s;
  display: flex;
  flex-direction: column;
  gap: 0;
}

.flash-card-wrapper.styled-wrapper:hover {
  border-color: var(--color-divider);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

/* 头部区域 */
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  background: var(--color-bg-card);
  border-radius: 12px 12px 0 0;
  height: 48px;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  color: var(--color-text-tertiary);
}

.meta-time {
  color: var(--color-text-secondary);
  font-weight: 500;
}

/* 内容区 */
.card-content {
  padding: 4px 16px 12px 16px;
  flex: 1;
  min-width: 0;
}

/* 头部操作区 */
.header-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

/* 状态选择器 */
.status-selector {
  position: relative;
}

.current-status-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--color-bg-active);
  border: 1px solid transparent;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.current-status-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.current-status-btn.status-todo { background-color: rgba(59, 130, 246, 0.15); color: #3B82F6; }
.current-status-btn.status-in_progress { background-color: rgba(245, 158, 11, 0.15); color: #F59E0B; }
.current-status-btn.status-done { background-color: rgba(16, 185, 129, 0.15); color: #10B981; }

html[data-theme='dark'] .current-status-btn.status-todo { color: #60A5FA; background-color: rgba(96, 165, 250, 0.15); }
html[data-theme='dark'] .current-status-btn.status-in_progress { color: #FBBF24; background-color: rgba(251, 191, 36, 0.15); }
html[data-theme='dark'] .current-status-btn.status-done { color: #34D399; background-color: rgba(52, 211, 153, 0.15); }

.status-dot-small {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  display: inline-block;
}

/* 状态颜色 */
.status-todo .status-dot-small, .bg-status-todo { background-color: #3B82F6; }
.status-in-progress .status-dot-small, .bg-status-in_progress { background-color: #F59E0B; }
.status-done .status-dot-small, .bg-status-done { background-color: #10B981; }

.status-dropdown {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 4px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  padding: 4px;
  min-width: 100px;
  z-index: 100;
}

.status-dropdown-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  font-size: 13px;
  color: var(--color-text-primary);
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.2s;
}

.status-dropdown-item:hover {
  background: var(--color-bg-active);
}

.status-dropdown-item.active {
  background: var(--color-bg-active);
  font-weight: 500;
}

.status-backdrop {
  position: fixed;
  inset: 0;
  z-index: 99;
}


/* 归档按钮 */
.archive-btn {
  background: transparent;
  border: none;
  padding: 4px;
  color: var(--color-text-tertiary);
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.archive-btn:hover {
  background: var(--color-bg-active);
  color: #3B82F6;
}

/* 任务日期选择 */
.task-date-picker {
  position: relative;
  display: flex;
  align-items: center;
}

.calendar-btn {
  background: transparent;
  border: none;
  padding: 4px;
  color: var(--color-text-tertiary);
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.calendar-btn:hover {
  background: var(--color-bg-active);
  color: var(--color-primary);
}

.calendar-btn.has-date {
  color: var(--color-primary);
}

.hidden-date-input {
  position: absolute;
  top: 0;
  left: 0;
  opacity: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
}

/* 置顶按钮 */
.pin-btn {
  background: transparent;
  border: none;
  padding: 4px;
  color: #9CA3AF;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pin-btn:hover {
  background: var(--color-bg-active);
  color: #EF4444;
}

.pin-btn.pinned {
  color: #EF4444;
}

/* 更多按钮 */
.more-btn {
  background: transparent;
  border: none;
  padding: 4px;
  color: var(--color-text-tertiary);
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.more-btn:hover {
  background: var(--color-bg-active);
  color: var(--color-text-primary);
}

/* 下拉菜单容器 */
.menu-container {
  position: relative;
}

/* 下拉菜单 */
.dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  padding: 4px;
  z-index: 1001;
  min-width: 120px;
  display: flex;
  flex-direction: column;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  cursor: pointer;
  font-size: 13px;
  color: var(--color-text-secondary);
  border-radius: 4px;
  transition: all 0.2s;
}

.menu-item:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.menu-item.delete {
  color: #EF4444;
}

.menu-item.delete:hover {
  background: #FEF2F2;
}

/* 背景遮罩 */
.menu-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
  cursor: default;
}

/* 编辑器只读模式样式 */
.content-editor-readonly {
  pointer-events: none;
  border: none !important;
  background: transparent !important;
  box-shadow: none !important;
  outline: none !important;
}

.content-editor-readonly :deep(*:not(input[type="checkbox"])) {
  border: none !important;
  box-shadow: none !important;
  outline: none !important;
}

.content-editor-readonly :deep(.flash-editor) {
  border: none !important;
  background: transparent !important;
  min-height: auto !important;
  padding: 8px 12px !important;
  box-shadow: none !important;
  outline: none !important;
}

.content-editor-readonly :deep(.flash-toolbar) {
  display: none !important;
}

.content-editor-readonly :deep(.flash-content) {
  padding: 0 !important;
  min-height: auto !important;
  border: none !important;
}

.content-editor-readonly :deep(.ProseMirror) {
  padding: 0 !important;
  border: none !important;
  outline: none !important;
  color: var(--color-text-primary) !important;
  caret-color: var(--color-text-primary) !important;
}

.content-editor-readonly :deep(.ProseMirror p) {
  color: var(--color-text-primary) !important;
}

.content-editor-readonly :deep(.ProseMirror *) {
  color: inherit !important;
}

.content-editor-readonly :deep(.ProseMirror p.is-editor-empty:first-child::before) {
  color: var(--color-text-tertiary) !important;
}

.content-editor-readonly :deep(.flash-footer) {
  display: none !important;
}

/* 编辑模式包装器 */
.flash-edit-wrapper.styled-wrapper {
  width: 100%;
  box-sizing: border-box;
  background: var(--color-bg-card);
  border: 1px solid #3B82F6;
  border-radius: 12px;
  transition: all 0.2s;
  display: flex;
  flex-direction: column;
  gap: 0;
}

/* 编辑器容器 */
.flash-edit-wrapper .editor-container {
  padding: 4px;
}

/* 无边框编辑器样式 */
.flash-edit-wrapper .borderless-editor {
  border: none !important;
  background: transparent !important;
  box-shadow: none !important;
  outline: none !important;
  padding: 0 !important;
}

.flash-edit-wrapper .borderless-editor :deep(*:not(input[type="checkbox"])) {
  border: none !important;
  box-shadow: none !important;
  outline: none !important;
}

.flash-edit-wrapper .borderless-editor :deep(.flash-editor) {
  min-height: 120px !important;
  padding: 8px 12px !important;
  border: none !important;
}

.flash-edit-wrapper .borderless-editor :deep(.ProseMirror) {
  color: var(--color-text-primary) !important;
  caret-color: var(--color-text-primary) !important;
}

.flash-edit-wrapper .borderless-editor :deep(.ProseMirror p) {
  color: var(--color-text-primary) !important;
}

.flash-edit-wrapper .borderless-editor :deep(.ProseMirror *) {
  color: inherit !important;
}

.flash-edit-wrapper .borderless-editor :deep(.ProseMirror p.is-editor-empty:first-child::before) {
  color: var(--color-text-tertiary) !important;
}

/* 底部操作栏 */
.flash-edit-wrapper .edit-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  background: var(--color-bg-card);
  border-radius: 0 0 12px 12px;
  height: 48px;
}

.action-left,
.action-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 取消按钮 */
.cancel-icon-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #F3F4F6;
  color: #6B7280;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  padding: 0;
}

.cancel-icon-btn:hover {
  background: #E5E7EB;
  color: #374151;
}

/* 保存按钮 */
.save-arrow-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #3B82F6;
  color: white;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 2px 4px rgba(59, 130, 246, 0.3);
  padding: 0;
}

.save-arrow-btn:hover {
  background: #2563EB;
  transform: translateY(-1px);
}
</style>

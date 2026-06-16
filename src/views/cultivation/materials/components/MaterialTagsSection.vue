<template>
  <div class="tags-section">
    <div class="sidebar-header">
      <template v-if="!isSearching">
        <h3 class="sidebar-title">标签</h3>
        <div class="header-actions">
          <button class="icon-button" @click="isSearching = true" title="搜索标签">
            <Search :size="16" />
          </button>
          <button class="icon-button" @click="showTagModal = true" title="新建标签">
            <Plus :size="16" />
          </button>
        </div>
      </template>
      <template v-else>
        <div class="search-box-inline">
          <Search :size="16" class="search-icon" />
          <input
            ref="searchInputRef"
            v-model="searchQuery"
            type="text"
            placeholder="搜索标签..."
            class="search-input"
            @blur="handleSearchBlur"
            @keyup.esc="closeSearch"
          />
          <button class="icon-button" @click="closeSearch" title="关闭搜索">
            <X :size="16" />
          </button>
        </div>
      </template>
    </div>

    <div class="tag-list">
      <div
        v-for="tag in filteredTags"
        :key="tag.id"
        class="tag-item"
        :class="{ active: selectedTagId === tag.id }"
        @click="selectTag(tag.id)"
      >
        <Tag :size="14" :style="{ color: getTagDisplayColor(tag.color) }" />
        <span class="tag-name">{{ tag.name }}</span>

        <div class="tag-item-actions" @click.stop>
          <button class="tag-action-btn" @click.stop="openTagMenu(tag, $event)">
            <MoreHorizontal :size="16" />
          </button>
        </div>

        <span class="tag-count">{{ tag.count || 0 }}</span>
      </div>

      <!-- 标签操作菜单 -->
      <div v-if="contextMenuTag" class="context-menu-overlay" @click="closeContextMenu">
        <div
          class="context-menu"
          :style="{ top: contextMenuPosition.top, left: contextMenuPosition.left }"
          @click.stop
        >
          <div class="menu-item" @click="handleEditTag(contextMenuTag); closeContextMenu()">
            <PenLine :size="14" />
            <span>编辑标签</span>
          </div>
          <div class="menu-item delete" @click="handleDeleteTag(contextMenuTag); closeContextMenu()">
            <Trash2 :size="14" />
            <span>删除标签</span>
          </div>
        </div>
      </div>
      <div v-if="filteredTags.length === 0" class="empty-state">
        <p v-if="searchQuery">未找到相关标签</p>
        <p v-else>暂无标签</p>
      </div>
    </div>

    <!-- 新建标签对话框 -->
    <div v-if="showTagModal" class="modal-overlay" @click="closeTagModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3>{{ isEditMode ? '编辑标签' : '新建标签' }}</h3>
          <button class="close-btn" @click="closeTagModal">
            <X :size="20" />
          </button>
        </div>
        <div class="modal-body">
          <div class="form-item">
            <label>标签名称</label>
            <input
              v-model="newTagName"
              type="text"
              placeholder="输入标签名称..."
              class="tag-name-input"
              @keyup.enter="handleCreateTag"
              ref="tagNameInput"
            />
          </div>

          <div class="form-item">
            <label>标签颜色</label>
            <div class="color-picker">
              <div
                v-for="item in colorBlockColors"
                :key="item.name"
                class="color-circle"
                :style="{ backgroundColor: item.bg }"
                :class="{ selected: selectedColor === item.bg }"
                :title="item.label"
                @click="selectedColor = item.bg"
              >
                 <div v-if="selectedColor === item.bg" class="check-icon" :style="{ backgroundColor: item.darkBg }"></div>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-cancel" @click="closeTagModal">取消</button>
          <button class="btn btn-primary" @click="handleSaveTag">{{ isEditMode ? '保存' : '创建' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, nextTick, inject, type Ref } from 'vue';
import { Plus, Tag, X, MoreHorizontal, PenLine, Trash2, Search } from 'lucide-vue-next';
import { saveTag, getTagList, deleteTag } from '@/core/data/db/tag-repository';
import { confirmDanger } from '@/core/utils/confirmUtils';
import { getMaterialFilesByTagId, type MaterialFileSourceType } from '@/core/data/db/material-file-repository';
import { ModuleType } from '@/core/enums/common/ModuleType';

const props = defineProps({
  tagType: {
    type: String,
    default: ModuleType.MATERIAL.value
  },
  // 用于 count 统计时按 source_type 过滤，不传则统计全部
  sourceType: {
    type: String as () => MaterialFileSourceType | undefined,
    default: undefined
  }
});

const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));

const materialTags = ref<any[]>([]);
const searchQuery = ref('');
const isSearching = ref(false);
const searchInputRef = ref<HTMLInputElement | null>(null);
const selectedTagId = ref<string | null>(null);
const showTagModal = ref(false);
const isEditMode = ref(false);
const editingTagId = ref<string | null>(null);
const newTagName = ref('');
const selectedColor = ref('#3B82F6');
const tagNameInput = ref<HTMLInputElement | null>(null);

const contextMenuTag = ref<any>(null);
const contextMenuPosition = ref({ top: '0px', left: '0px' });

const colorBlockColors = [
  { name: 'gray', bg: '#9CA3AF', darkBg: '#4B5563', label: '灰色' },
  { name: 'blue', bg: '#3B82F6', darkBg: '#3B82F6', label: '蓝色' },
  { name: 'cyan', bg: '#22D3EE', darkBg: '#0891B2', label: '天蓝' },
  { name: 'green', bg: '#4ADE80', darkBg: '#16A34A', label: '绿色' },
  { name: 'lime', bg: '#A3E635', darkBg: '#65A30D', label: '青柠' },
  { name: 'yellow', bg: '#FACC15', darkBg: '#CA8A04', label: '黄色' },
  { name: 'cream', bg: '#FDE047', darkBg: '#D97706', label: '米黄' },
  { name: 'orange', bg: '#FB923C', darkBg: '#EA580C', label: '橙色' },
  { name: 'pink', bg: '#F472B6', darkBg: '#DB2777', label: '粉色' },
  { name: 'purple', bg: '#C084FC', darkBg: '#9333EA', label: '紫色' },
  { name: 'red', bg: '#F87171', darkBg: '#DC2626', label: '红色' },
];

const emit = defineEmits<{
  'tag-selected': [tagId: string]
}>();

const filteredTags = computed(() => {
  if (!searchQuery.value) return materialTags.value;
  return materialTags.value.filter(t =>
    t.name.toLowerCase().includes(searchQuery.value.toLowerCase())
  );
});

function getTagDisplayColor(color: string | undefined) {
  if (!color) return 'var(--color-text-secondary)';
  if (color.startsWith('#')) return color;
  // 兼容旧数据：颜色名 → HEX
  const colorConfig = colorBlockColors.find(c => c.name === color);
  return colorConfig ? colorConfig.bg : 'var(--color-text-secondary)';
}

async function loadMaterialTags() {
  const tags = await getTagList({ tagType: props.tagType });
  // 为每个标签统计文件数量，按 sourceType 过滤
  materialTags.value = await Promise.all(
    tags.map(async (tag) => {
      const files = await getMaterialFilesByTagId(tag.id, props.sourceType);
      return {
        ...tag,
        count: files.length
      };
    })
  );
}

function selectTag(tagId: string) {
  selectedTagId.value = tagId;
  emit('tag-selected', tagId);
}

function openTagMenu(tag: any, event: MouseEvent) {
  contextMenuTag.value = tag;
  const rect = (event.target as HTMLElement).getBoundingClientRect();
  contextMenuPosition.value = {
    top: `${rect.bottom + 5}px`,
    left: `${rect.left}px`
  };
}

function closeContextMenu() {
  contextMenuTag.value = null;
}

function handleEditTag(tag: any) {
  isEditMode.value = true;
  editingTagId.value = tag.id;
  newTagName.value = tag.name;
  // 统一用 HEX：若是颜色名则转换，若已是 HEX 直接用
  if (tag.color && tag.color.startsWith('#')) {
    selectedColor.value = tag.color;
  } else if (tag.color) {
    const colorConfig = colorBlockColors.find(c => c.name === tag.color);
    selectedColor.value = colorConfig ? colorConfig.bg : '#3B82F6';
  } else {
    selectedColor.value = '#3B82F6';
  }
  showTagModal.value = true;
}

async function handleDeleteTag(tag: any) {
  const confirmed = await confirmDanger(
    `确定要删除标签 #${tag.name} 吗？删除后无法恢复。`,
    '确认删除'
  );
  if (confirmed) {
    await deleteTag(tag.id);
    await loadMaterialTags();
  }
}

async function handleSaveTag() {
  if (!newTagName.value.trim()) return;

  if (isEditMode.value && editingTagId.value) {
    await saveTag({ id: editingTagId.value, name: newTagName.value, color: selectedColor.value, tagType: props.tagType });
  } else {
    await saveTag({ name: newTagName.value, tagType: props.tagType, color: selectedColor.value });
  }

  closeTagModal();
  await loadMaterialTags();
}

function closeTagModal() {
  showTagModal.value = false;
  setTimeout(() => {
    isEditMode.value = false;
    editingTagId.value = null;
    newTagName.value = '';
    selectedColor.value = '#3B82F6';
  }, 200);
}

watch(showTagModal, async (val) => {
  if (val) {
    await nextTick();
    tagNameInput.value?.focus();
  }
});

function closeSearch() {
  isSearching.value = false;
  searchQuery.value = '';
}

function handleSearchBlur() {
  if (!searchQuery.value) {
    closeSearch();
  }
}

watch(isSearching, async (val) => {
  if (val) {
    await nextTick();
    searchInputRef.value?.focus();
  }
});

onMounted(async () => {
  await loadMaterialTags();
});
</script>

<style scoped>
.tags-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  min-height: 0;
}

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  height: 28px;
  margin-bottom: 8px;
  box-sizing: border-box;
}

.sidebar-title {
  font-size: 14px;
  font-weight: 600;
  margin: 0;
}

.header-actions {
  display: flex;
  gap: 4px;
}

.icon-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
}

.icon-button:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.search-box-inline {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  height: 28px;
  padding: 0 8px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  box-sizing: border-box;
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
  font-size: 13px;
  height: 100%;
  line-height: 26px;
  color: var(--color-text-primary);
}

.search-input::placeholder {
  color: var(--color-text-tertiary);
}

.tag-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-height: 0;
}

.tag-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  margin: 0 8px;
  border-radius: var(--radius-md, 6px);
  cursor: pointer;
  transition: all 0.2s;
  background: transparent;
  color: var(--color-text-secondary);
}

.tag-item:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.tag-item.active {
  background-color: var(--color-bg-active, rgba(0, 0, 0, 0.05));
  color: var(--color-text-primary);
}

.tag-name {
  flex: 1;
  font-size: 14px;
}

.tag-count {
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.tag-item-actions {
  opacity: 0;
  transition: opacity 0.2s;
}

.tag-item:hover .tag-item-actions {
  opacity: 1;
}

.tag-action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2px;
  background: transparent;
  border: none;
  cursor: pointer;
  border-radius: 4px;
  color: var(--color-text-secondary);
}

.tag-action-btn:hover {
  background-color: var(--color-bg-secondary);
  color: var(--color-text-primary);
}

.context-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 999;
}

.context-menu {
  position: fixed;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 4px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  min-width: 140px;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  color: var(--color-text-primary);
  transition: background 0.2s;
}

.menu-item:hover {
  background: var(--color-bg-hover);
}

.menu-item.delete {
  color: #ef4444;
}

.menu-item.delete:hover {
  background: rgba(239, 68, 68, 0.1);
}

.empty-state {
  padding: 20px;
  text-align: center;
  color: rgba(255, 255, 255, 0.4);
  font-size: 13px;
}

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
  background: var(--color-bg-card);
  border-radius: 12px;
  width: 90%;
  max-width: 420px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.modal-header {
  padding: 20px 24px;
  border-bottom: 1px solid var(--color-border);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.close-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  color: var(--color-text-tertiary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.modal-body {
  padding: 24px;
}

.form-item {
  margin-bottom: 16px;
}

.form-item:last-child {
  margin-bottom: 0;
}

.form-item label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 12px;
  color: var(--color-text-primary);
}

.tag-name-input {
  width: 100%;
  padding: 12px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  font-size: 14px;
  outline: none;
  transition: all 0.2s;
  background: var(--color-bg-card);
  color: var(--color-text-primary);
}

.tag-name-input:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.color-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
}

.color-circle {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s;
  border: 2px solid transparent;
}

.color-circle:hover {
  transform: scale(1.1);
}

.color-circle.selected {
  border-color: var(--color-text-primary);
}

.check-icon {
  width: 8px;
  height: 8px;
  background: white;
  border-radius: 50%;
  box-shadow: 0 0 2px rgba(0,0,0,0.5);
}

.modal-footer {
  padding: 16px 24px;
  border-top: 1px solid var(--color-border);
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.btn {
  padding: 8px 16px;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.btn-cancel {
  background: var(--color-bg-hover);
  color: var(--color-text-secondary);
}

.btn-cancel:hover {
  background: var(--color-bg-active);
}

.btn-primary {
  background: #3b82f6;
  color: white;
}

.btn-primary:hover {
  background: #2563eb;
}
</style>

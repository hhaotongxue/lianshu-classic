<template>
  <div class="materials-sidebar">
    <div class="sidebar-header">
      <h3 class="sidebar-title">分类</h3>
      <button class="add-button" @click="showCreateDialog = true" title="新建分类">
        <Plus :size="16" />
      </button>
    </div>

    <div class="sidebar-content">
      <div class="category-list">
        <!-- 统一的扁平树渲染 -->
        <div
          v-for="node in flatTree"
          :key="node.id"
          class="category-item"
          :class="{ active: selectedPath === node.path }"
          :style="{ paddingLeft: (8 + node.depth * 20) + 'px' }"
          @click="handleNodeClick(node)"
        >
          <!-- 展开/折叠箭头 -->
          <div
            v-if="node.hasChildren"
            class="expand-indicator"
            @click.stop="toggleExpand(node.id)"
          >
            <ChevronRight
              :size="14"
              class="expand-icon"
              :class="{ expanded: expandedIds.has(node.id) }"
            />
          </div>
          <span v-else class="expand-placeholder" />

          <div class="category-content">
            <component
              :is="node.depth === 0 ? Folder : FolderOpen"
              :size="node.depth === 0 ? 16 : 14"
              class="category-icon"
            />
            <span class="category-name">{{ node.name }}</span>
          </div>
          <button
            class="category-menu-button"
            @click.stop="handleMenuClick($event, node)"
            title="更多操作"
          >
            <MoreHorizontal :size="node.depth === 0 ? 16 : 14" />
          </button>
        </div>

        <div v-if="loading" class="loading-state">
          <p>加载中...</p>
        </div>

        <div v-else-if="categories.length === 0" class="empty-state">
          <p>暂无分类</p>
          <p class="empty-hint">点击右上角 + 新建分类</p>
        </div>
      </div>

      <MaterialTagsSection
        source-type="MATERIAL"
        @tag-selected="handleTagSelected"
      />
    </div>

    <!-- 统一下拉菜单 -->
    <div
      v-if="nodeMenu.visible"
      class="dropdown-menu"
      :style="{ top: nodeMenu.y + 'px', left: nodeMenu.x + 'px' }"
      @click.stop
    >
      <div class="dropdown-menu-item" @click="handleRename">
        <Pencil :size="14" />
        <span>重命名</span>
      </div>
      <div class="dropdown-menu-item" @click="handleCreateSub">
        <FolderPlus :size="14" />
        <span>新建子分类</span>
      </div>
      <div class="dropdown-menu-item danger" @click="handleDelete">
        <Trash2 :size="14" />
        <span>删除</span>
      </div>
    </div>

    <!-- 新建一级分类对话框 -->
    <div v-if="showCreateDialog" class="dialog-overlay" @click.self="closeCreateDialog">
      <div class="dialog-content">
        <h3 class="dialog-title">新建分类</h3>
        <input
          v-model="newCategoryName"
          type="text"
          class="category-input"
          placeholder="请输入分类名称"
          @keyup.enter="handleCreateCategory"
          autofocus
        />
        <div v-if="createErrorMessage" class="error-message">{{ createErrorMessage }}</div>
        <div class="dialog-actions">
          <button class="btn-cancel" @click="closeCreateDialog">取消</button>
          <button class="btn-confirm" @click="handleCreateCategory" :disabled="creating">
            {{ creating ? '创建中...' : '确定' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 新建子分类对话框 -->
    <div v-if="showCreateSubDialog" class="dialog-overlay" @click.self="closeCreateSubDialog">
      <div class="dialog-content">
        <h3 class="dialog-title">新建子分类</h3>
        <p class="dialog-sub">在「{{ createSubParent?.name }}」下新建子分类</p>
        <input
          v-model="newSubName"
          type="text"
          class="category-input"
          placeholder="请输入子分类名称"
          @keyup.enter="handleCreateSubConfirm"
          autofocus
        />
        <div v-if="createSubError" class="error-message">{{ createSubError }}</div>
        <div class="dialog-actions">
          <button class="btn-cancel" @click="closeCreateSubDialog">取消</button>
          <button class="btn-confirm" @click="handleCreateSubConfirm" :disabled="creatingSub">
            {{ creatingSub ? '创建中...' : '确定' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 重命名对话框 -->
    <div v-if="showRenameDialog" class="dialog-overlay" @click.self="closeRenameDialog">
      <div class="dialog-content">
        <h3 class="dialog-title">重命名分类</h3>
        <input
          v-model="renameName"
          type="text"
          class="category-input"
          placeholder="请输入新的分类名称"
          @keyup.enter="handleConfirmRename"
          autofocus
        />
        <div v-if="renameError" class="error-message">{{ renameError }}</div>
        <div class="dialog-actions">
          <button class="btn-cancel" @click="closeRenameDialog">取消</button>
          <button class="btn-confirm" @click="handleConfirmRename" :disabled="renaming">
            {{ renaming ? '重命名中...' : '确定' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 删除确认对话框 -->
    <div v-if="showDeleteDialog" class="dialog-overlay" @click.self="closeDeleteDialog">
      <div class="dialog-content">
        <h3 class="dialog-title">删除分类</h3>
        <p class="dialog-message">确定要删除分类「{{ nodeToDelete?.name }}」吗？</p>
        <div v-if="deleteError" class="error-message">{{ deleteError }}</div>
        <div class="dialog-actions">
          <button class="btn-cancel" @click="closeDeleteDialog">取消</button>
          <button class="btn-confirm btn-danger" @click="handleConfirmDelete" :disabled="deleting">
            {{ deleting ? '删除中...' : '删除' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue';
import { Plus, Folder, FolderOpen, FolderPlus, Pencil, Trash2, MoreHorizontal, ChevronRight } from 'lucide-vue-next';
import MaterialTagsSection from './MaterialTagsSection.vue';
import {
  listCategories,
  createCategory,
  renameCategory,
  deleteCategory,
  listSubCategories,
  createSubCategory,
  renameSubCategory,
  deleteSubCategory,
  type MaterialCategory,
  type MaterialSubCategory,
} from '@/core/workspace/materials-category';

const categories = ref<MaterialCategory[]>([]);
const selectedPath = ref<string | null>(null);
const loading = ref(false);

// 展开状态
const expandedIds = reactive<Set<string>>(new Set());

// 子分类 map: nodeId -> children (支持任意深度)
const subCategoriesMap = reactive<Record<string, MaterialSubCategory[]>>({});

// ---- emit ----
const emit = defineEmits<{
  'select': [path: string]
  'tag-selected': [tagId: string]
}>();

const selectPath = (path: string) => {
  selectedPath.value = path;
  emit('select', path);
};

// ---- 扁平化树 ----
const flatTree = computed(() => {
  const result: Array<{
    id: string;
    name: string;
    path: string;
    depth: number;
    hasChildren: boolean;
  }> = [];

  const addNodes = (nodes: Array<{ id: string; name: string; path: string }>, depth: number) => {
    for (const node of nodes) {
      const children = subCategoriesMap[node.id] || [];
      result.push({
        ...node,
        depth,
        hasChildren: children.length > 0,
      });
      if (expandedIds.has(node.id) && children.length > 0) {
        addNodes(children, depth + 1);
      }
    }
  };

  addNodes(categories.value, 0);
  return result;
});

// ---- 展开/折叠 ----
const toggleExpand = async (nodeId: string) => {
  if (expandedIds.has(nodeId)) {
    expandedIds.delete(nodeId);
  } else {
    expandedIds.add(nodeId);
    await loadChildren(nodeId);
  }
};

const handleNodeClick = async (node: { id: string; path: string; hasChildren: boolean }) => {
  selectPath(node.path);
  if (node.hasChildren) {
    await toggleExpand(node.id);
  }
};

// 加载子分类，并预加载孙级（用于显示展开箭头）
const loadChildren = async (parentId: string) => {
  if (subCategoriesMap[parentId] !== undefined) {
    // 已加载，预加载下一级
    const children = subCategoriesMap[parentId];
    await Promise.all(children.map(child => loadChildrenIfNeeded(child.id)));
    return;
  }
  try {
    const subs = await listSubCategories(parentId);
    subCategoriesMap[parentId] = subs;
    // 预加载孙级以显示展开箭头
    await Promise.all(subs.map(sub => loadChildrenIfNeeded(sub.id)));
  } catch (e) {
    console.error('加载子分类失败:', e);
    subCategoriesMap[parentId] = [];
  }
};

const loadChildrenIfNeeded = async (parentId: string) => {
  if (subCategoriesMap[parentId] !== undefined) return;
  try {
    subCategoriesMap[parentId] = await listSubCategories(parentId);
  } catch {
    subCategoriesMap[parentId] = [];
  }
};

// ---- 加载一级分类 ----
const loadCategories = async () => {
  loading.value = true;
  try {
    categories.value = await listCategories();

    if (categories.value.length > 0 && !selectedPath.value) {
      selectPath(categories.value[0].path);
    }

    // 预加载所有一级的子分类（用于显示展开箭头）
    await Promise.all(categories.value.map(cat => loadChildren(cat.id)));
  } catch (error) {
    console.error('加载分类列表失败:', error);
  } finally {
    loading.value = false;
  }
};

// ---- 统一下拉菜单 ----
const nodeMenu = ref({
  visible: false,
  x: 0,
  y: 0,
  node: null as { id: string; name: string; path: string } | null,
});

const handleMenuClick = (event: MouseEvent, node: { id: string; name: string; path: string }) => {
  const button = event.currentTarget as HTMLElement;
  const rect = button.getBoundingClientRect();
  nodeMenu.value = {
    visible: true,
    x: rect.left,
    y: rect.bottom + 4,
    node,
  };
};

const closeMenu = () => {
  nodeMenu.value.visible = false;
};

// ---- 判断是否是顶级分类 ----
const isTopLevel = (nodeId: string) => !nodeId.includes('/');

// ---- 新建一级分类 ----
const showCreateDialog = ref(false);
const newCategoryName = ref('');
const createErrorMessage = ref('');
const creating = ref(false);

const closeCreateDialog = () => {
  showCreateDialog.value = false;
  newCategoryName.value = '';
  createErrorMessage.value = '';
};

const handleCreateCategory = async () => {
  if (!newCategoryName.value.trim()) {
    createErrorMessage.value = '分类名称不能为空';
    return;
  }

  creating.value = true;
  createErrorMessage.value = '';

  try {
    const newCategory = await createCategory(newCategoryName.value.trim());
    categories.value.push(newCategory);
    categories.value.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
    // 初始化子分类为空数组
    subCategoriesMap[newCategory.id] = [];
    selectPath(newCategory.path);
    closeCreateDialog();
  } catch (error: any) {
    createErrorMessage.value = error.message || '创建分类失败';
  } finally {
    creating.value = false;
  }
};

// ---- 新建子分类（任意层级） ----
const showCreateSubDialog = ref(false);
const newSubName = ref('');
const createSubError = ref('');
const creatingSub = ref(false);
const createSubParent = ref<{ id: string; name: string; path: string } | null>(null);

const handleCreateSub = () => {
  const node = nodeMenu.value.node;
  if (!node) return;
  createSubParent.value = node;
  newSubName.value = '';
  createSubError.value = '';
  showCreateSubDialog.value = true;
  expandedIds.add(node.id);
  closeMenu();
};

const closeCreateSubDialog = () => {
  showCreateSubDialog.value = false;
  newSubName.value = '';
  createSubError.value = '';
  createSubParent.value = null;
};

const handleCreateSubConfirm = async () => {
  const parent = createSubParent.value;
  if (!parent || !newSubName.value.trim()) {
    createSubError.value = '子分类名称不能为空';
    return;
  }

  creatingSub.value = true;
  createSubError.value = '';

  try {
    const newSub = await createSubCategory(parent.id, newSubName.value.trim());

    if (!subCategoriesMap[parent.id]) subCategoriesMap[parent.id] = [];
    subCategoriesMap[parent.id].push(newSub);
    subCategoriesMap[parent.id].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));

    // 初始化新子分类的 children 为空数组
    subCategoriesMap[newSub.id] = [];

    selectPath(newSub.path);
    closeCreateSubDialog();
  } catch (error: any) {
    createSubError.value = error.message || '创建子分类失败';
  } finally {
    creatingSub.value = false;
  }
};

// ---- 重命名（统一处理任意层级） ----
const showRenameDialog = ref(false);
const renameName = ref('');
const renameError = ref('');
const renaming = ref(false);
const nodeToRename = ref<{ id: string; name: string; path: string } | null>(null);

const handleRename = () => {
  const node = nodeMenu.value.node;
  if (!node) return;
  nodeToRename.value = node;
  renameName.value = node.name;
  renameError.value = '';
  showRenameDialog.value = true;
  closeMenu();
};

const closeRenameDialog = () => {
  showRenameDialog.value = false;
  renameName.value = '';
  renameError.value = '';
  nodeToRename.value = null;
};

const handleConfirmRename = async () => {
  const node = nodeToRename.value;
  if (!node || !renameName.value.trim()) {
    renameError.value = '分类名称不能为空';
    return;
  }

  renaming.value = true;
  renameError.value = '';

  try {
    let updated: { id: string; name: string; path: string };

    if (isTopLevel(node.id)) {
      updated = await renameCategory(node.id, renameName.value.trim());
      const index = categories.value.findIndex(c => c.id === node.id);
      if (index !== -1) categories.value[index] = updated;
      categories.value.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
    } else {
      const lastSlash = node.id.lastIndexOf('/');
      const parentId = node.id.substring(0, lastSlash);
      updated = await renameSubCategory(parentId, node.name, renameName.value.trim());
      const subs = subCategoriesMap[parentId];
      if (subs) {
        const idx = subs.findIndex(s => s.id === node.id);
        if (idx !== -1) subs[idx] = updated as MaterialSubCategory;
        subs.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
      }
    }

    // 迁移展开状态和子分类数据到新 id
    if (expandedIds.has(node.id)) {
      expandedIds.delete(node.id);
      expandedIds.add(updated.id);
    }
    if (subCategoriesMap[node.id]) {
      subCategoriesMap[updated.id] = subCategoriesMap[node.id];
      delete subCategoriesMap[node.id];
    }

    if (selectedPath.value === node.path) {
      selectPath(updated.path);
    }

    closeRenameDialog();
  } catch (error: any) {
    renameError.value = error.message || '重命名失败';
  } finally {
    renaming.value = false;
  }
};

// ---- 删除（统一处理任意层级） ----
const showDeleteDialog = ref(false);
const deleteError = ref('');
const deleting = ref(false);
const nodeToDelete = ref<{ id: string; name: string; path: string } | null>(null);

const handleDelete = () => {
  const node = nodeMenu.value.node;
  if (!node) return;
  nodeToDelete.value = node;
  deleteError.value = '';
  showDeleteDialog.value = true;
  closeMenu();
};

const closeDeleteDialog = () => {
  showDeleteDialog.value = false;
  deleteError.value = '';
  nodeToDelete.value = null;
};

const handleConfirmDelete = async () => {
  const node = nodeToDelete.value;
  if (!node) return;

  deleting.value = true;
  deleteError.value = '';

  try {
    if (isTopLevel(node.id)) {
      await deleteCategory(node.id);
      categories.value = categories.value.filter(c => c.id !== node.id);
      expandedIds.delete(node.id);
      delete subCategoriesMap[node.id];
    } else {
      const lastSlash = node.id.lastIndexOf('/');
      const parentId = node.id.substring(0, lastSlash);
      const subName = node.id.substring(lastSlash + 1);
      await deleteSubCategory(parentId, subName);

      if (subCategoriesMap[parentId]) {
        subCategoriesMap[parentId] = subCategoriesMap[parentId].filter(s => s.id !== node.id);
      }
      expandedIds.delete(node.id);
      delete subCategoriesMap[node.id];
    }

    if (selectedPath.value === node.path) {
      if (categories.value.length > 0) {
        selectPath(categories.value[0].path);
      } else {
        selectedPath.value = null;
      }
    }

    closeDeleteDialog();
  } catch (error: any) {
    deleteError.value = error.message || '删除失败';
  } finally {
    deleting.value = false;
  }
};

// ---- 标签 ----
function handleTagSelected(tagId: string) {
  selectedPath.value = null;
  emit('tag-selected', tagId);
}

// ---- 生命周期 ----
onMounted(() => {
  loadCategories();
  document.addEventListener('click', closeMenu);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', closeMenu);
});
</script>

<style scoped>
.materials-sidebar {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: transparent;
}

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  height: 60px;
  box-sizing: border-box;
}

.sidebar-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.add-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 6px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s;
}

.add-button:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.sidebar-content {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.category-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-height: 0;
}

.category-item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px 6px 4px;
  margin: 0 8px;
  border-radius: var(--radius-md, 6px);
  transition: all 0.2s;
  position: relative;
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
}

.category-item:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.category-item.active {
  background-color: var(--color-bg-active, rgba(0, 0, 0, 0.05));
  color: var(--color-text-primary);
}

.expand-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  color: var(--color-text-tertiary);
  transition: all 0.2s;
}

.expand-placeholder {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  display: inline-block;
}

.expand-icon {
  transition: transform 0.2s ease;
}

.expand-icon.expanded {
  transform: rotate(90deg);
}

.category-content {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}

.category-icon {
  flex-shrink: 0;
  color: currentColor;
}

.category-name {
  flex: 1;
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.category-menu-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 4px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
  opacity: 0;
  pointer-events: none;
}

.category-item:hover .category-menu-button {
  opacity: 1;
  pointer-events: auto;
}

.category-menu-button:hover {
  background-color: var(--color-bg-secondary);
  color: var(--color-text-primary);
}

.empty-state {
  padding: 40px 20px;
  text-align: center;
  color: var(--color-text-tertiary);
}

.empty-state p {
  margin: 0 0 8px 0;
  font-size: 14px;
}

.empty-hint {
  font-size: 12px;
  color: var(--color-text-quaternary);
}

.loading-state {
  padding: 40px 20px;
  text-align: center;
  color: var(--color-text-tertiary);
  font-size: 14px;
}

/* 对话框样式 */
.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.dialog-content {
  background-color: var(--color-bg-primary);
  border-radius: 12px;
  padding: 24px;
  width: 400px;
  max-width: 90vw;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
}

.dialog-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0 0 8px 0;
}

.dialog-sub {
  font-size: 13px;
  color: var(--color-text-secondary);
  margin: 0 0 12px 0;
}

.category-input {
  width: 100%;
  padding: 10px 12px;
  font-size: 14px;
  color: var(--color-text-primary);
  background-color: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  outline: none;
  transition: all 0.2s;
  box-sizing: border-box;
}

.category-input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
}

.error-message {
  margin-top: 8px;
  font-size: 13px;
  color: #ef4444;
}

.dialog-actions {
  display: flex;
  gap: 12px;
  margin-top: 20px;
  justify-content: flex-end;
}

.btn-cancel,
.btn-confirm {
  padding: 8px 16px;
  font-size: 14px;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-cancel {
  background-color: var(--color-bg-secondary);
  color: var(--color-text-primary);
}

.btn-cancel:hover {
  background-color: var(--color-bg-hover);
}

.btn-confirm {
  background-color: var(--color-primary);
  color: white;
}

.btn-confirm:hover:not(:disabled) {
  opacity: 0.9;
}

.btn-confirm:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-danger {
  background-color: #ef4444;
}

.btn-danger:hover:not(:disabled) {
  background-color: #dc2626;
}

.dialog-message {
  margin: 0 0 16px 0;
  font-size: 14px;
  color: var(--color-text-secondary);
  line-height: 1.5;
}

/* 下拉菜单 */
.dropdown-menu {
  position: fixed;
  background-color: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  padding: 4px;
  min-width: 140px;
  z-index: 2000;
}

.dropdown-menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  font-size: 14px;
  color: var(--color-text-primary);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.dropdown-menu-item:hover {
  background-color: var(--color-bg-hover);
}

.dropdown-menu-item.danger {
  color: #ef4444;
}

.dropdown-menu-item.danger:hover {
  background-color: rgba(239, 68, 68, 0.1);
}

/* 标签区域 */
.tags-section {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.tag-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.tag-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.tag-item:hover {
  background-color: rgba(255, 255, 255, 0.05);
}

.tag-item.active {
  background-color: rgba(59, 130, 246, 0.2);
}

.tag-name {
  flex: 1;
  font-size: 14px;
}

.tag-count {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
}
</style>

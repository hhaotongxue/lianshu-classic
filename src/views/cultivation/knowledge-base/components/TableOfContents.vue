<template>
  <div class="table-of-contents" :class="{ 'dark': isDark }">
    <!-- 知识库标题区域 -->

    
    <!-- 导航区域 -->
    <div class="nav-section">
      <div class="nav-item" :class="{ active: currentView === 'settings' }" @click="setView('settings')">
        <div class="nav-item-left">
          <Home class="nav-icon" />
          <span>首页</span>
        </div>

      </div>
      <div class="nav-item" :class="{ active: currentView === 'materials' }" @click="setView('materials')">
        <div class="nav-item-left">
          <Flower class="nav-icon" />
          <span>素材</span>
        </div>
      </div>
      <div class="nav-item" :class="{ active: currentView === 'overview' }" @click="setView('overview')">
        <div class="nav-item-left">
          <List class="nav-icon" />
          <span>目录</span>
        </div>
        <div v-if="!readonly" class="nav-actions" @click.stop>
          <button class="nav-action-btn" @click.stop="toggleDirMenu($event)" title="更多操作">
            <MoreVertical class="nav-add-icon" />
          </button>
          <button class="nav-action-btn" @click.stop="quickCreateDocument" title="新建文章">
            <Plus class="nav-add-icon" />
          </button>
        </div>
      </div>
    </div>
    
    <!-- 内容区域 -->
    <div class="toc-content">
      <!-- 未选择知识库状态 -->
      <!-- 未选择知识库状态 -->
      <div v-if="!knowledgeBase" class="empty-state no-book">
        <div class="empty-icon-wrapper">
          <BookOpen class="empty-icon" />
        </div>
        <p class="empty-text">请选择一本知识库</p>
      </div>

      <!-- 加载状态 -->
      <div v-else-if="loading" class="loading-state">
        <div class="spinner"></div>
        <span>加载中...</span>
      </div>

      <!-- 目录内容 - 不管是首页还是目录都显示 -->
      <div v-else class="contents-view">
        <!-- 无章节状态 -->
        <!-- 无章节状态 -->
        <div v-if="chapters.length === 0" class="empty-state">
          <div class="empty-icon-wrapper emotional">
            <Ghost class="empty-icon" />
          </div>
          <h3 class="empty-title kaomoji">( T﹏T )</h3>
          <p class="empty-desc">这里空空如也...</p>
          <p class="empty-sub-desc">快点点击上方 <Plus class="inline-icon" /> 号拯救我吧</p>
        </div>

        <!-- 章节列表 -->
        <div v-else class="toc-list">
          <!-- 文章列表 - 使用自定义拖拽系统 -->
          <DocumentTree
              :documents="localTreeForDrag"
              :selected-id="selectedChapterId"
              :expanded-ids="expandedItems"
              :readonly="readonly"
              @select="selectChapter"
              @toggle-expand="toggleExpand"
              @add-child="createChildDocument"
              @show-menu="showChapterMenu"
          />
        </div>
      </div>
    </div>

    <!-- 目录操作下拉菜单 -->
    <div v-if="showDirMenu && !readonly" class="dir-menu" :style="dirMenuPosition" @click.stop @mouseleave="showDirMenu = false">
      <div class="menu-item" @click="startImport">
        <Upload class="menu-icon" />
        <span>导入</span>
      </div>
    </div>

    <!-- 章节菜单弹出层 - 只读模式下不显示 -->
    <div v-if="activeChapterMenu && !readonly" class="chapter-menu" :style="menuPosition">
      <div class="menu-item" @click="moveChapter(activeChapterMenu)">
        <FolderInput class="menu-icon" />
        <span>移动</span>
      </div>
      <div class="menu-item" @click="exportChapter(activeChapterMenu)">
        <Download class="menu-icon" />
        <span>导出</span>
      </div>
      <div class="menu-item" @click="duplicateChapter(activeChapterMenu)">
        <Copy class="menu-icon" />
        <span>复制</span>
      </div>
      <div class="menu-divider"></div>
      <div class="menu-item delete" @click="confirmDeleteChapter(activeChapterMenu)">
        <Trash class="menu-icon" />
        <span>删除</span>
      </div>
    </div>

    <!-- 创建/编辑章节弹窗 - 只读模式下不显示 -->
    <div v-if="showCreateModal && !readonly" class="modal-overlay" @click="showCreateModal = false">
      <div class="modal-content" @click.stop>
        <h2 class="modal-title">{{ editingChapter ? '编辑文章' : '新建文章' }}</h2>
        <div class="form-group">
          <label class="form-label">文章标题</label>
          <input
              v-model="newChapter.title"
              class="form-input"
              placeholder="输入文章标题"
              @input="validateForm"
          />
        </div>
        <div v-if="!editingChapter" class="form-group">
          <label class="form-label">文章内容</label>
          <textarea
              v-model="newChapter.content"
              class="form-textarea"
              placeholder="输入文章内容"
              rows="5"
          ></textarea>
        </div>
        <div class="form-group">
          <label class="form-label">排序</label>
          <div class="order-input-group">
            <button
                class="order-button"
                @click="decrementOrder"
                :disabled="newChapter.sort <= 1"
            >
              <Minus class="order-icon" />
            </button>
            <input
                v-model.number="newChapter.sort"
                type="number"
                min="1"
                class="order-input"
                @input="validateForm"
            />
            <button
                class="order-button"
                @click="incrementOrder"
            >
              <Plus class="order-icon" />
            </button>
          </div>
        </div>
        <div class="modal-actions">
          <button class="button secondary" @click="showCreateModal = false">取消</button>
          <button
              class="button primary"
              :disabled="!formValid"
              @click="saveChapter"
          >
            {{ editingChapter ? '保存' : '新建' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 导入格式选择弹窗 -->
    <div v-if="showImportModal && !readonly" class="modal-overlay" @click="showImportModal = false">
      <div class="modal-content import-modal" @click.stop>
        <h2 class="modal-title">导入文档</h2>
        <p class="import-desc">选择要导入的文件格式</p>
        <div class="format-options">
          <div
            class="format-option"
            :class="{ active: selectedImportFormat === 'md' }"
            @click="selectedImportFormat = 'md'"
          >
            <div class="format-badge">MD</div>
            <div class="format-info">
              <span class="format-name">Markdown</span>
              <span class="format-desc">支持 .md 格式文件</span>
            </div>
            <CheckCircle2 v-if="selectedImportFormat === 'md'" class="format-check" />
          </div>
        </div>
        <div class="modal-actions">
          <button class="button secondary" @click="showImportModal = false">取消</button>
          <button class="button primary" :disabled="isImporting" @click="doImport">
            {{ isImporting ? '导入中...' : '选择文件' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 删除确认弹窗 - 只读模式下不显示 -->
    <div v-if="showDeleteModal && !readonly" class="modal-overlay" @click="showDeleteModal = false">
      <div class="modal-content delete-modal" @click.stop>
        <h2 class="modal-title">删除文章</h2>
        <p class="delete-message">
          确定要删除文章"{{ chapterToDelete?.title }}"吗？此操作不可撤销，文章内容将永久删除。
        </p>
        <div class="modal-actions">
          <button class="button secondary" @click="showDeleteModal = false">取消</button>
          <button class="button delete" @click="deleteChapter">删除</button>
        </div>
      </div>
    </div>

    <!-- 移动文档弹窗 -->
    <MoveDocumentModal
      :visible="showMoveModal"
      :document="chapterToMove"
      :current-knowledge-base-id="knowledgeBase?.id"
      @close="handleMoveModalClose"
      @confirm="handleMoveConfirm"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, provide } from 'vue';
import {
  Plus,
  BookOpen,
  Copy,
  Trash,
  Minus,
  Home,
  List,
  Ghost,
  FolderInput,
  Download,
  MoreVertical,
  Upload,
  CheckCircle2
} from 'lucide-vue-next';
import { Flower } from 'lucide-vue-next';
import { successMessage, errorMessage } from '@/core/utils/messageUtils';
import DocumentTree from '@/core/components/tree/DocumentTree.vue';
import MoveDocumentModal from './MoveDocumentModal.vue';
import { useTreeDrag } from '@/core/composables/useTreeDrag';

// 属性和事件
const props = defineProps({
  knowledgeBase: {
    type: Object,
    default: null
  },
  chapters: {
    type: Array,
    default: () => []
  },
  selectedChapterId: {
    type: String,
    default: null
  },
  isDark: {
    type: Boolean,
    default: false
  },
  currentView: {
    type: String,
    default: 'contents'
  },
  readonly: {
    type: Boolean,
    default: false
  },
  // 乐观更新方法
  onBatchUpdate: {
    type: Function,
    default: null
  }
});

const emit = defineEmits([
  'select-chapter',
  'create-chapter',
  'import-chapters',
  'update-chapter',
  'delete-chapter',
  'reorder-chapters',
  'request-reload',
  'toggle-settings',
  'view-changed',
  'move-chapter'
]);

// 状态
const loading = ref(false);
const activeChapterMenu = ref(null);
const menuPosition = ref({ top: '0px', left: '0px' });
const showCreateModal = ref(false);
const showDeleteModal = ref(false);
const showMoveModal = ref(false);
const editingChapter = ref(null);
const chapterToDelete = ref(null);
const chapterToMove = ref(null);
const formValid = ref(false);

// 目录三点菜单状态
const showDirMenu = ref(false);
const dirMenuPosition = ref({ top: '0px', left: '0px' });

// 导入弹窗状态
const showImportModal = ref(false);
const selectedImportFormat = ref('md');
const isImporting = ref(false);

// 文章展开状态
const expandedItems = ref({});

// 新章节表单
const newChapter = ref({
  title: '',
  sort: 1,
  content: '',
  parentId: '0', // 顶级文章
  knowledgeBaseId: props.knowledgeBase?.id || '',
  isPrivate: false
});

// 监听知识库变化，更新表单中的知识库ID
watch(() => props.knowledgeBase, (newKb) => {
  if (newKb && newKb.id) {
    newChapter.value.knowledgeBaseId = newKb.id;
  }
}, { immediate: true });

// 最大层级限制
const MAX_DEPTH = 5;

// 本地拖拽状态（临时使用，拖动完成后通过乐观更新同步）
const localTreeForDrag = ref([]);

// 同步 chapters 到本地拖拽状态
watch(() => props.chapters, (newChapters) => {
  if (newChapters && Array.isArray(newChapters)) {
    localTreeForDrag.value = JSON.parse(JSON.stringify(newChapters));
  }
}, { immediate: true, deep: true });

// 📍 自定义拖拽系统
const {
  draggedNode,
  dropPosition,
  dropTargetId,
  moveNode,
  calculateDropPosition
} = useTreeDrag(localTreeForDrag, {
  maxDepth: MAX_DEPTH,
  onSave: () => {
    saveTreeOrder();
  }
});

// 通过 provide/inject 提供拖拽状态给子组件
provide('draggedNodeId', computed(() => draggedNode.value?.id));
provide('dropPosition', dropPosition);

// 提供只读状态给子组件（禁用拖拽功能）
provide('isReadonly', computed(() => props.readonly));

// 扁平化 chapters（用于查找）
const flatChapters = computed(() => {
  const flatten = (nodes) => {
    let result = [];
    nodes.forEach(node => {
      result.push(node);
      if (node.children && node.children.length > 0) {
        result = result.concat(flatten(node.children));
      }
    });
    return result;
  };
  return flatten(props.chapters);
});

provide('onNodeDragStart', (nodeId) => {
  // 从 localTreeForDrag 中找到节点
  const findNode = (nodes, id) => {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children) {
        const found = findNode(node.children, id);
        if (found) return found;
      }
    }
    return null;
  };
  draggedNode.value = findNode(localTreeForDrag.value, nodeId);
});

provide('onNodeDragOver', (event, targetId, rect) => {
  const position = calculateDropPosition(event, targetId, rect);
  dropPosition.value = position;
  dropTargetId.value = targetId;
});

provide('onNodeDrop', () => {
  console.log('📦 Drop 处理开始，当前 dropPosition:', dropPosition.value);

  if (dropPosition.value) {
    console.log('✅ 执行移动操作');
    moveNode(dropPosition.value);

    // 立即清理状态
    draggedNode.value = null;
    dropPosition.value = null;
    dropTargetId.value = null;
  } else {
    console.warn('⚠️  Drop 时 dropPosition 为空，无法移动');
  }
});

provide('onNodeDragEnd', () => {
  console.log('🏁 DragEnd 事件触发');

  // dragend 只负责清理 UI 状态（如果 drop 没触发）
  // 由于 drop 会先触发并清理，这里通常是空操作或处理拖动取消的情况
  if (draggedNode.value) {
    console.log('🔄 拖动被取消（未 drop）');
    draggedNode.value = null;
    dropPosition.value = null;
    dropTargetId.value = null;
  }
});

// 将树形结构展平为带正确 parentId 和 sort 的列表
// 扁平化树形结构，只收集 id、sort、parentId
const collectSortUpdates = (nodes, parentId = null) => {
    const result = [];
    nodes.forEach((node, index) => {
        result.push({
            id: node.id,
            sort: (index + 1) * 10, // 使用 10 的倍数，方便后续插入
            parentId: parentId
        });

        // 递归处理子节点
        if (node.children && node.children.length > 0) {
            result.push(...collectSortUpdates(node.children, node.id));
        }
    });
    return result;
};

// 保存排序（乐观更新）
const saveTreeOrder = async () => {
    // 1. 收集新的 sort 和 parentId（从拖动后的本地树）
    const updates = collectSortUpdates(localTreeForDrag.value);

    // 2. 立即乐观更新父组件的 documents（前端立即生效）
    if (props.onBatchUpdate) {
      props.onBatchUpdate(updates);
    }

    // 3. 异步保存到后台（文件 + 数据库）
    emit('reorder-chapters', localTreeForDrag.value, (success) => {
      if (!success) {
        console.error('❌ 拖动排序失败');
        emit('request-reload');
      }
    });
};

// 检查文章是否有子文章
const hasChildren = (document) => {
  if (!document || !document.id) return false;

  // 检查方法1: 直接检查接口返回的children字段
  if (document.children && Array.isArray(document.children)) {
    const validChildren = document.children.filter(child => child && child.id);
    if (validChildren.length > 0) {
      return true;
    }
  }

  // 检查方法2: 检查是否有parentId匹配的文章
  const childDocuments = flatChapters.value.filter(item =>
    item && item.parentId === document.id && item.id !== document.id
  );

  return childDocuments.length > 0;
};

// 展开/收起文章
const toggleExpand = (documentId) => {
  // 递归查找文档
  const findDocInTree = (nodes, id) => {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children && node.children.length > 0) {
        const found = findDocInTree(node.children, id);
        if (found) return found;
      }
    }
    return null;
  };
  
  const document = findDocInTree(props.chapters, documentId);
  if (!document) {
    console.warn('[TOC] toggleExpand: 未找到文档', documentId);
    return;
  }

  // 更新展开状态
  expandedItems.value = {
    ...expandedItems.value,
    [documentId]: !expandedItems.value[documentId]
  };
};

// 检查文章是否展开
const isExpanded = (documentId) => {
  return !!expandedItems.value[documentId];
};

// 选择章节
const selectChapter = (chapter) => {
  // 确保chapter有效并且有id
  if (!chapter || !chapter.id) return;
  
  // 发出事件通知父组件
  emit('select-chapter', chapter);
  
  // 如果该文章有子文章，展开它
  if (hasChildren(chapter) && !isExpanded(chapter.id)) {
    toggleExpand(chapter.id);
  }
};

// 显示章节菜单
const showChapterMenu = (chapter, event) => {
  activeChapterMenu.value = chapter;

  // 计算菜单位置
  if (event) {
    const rect = event.target.getBoundingClientRect();
    menuPosition.value = {
      top: `${rect.bottom + 5}px`,
      left: `${rect.left - 120}px`
    };
  }
};

// 隐藏章节菜单
const hideChapterMenu = () => {
  activeChapterMenu.value = null;
};

// 移动章节
const moveChapter = (chapter) => {
  chapterToMove.value = chapter;
  showMoveModal.value = true;
  hideChapterMenu();
};

// 导出章节（暂未实现）
const exportChapter = (chapter) => {
  console.log('导出章节', chapter);
  hideChapterMenu();
};

// 复制章节
const duplicateChapter = (chapter) => {
  if (!props.knowledgeBase) return;

  const duplicatedChapter = {
    ...chapter,
    id: undefined, // 新文章不传ID
    title: `${chapter.title} (副本)`,
    sort: getNextChapterOrder(chapter.parentId),
    knowledgeBaseId: props.knowledgeBase.id,
    parentId: chapter.parentId
  };

  emit('create-chapter', duplicatedChapter);
  hideChapterMenu();
};

// 处理移动文档弹窗关闭
const handleMoveModalClose = () => {
  showMoveModal.value = false;
  chapterToMove.value = null;
};

// 处理移动文档确认
const handleMoveConfirm = (moveData) => {
  if (!chapterToMove.value) return;

  emit('move-chapter', {
    documentId: chapterToMove.value.id,
    targetKnowledgeBaseId: moveData.targetKnowledgeBaseId,
    targetParentId: moveData.targetParentId
  });

  showMoveModal.value = false;
  chapterToMove.value = null;
};

// 确认删除章节
const confirmDeleteChapter = (chapter) => {
  chapterToDelete.value = chapter;
  showDeleteModal.value = true;
  hideChapterMenu();
};

// 删除章节
const deleteChapter = () => {
  if (chapterToDelete.value) {
    emit('delete-chapter', chapterToDelete.value.id);
    showDeleteModal.value = false;
    chapterToDelete.value = null;
  }
};

// 保存章节
const saveChapter = () => {
  if (!formValid.value || !props.knowledgeBase) return;

  const chapterData = {
    ...newChapter.value,
    knowledgeBaseId: props.knowledgeBase.id,
  };

  if (editingChapter.value) {
    emit('update-chapter', { ...chapterData, id: editingChapter.value.id });
  } else {
    // 创建新章节
    emit('create-chapter', {
      ...chapterData,
      id: undefined // 创建时不需要提供ID，后端会生成
    });
  }

  showCreateModal.value = false;
  editingChapter.value = null;

  // 重置表单
  newChapter.value = {
    title: '',
    sort: 1,
    content: '',
    parentId: '0',
    knowledgeBaseId: props.knowledgeBase.id,
    isPrivate: false
  };
};

// 快速创建文章（标题为"无标题文档"）
const quickCreateDocument = () => {
  if (!props.knowledgeBase) return;

  const newDocument = {
    title: '无标题文档',
    content: '',
    sort: getNextChapterOrder('0'), // 顶级文章
    parentId: '0',
    knowledgeBaseId: props.knowledgeBase.id,
    isPrivate: false
  };

  emit('create-chapter', newDocument);
};

// 计算文档的层级深度
const getDocumentDepth = (docId) => {
  let depth = 1;
  let currentId = docId;
  
  // 递归查找父节点来计算深度
  const findParent = (nodes, targetId) => {
    for (const node of nodes) {
      if (node.id === targetId) {
        return node.parentId;
      }
      if (node.children && node.children.length > 0) {
        const result = findParent(node.children, targetId);
        if (result !== undefined) return result;
      }
    }
    return undefined;
  };
  
  while (currentId) {
    const parentId = findParent(props.chapters, currentId);
    if (parentId && parentId !== '0') {
      depth++;
      currentId = parentId;
    } else {
      break;
    }
  }
  
  return depth;
};

// 创建子文章
const createChildDocument = (parentChapter) => {
  if (!props.knowledgeBase) return;

  // 检查层级限制
  const parentDepth = getDocumentDepth(parentChapter.id);
  if (parentDepth >= MAX_DEPTH) {
    alert(`最多只能创建 ${MAX_DEPTH} 层嵌套文档`);
    return;
  }

  const newDocument = {
    title: '无标题文档',
    content: '',
    sort: getNextChapterOrder(parentChapter.id),
    parentId: parentChapter.id,
    knowledgeBaseId: props.knowledgeBase.id,
    isPrivate: false
  };

  // 确保父章节展开
  if (!isExpanded(parentChapter.id)) {
    toggleExpand(parentChapter.id);
  }

  emit('create-chapter', newDocument);
  hideChapterMenu();
};

// 获取下一个章节序号，可指定父级
const getNextChapterOrder = (parentId = '0') => {
  // 筛选出同一父级下的文章
  const sameParentDocuments = flatChapters.value.filter(ch => ch.parentId === parentId);

  if (sameParentDocuments.length === 0) return 1;

  const maxOrder = Math.max(...sameParentDocuments.map(ch => ch.sort || 0));
  return maxOrder + 1;
};

// 增加序号
const incrementOrder = () => {
  newChapter.value.sort = (newChapter.value.sort || 0) + 1;
};

// 减少序号
const decrementOrder = () => {
  if (newChapter.value.sort > 1) {
    newChapter.value.sort -= 1;
  }
};

// 表单验证
const validateForm = () => {
  formValid.value = !!newChapter.value.title &&
      newChapter.value.sort > 0;
};

// 处理点击外部关闭菜单
const handleClickOutside = (event) => {
  if (activeChapterMenu.value) {
    hideChapterMenu();
  }
  if (showDirMenu.value) {
    showDirMenu.value = false;
  }
};

// 切换目录三点菜单
const toggleDirMenu = (event) => {
  if (showDirMenu.value) {
    showDirMenu.value = false;
    return;
  }
  const btn = event.target.closest('button');
  const rect = btn ? btn.getBoundingClientRect() : event.target.getBoundingClientRect();
  dirMenuPosition.value = {
    top: `${rect.bottom + 4}px`,
    left: `${rect.left - 80}px`,
  };
  showDirMenu.value = true;
};

// 打开导入弹窗
const startImport = () => {
  showDirMenu.value = false;
  selectedImportFormat.value = 'md';
  showImportModal.value = true;
};

// 执行导入（支持多选批量导入）
const doImport = async () => {
  if (isImporting.value) return;
  isImporting.value = true;

  try {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const selected = await open({
      multiple: true,
      filters: [{ name: 'Markdown', extensions: ['md'] }]
    });

    if (!selected || (Array.isArray(selected) && selected.length === 0)) {
      isImporting.value = false;
      return;
    }

    showImportModal.value = false;

    const { readTextFile } = await import('@tauri-apps/plugin-fs');
    // 简单的 frontmatter 解析（用于导入外部 .md 文件）
    const parseImportedMarkdown = (content) => {
      const lines = content.split('\n');
      if (lines[0] !== '---') return { frontmatter: {}, markdown: content };
      const endIdx = lines.slice(1).findIndex(l => l === '---');
      if (endIdx === -1) return { frontmatter: {}, markdown: content };
      const fmLines = lines.slice(1, endIdx + 1);
      const fm = {};
      fmLines.forEach(l => { const [k, ...v] = l.split(':'); if (k) fm[k.trim()] = v.join(':').trim(); });
      return { frontmatter: fm, markdown: lines.slice(endIdx + 2).join('\n').trim() };
    };

    if (!props.knowledgeBase) return;

    // 统一转为数组处理
    const filePaths = Array.isArray(selected) ? selected : [selected];
    const documents = [];
    let failCount = 0;

    for (const filePath of filePaths) {
      try {
        const rawContent = await readTextFile(filePath);

        // 解析并剥离 frontmatter
        let markdownBody;
        let importedTitle;
        try {
          const parsed = parseImportedMarkdown(rawContent);
          markdownBody = parsed.markdown;
          importedTitle = parsed.frontmatter?.title || '';
        } catch (_e) {
          markdownBody = rawContent;
          importedTitle = '';
        }

        const fileName = filePath.split('/').pop() || filePath.split('\\').pop() || '导入文档';
        const title = importedTitle || fileName.replace(/\.md$/i, '') || '导入文档';

        documents.push({
          title,
          contentMd: markdownBody || rawContent,
          parentId: '0',
          knowledgeBaseId: props.knowledgeBase.id,
          isPrivate: false,
        });
      } catch (_err) {
        console.error('读取文件失败:', filePath, _err);
        failCount++;
      }
    }

    if (documents.length === 0) {
      errorMessage('导入失败，请重试');
      return;
    }

    // 一次性传给父组件，由父组件串行创建并激活最后一个
    emit('import-chapters', documents);

    if (failCount === 0) {
      successMessage(documents.length === 1 ? '导入成功' : `成功导入 ${documents.length} 个文档`);
    } else {
      successMessage(`成功导入 ${documents.length} 个，${failCount} 个读取失败`);
    }
  } catch (error) {
    console.error('导入失败:', error);
    errorMessage('导入失败，请重试');
  } finally {
    isImporting.value = false;
  }
};

// 设置全局事件监听
onMounted(() => {
  document.addEventListener('click', handleClickOutside);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside);
});

// 初始化验证
validateForm();

// 首页视图
const currentView = ref(props.currentView || 'contents');

// 监听props变化
watch(() => props.currentView, (newView) => {
  if (newView && newView !== currentView.value) {
    currentView.value = newView;
  }
}, { immediate: true });

const setView = (view) => {
  currentView.value = view;
  emit('view-changed', view);
};

// 查找文档的所有父级ID
const findParentIds = (documentId, documents) => {
  const parentIds = [];

  // 递归查找文档并返回其父级链
  const findDocumentAndParents = (docs, targetId, currentParents = []) => {
    for (const doc of docs) {
      if (doc.id === targetId) {
        // 找到了目标文档,返回父级链
        return currentParents;
      }

      if (doc.children && doc.children.length > 0) {
        // 在子级中继续查找,将当前文档ID加入父级链
        const result = findDocumentAndParents(doc.children, targetId, [...currentParents, doc.id]);
        if (result) {
          return result;
        }
      }
    }
    return null;
  };

  const result = findDocumentAndParents(documents, documentId);
  return result || [];
};

// 监听选中的文档ID变化,自动展开其所有父级
watch(() => props.selectedChapterId, (newSelectedId) => {
  if (!newSelectedId || !props.chapters || props.chapters.length === 0) return;

  // 查找该文档的所有父级ID
  const parentIds = findParentIds(newSelectedId, props.chapters);

  if (parentIds.length > 0) {
    // 展开所有父级
    const newExpandedItems = { ...expandedItems.value };
    parentIds.forEach(parentId => {
      newExpandedItems[parentId] = true;
    });
    expandedItems.value = newExpandedItems;
  }
}, { immediate: true });
</script>

<style scoped>
/* 表格容器 */
.table-of-contents {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: var(--color-bg-primary);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  position: relative;
  overflow: hidden;
}

.table-of-contents::after {
  content: '';
  position: absolute;
  top: 16px;
  bottom: 16px;
  right: 0;
  width: 1px;
  background-color: var(--color-border);
  pointer-events: none;
}



/* 导航区域 */
.nav-section {
  display: flex;
  flex-direction: column;
  padding: 0.75rem;
  gap: 0.25rem;
  position: relative;
}

.nav-section::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0.75rem;
  right: 0.75rem;
  height: 1px;
  background-color: var(--color-border);
}

.nav-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 0.75rem;
  cursor: pointer;
  transition: all 0.2s;
  color: var(--color-text-secondary);
  font-size: 0.875rem;
  border-radius: 0.5rem;
  font-weight: 500;
  position: relative;
  background-color: transparent;
}

.nav-item:hover {
  background-color: var(--color-bg-active);
}

.nav-item.active {
  background-color: var(--color-bg-active);
}

.nav-item-left {
  display: flex;
  align-items: center;
}

.nav-icon {
  width: 1rem;
  height: 1rem;
  margin-right: 0.5rem;
}

/* 导航操作按钮组 */
.nav-actions {
  display: flex;
  align-items: center;
  gap: 2px;
  opacity: 0;
  transition: opacity 0.2s;
  margin-left: auto;
}

.nav-item:hover .nav-actions {
  opacity: 1;
}

.nav-action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  background: none;
  border: none;
  cursor: pointer;
  color: var(--color-text-secondary);
  border-radius: 0.25rem;
  transition: all 0.2s;
}

.nav-action-btn:hover {
  background-color: var(--color-bg-tertiary);
  color: var(--color-text-primary);
}

.nav-add-icon {
  width: 1rem;
  height: 1rem;
}

/* 目录三点下拉菜单 */
.dir-menu {
  position: fixed;
  background-color: var(--color-bg-primary);
  border-radius: 0.5rem;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  border: 1px solid var(--color-border);
  min-width: 9rem;
  z-index: 200;
  overflow: hidden;
  animation: fadeIn 0.15s ease-out;
  padding: 4px;
}

/* 内容区域 */
.toc-content {
  flex: 1;
  overflow-y: auto;
  padding: 0;
  background-color: var(--color-bg-primary);
  min-height: 0;
}

.toc-list {
  padding: 0.75rem;
  position: relative;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  text-align: center;
  color: var(--color-text-tertiary);
  height: 50%; /* 占据一定高度使其垂直居中 */
  flex: 1;
}

.empty-icon-wrapper {
  width: 64px;
  height: 64px;
  background-color: var(--color-bg-secondary);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 24px;
  transition: transform 0.3s ease;
}

.empty-state:hover .empty-icon-wrapper {
  transform: scale(1.05);
}

.empty-icon {
  width: 32px;
  height: 32px;
  color: var(--color-text-secondary);
  opacity: 0.8;
}

.empty-text {
  font-size: 0.95rem;
  color: var(--color-text-secondary);
}

.empty-title {
  font-size: 1rem;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: 8px;
}

.empty-icon-wrapper.emotional {
  background-color: transparent;
  width: auto;
  height: auto;
  margin-bottom: 16px;
}

.empty-icon-wrapper.emotional .empty-icon {
  width: 48px;
  height: 48px;
  color: var(--color-lian-ji); /* 使用强调色或更活泼的颜色 */
  opacity: 0.6;
}

.empty-title.kaomoji {
  font-size: 1.5rem; /* 更大的颜文字 */
  font-family: "Arial", sans-serif; /* 确保颜文字显示正常 */
  margin-bottom: 12px;
  color: var(--color-text-secondary);
  font-weight: normal;
}

.empty-sub-desc {
  font-size: 0.8rem;
  color: var(--color-text-tertiary);
  margin-top: 4px;
}

.inline-icon {
  width: 14px;
  height: 14px;
  background-color: var(--color-bg-secondary);
  padding: 2px;
  border-radius: 2px;
  display: inline-block;
}

/* 加载状态 */
.loading-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 2rem;
  color: var(--color-text-tertiary);
  height: 100%;
}

.spinner {
  width: 2.5rem;
  height: 2.5rem;
  border: 3px solid rgba(99, 102, 241, 0.2);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 1rem;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 菜单 */
.chapter-menu {
  position: fixed;
  background-color: var(--color-bg-primary);
  border-radius: 0.5rem;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  border: 1px solid var(--color-border);
  min-width: 10rem;
  z-index: 100;
  overflow: hidden;
  animation: fadeIn 0.15s ease-out;
  padding: 4px;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 0.5rem 0.75rem;
  cursor: pointer;
  transition: all 0.2s;
  color: var(--color-text-primary);
  font-size: 0.875rem;
  border-radius: 4px;
  margin-bottom: 2px;
}

.menu-item:hover {
  background-color: var(--color-bg-secondary);
}

.menu-icon {
  width: 1rem;
  height: 1rem;
  margin-right: 0.5rem;
  color: var(--color-text-secondary);
  stroke-width: 1.5px;
}

.menu-item.delete {
  color: var(--color-error);
}

.menu-item.delete .menu-icon {
  color: var(--color-error);
}

.menu-item.delete:hover {
  background-color: var(--color-bg-error);
}

.menu-divider {
  height: 1px;
  background-color: var(--color-divider);
  margin: 0.25rem 0;
}

/* 模态框 */
.modal-overlay {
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

.modal-content {
  background-color: var(--color-bg-primary);
  border-radius: 0.75rem;
  width: 90%;
  max-width: 28rem;
  padding: 1.5rem;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  animation: slideUp 0.2s ease-out;
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.modal-title {
  font-size: 1.25rem;
  font-weight: 600;
  margin: 0 0 1.5rem 0;
  color: var(--color-text-primary);
}

.form-group {
  margin-bottom: 1.25rem;
}

.form-label {
  display: block;
  font-size: 0.938rem;
  font-weight: 500;
  margin-bottom: 0.5rem;
  color: var(--color-text-secondary);
}

.form-input, .form-textarea {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.375rem;
  font-size: 0.938rem;
  outline: none;
  transition: all 0.2s;
}

.form-input:focus, .form-textarea:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.2);
}

.form-textarea {
  min-height: 5rem;
  resize: vertical;
  font-family: inherit;
}

.order-input-group {
  display: flex;
  align-items: center;
}

.order-input {
  flex: 1;
  text-align: center;
  padding: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0;
  font-size: 0.938rem;
  outline: none;
  transition: all 0.2s;
}

.order-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  background-color: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  cursor: pointer;
  transition: all 0.2s;
}

.order-button:first-child {
  border-radius: 0.375rem 0 0 0.375rem;
  border-right: none;
}

.order-button:last-child {
  border-radius: 0 0.375rem 0.375rem 0;
  border-left: none;
}

.order-button:hover:not(:disabled) {
  background-color: var(--color-bg-tertiary);
}

.order-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.order-icon {
  width: 1rem;
  height: 1rem;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 1.5rem;
}

.button {
  padding: 0.625rem 1.25rem;
  border-radius: 0.375rem;
  font-size: 0.938rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.button.primary {
  background-color: var(--color-primary);
  color: white;
  border: none;
}

.button.primary:hover:not(:disabled) {
  background-color: var(--color-primary);
}

.button.secondary {
  background-color: transparent;
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
}

.button.secondary:hover {
  background-color: var(--color-bg-secondary);
}

.button.delete {
  background-color: #EF4444;
  color: white;
  border: none;
}

.button.delete:hover {
  background-color: #DC2626;
}

.delete-modal {
  max-width: 24rem;
}

.delete-message {
  color: var(--color-text-secondary);
  margin-bottom: 1rem;
  line-height: 1.6;
}

/* 移除输入框上下箭头 */
input[type=number]::-webkit-inner-spin-button,
input[type=number]::-webkit-outer-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .modal-content {
    width: 95%;
    padding: 16px;
  }
}

/* 被拖动的项目透明度效果已通过内联样式设置 */

/* 导入弹窗 */
.import-modal {
  max-width: 22rem;
}

.import-desc {
  font-size: 0.875rem;
  color: var(--color-text-secondary);
  margin-bottom: 1.25rem;
}

.format-options {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.format-option {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  border: 1.5px solid var(--color-border);
  border-radius: 0.5rem;
  cursor: pointer;
  transition: all 0.2s;
}

.format-option:hover {
  border-color: var(--color-primary);
  background-color: var(--color-bg-secondary);
}

.format-option.active {
  border-color: var(--color-primary);
  background-color: color-mix(in srgb, var(--color-primary) 8%, transparent);
}

.format-badge {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 0.375rem;
  background-color: var(--color-primary);
  color: white;
  font-size: 0.75rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.format-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.format-name {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-text-primary);
}

.format-desc {
  font-size: 0.75rem;
  color: var(--color-text-tertiary);
}

.format-check {
  width: 1.125rem;
  height: 1.125rem;
  color: var(--color-primary);
  flex-shrink: 0;
}
</style>

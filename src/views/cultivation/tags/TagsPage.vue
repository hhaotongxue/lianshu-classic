<template>
  <div class="tags-page" :class="{ 'dark-theme': isDarkTheme }">
    <div class="tags-container">
      <!-- 左侧标签列表 -->
      <div class="tags-sidebar">
        <!-- 标签分类 Tab -->
        <div class="module-tabs">
          <button 
            v-for="tab in moduleTabs" 
            :key="tab.value"
            class="module-tab-btn"
            :class="{ active: activeModule === tab.value }"
            @click="activeModule = tab.value"
          >
            {{ tab.name }}
          </button>
        </div>

        <!-- 搜索添加栏 -->
        <div class="sidebar-header">
          <div class="search-box">
            <Search :size="16" class="search-icon" />
            <input
              v-model="searchQuery"
              type="text"
              placeholder="搜索标签..."
              class="search-input"
            />
          </div>
          <button class="add-tag-btn" @click="showTagModal = true" title="新建标签">
            <Plus :size="18" />
          </button>
        </div>

        <!-- 标签列表 -->
        <div class="tags-list">
          <div
            v-for="tag in filteredTags"
            :key="tag.id"
            class="tag-item"
            :class="{ active: currentTag?.id === tag.id }"
            @click="selectTag(tag)"
          >
            <div class="tag-content">
              <TagIcon 
                :size="16" 
                class="tag-icon-small" 
                :style="{ color: getTagDisplayColor(tag.color) }" 
              />
              <span class="tag-name">{{ tag.name }}</span>
            </div>
            
            <!-- 数量 -->
            <span class="tag-count" v-if="tagContentCounts[tag.id]">{{ tagContentCounts[tag.id] }}</span>

            <!-- 更多操作 -->
            <div class="tag-item-actions" @click.stop>
               <button class="tag-action-btn" @click.stop="openTagMenu(tag, $event)">
                 <MoreHorizontal :size="16" />
               </button>
            </div>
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

          <div v-if="filteredTags.length === 0" class="empty-tags">
             <span v-if="searchQuery">未找到相关标签</span>
             <span v-else>暂无标签，点击 + 新建</span>
          </div>
        </div>
      </div>

      <!-- 右侧内容区域 -->
      <main class="tags-content">
        <template v-if="currentTag">
          <!-- 头部信息 -->
          <div class="content-header">
            <div class="header-left">
              <h2 class="current-tag-title">
                <TagIcon :size="20" class="tag-icon-large" :style="{ color: getTagDisplayColor(currentTag.color) }" />
                {{ currentTag.name }}
              </h2>
              <span class="item-count">{{ totalItemCount }} 项内容</span>
            </div>
          </div>

          <!-- 内容列表 -->
          <div class="content-list-wrapper" v-if="!loading">
            <div v-if="hasContent" class="content-list">
              <!-- 闪念列表 -->
              <template v-if="tagContent.flashList && tagContent.flashList.length > 0">
                <div v-if="activeModule === 'GLOBAL'" class="content-section-title">
                  <Lightbulb :size="16" />
                  <span>闪念 ({{ tagContent.flashList.length }})</span>
                </div>
                  <FlashItemCard
                    v-for="item in tagContent.flashList"
                    :key="'flash-' + item.id"
                    :flash="enrichFlashWithTags(item)"
                    :is-editing="editingFlashId === item.id"
                    @start-edit="startEditing(item)"
                    @cancel-edit="cancelEditing"
                    @save="handleSaveFromCard"
                    @delete="handleDeleteFlashItem"
                    @toggle-done="toggleDone(item)"
                    @toggle-pin="togglePin"
                  />
              </template>

              <!-- 知识库列表 -->
              <template v-if="tagContent.knowledgeBaseList && tagContent.knowledgeBaseList.length > 0">
                <div v-if="activeModule === 'GLOBAL'" class="content-section-title">
                  <BookOpen :size="16" />
                  <span>知识库 ({{ tagContent.knowledgeBaseList.length }})</span>
                </div>
                <div
                  v-for="knowledgeBase in tagContent.knowledgeBaseList"
                  :key="'knowledgeBase-' + knowledgeBase.id"
                  class="item-card book-card clickable"
                  @dblclick="goToKnowledgeBase(knowledgeBase.id)"
                >
                  <div class="card-header">
                    <div class="card-meta">
                      <span class="meta-time">{{ formatTime(knowledgeBase.createTime) }}</span>
                    </div>
                  </div>
                  <div class="card-body">
                    <h3 class="book-title">{{ knowledgeBase.name }}</h3>
                    <p class="book-description" v-if="knowledgeBase.description">{{ knowledgeBase.description }}</p>
                    <div v-if="knowledgeBase.tagIds && knowledgeBase.tagIds.length > 0" class="item-tags">
                      <TagChip v-for="tagId in knowledgeBase.tagIds" :key="tagId" :tag="getTagById(tagId)" />
                    </div>
                  </div>
                </div>
              </template>

              <!-- 文档列表 -->
              <template v-if="tagContent.documentList && tagContent.documentList.length > 0">
                <div v-if="activeModule === 'GLOBAL'" class="content-section-title">
                  <FileText :size="16" />
                  <span>文档 ({{ tagContent.documentList.length }})</span>
                </div>
                <div
                  v-for="doc in tagContent.documentList"
                  :key="'doc-' + doc.id"
                  class="item-card clickable"
                  @dblclick="goToDocument(doc.id, doc.knowledgeBaseId)"
                >
                  <div class="card-header">
                    <div class="card-meta">
                      <span class="meta-time">{{ formatTime(doc.createTime) }}</span>
                    </div>
                  </div>
                  <div class="card-body">
                    <h3 class="doc-title">{{ doc.title }}</h3>
                    <div v-if="doc.tagIds && doc.tagIds.length > 0" class="item-tags">
                      <TagChip v-for="tagId in doc.tagIds" :key="tagId" :tag="getTagById(tagId)" />
                    </div>
                  </div>
                </div>
              </template>

              <!-- 素材文件列表 -->
              <template v-if="tagContent.materialFileList && tagContent.materialFileList.length > 0">
                <div v-if="activeModule === 'GLOBAL'" class="content-section-title">
                  <ImageIcon :size="16" />
                  <span>素材 ({{ tagContent.materialFileList.length }})</span>
                </div>
                <div class="material-grid">
                  <div
                    v-for="file in tagContent.materialFileList"
                    :key="file.id"
                    class="material-thumb"
                    :style="getMaterialStyle(file)"
                    @dblclick="previewMaterial(file)"
                  >
                    <img
                      v-if="file.file_type === 'images'"
                      :src="getFileSrc(file.file_path)"
                      :alt="file.file_name"
                      @load="onMaterialImageLoad($event, file)"
                    />
                    <video
                      v-else-if="file.file_type === 'videos'"
                      :src="getFileSrc(file.file_path)"
                      preload="metadata"
                      muted
                      loop
                      class="material-thumb-video"
                      @loadedmetadata="onMaterialVideoLoad($event, file)"
                      @mouseenter="(e) => (e.target as HTMLVideoElement).play()"
                      @mouseleave="(e) => { const v = e.target as HTMLVideoElement; v.pause(); v.currentTime = 0.5; }"
                    />
                    <div v-else class="material-thumb-file">
                      <FileText :size="24" />
                      <span>{{ file.file_name }}</span>
                    </div>
                    <div class="material-thumb-overlay">
                      <span class="material-thumb-name">{{ file.file_name }}</span>
                    </div>
                  </div>
                </div>
              </template>
            </div>

            <div v-else class="empty-content">
              <div class="empty-icon-wrapper">
                <TagIcon :size="48" />
              </div>
              <p>该标签下暂无内容</p>
            </div>
          </div>

          <div v-if="loading" class="loading-state">
            加载中...
          </div>
        </template>

        <div v-else class="no-selection">
           <TagIcon :size="64" class="watermark-icon" />
           <p>选择一个标签查看内容</p>
        </div>
      </main>
    </div>

    <!-- 素材放大预览 -->
    <div v-if="previewingMaterial" class="preview-overlay" @click="previewingMaterial = null">
      <div class="preview-container" @click.stop>
        <img
          v-if="previewingMaterial.file_type === 'images'"
          :src="getFileSrc(previewingMaterial.file_path)"
          :alt="previewingMaterial.file_name"
        />
        <video
          v-else-if="previewingMaterial.file_type === 'videos'"
          :src="getFileSrc(previewingMaterial.file_path)"
          controls
          autoplay
        />
        <button class="preview-close" @click="previewingMaterial = null">
          <X :size="20" />
        </button>
      </div>
    </div>

    <!-- 新建/编辑标签 Modal -->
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
              v-model="tagNameForm"
              type="text"
              placeholder="输入标签名称..."
              class="tag-name-input"
              @keyup.enter="handleSaveTag"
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
import { ref, reactive, computed, onMounted, watch, nextTick, inject, type Ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import {

  Search,
  Plus,
  Trash2,
  Tag as TagIcon,
  FileText,
  BookOpen,
  X,
  MoreHorizontal,
  PenLine,
  Lightbulb,
  Book,
  Image as ImageIcon
} from 'lucide-vue-next';
import { useGlobalTags, type Tag } from '@/core/composables/useGlobalTags';
import { getTagContentAPI } from '@/api/trajectory/tag/tagApi';
import type { TagContent } from '@/api/trajectory/tag/tagData';
import { ModuleType } from '@/core/enums/common/ModuleType';
import {
  saveFlashAPI,
  saveFlashDoneAPI,
  deleteFlashAPI
} from '@/api/trajectory/flash/flashApi';
import type { Flash } from '@/api/trajectory/flash/flashData';
import FlashItemCard from '@/views/cultivation/flash/components/FlashItemCard.vue';
import TagChip from '@/core/components/common/TagChip.vue';
import { uploadDocumentFile } from '@/api/admin/oss/ossAPI.ts';
import { successMessage, errorMessage } from '@/core/utils/messageUtils';
import { confirmDanger } from '@/core/utils/confirmUtils';

import { convertFileSrc } from '@tauri-apps/api/core';

// 注入主题状态
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));

// 路由
const router = useRouter();
const route = useRoute();

// === 标签管理 ===
const activeModule = ref('GLOBAL');
const moduleTabs = [
  { value: ModuleType.GLOBAL.value, name: ModuleType.GLOBAL.name },
  { value: ModuleType.MATERIAL.value, name: ModuleType.MATERIAL.name },
  { value: ModuleType.FLASH.value, name: ModuleType.FLASH.name },
  { value: ModuleType.KNOWLEDGE_BASE.value, name: ModuleType.KNOWLEDGE_BASE.name }
];

const stores = {
  GLOBAL: useGlobalTags('GLOBAL'),
  MATERIAL: useGlobalTags('MATERIAL'),
  FLASH: useGlobalTags('FLASH'),
  KNOWLEDGE_BASE: useGlobalTags('KNOWLEDGE_BASE')
};

const currentStore = computed(() => stores[activeModule.value as keyof typeof stores] || stores.GLOBAL);
const availableTags = computed(() => currentStore.value.tags.value || []);
const createTag = (name: string) => currentStore.value.createTag(name);
const deleteTag = (id: string) => currentStore.value.deleteTag(id);
const updateTag = (id: string, params: Partial<Tag>) => currentStore.value.updateTag(id, params);

// 用于 tagId → Tag 对象查找：合并当前模块 + 全局（去重），确保跨类型也能找到
const allAvailableTags = computed(() => {
  const globalTags = stores.GLOBAL.tags.value || [];
  const moduleTags = availableTags.value;
  const merged = [...moduleTags, ...globalTags];
  const seen = new Set<string>();
  return merged.filter(t => {
    if (seen.has(t.id)) return false;
    seen.add(t.id);
    return true;
  });
});

const searchQuery = ref('');
const currentTag = ref<Tag | null>(null);

// 预定义颜色
// 预定义颜色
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

// 菜单状态
const contextMenuTag = ref<Tag | null>(null);
const contextMenuPosition = ref({ top: '0px', left: '0px' });

// 获取标签显示颜色：统一用 HEX，兼容旧的颜色名
const getTagDisplayColor = (color: string | undefined) => {
  if (!color) return 'var(--color-text-secondary)';
  if (color.startsWith('#')) return color;
  // 兼容旧数据：颜色名 → HEX
  const colorConfig = colorBlockColors.find(c => c.name === color);
  return colorConfig ? colorConfig.bg : 'var(--color-text-secondary)';
};

// Modal 状态
const showTagModal = ref(false);
const isEditMode = ref(false);
const tagNameForm = ref('');
const selectedColor = ref('#3B82F6');
const editingTagId = ref<string | null>(null);
const tagNameInput = ref<HTMLInputElement | null>(null);

// 过滤标签列表
const filteredTags = computed(() => {
  if (!searchQuery.value) return availableTags.value;
  return availableTags.value.filter(t =>
    t.name.toLowerCase().includes(searchQuery.value.toLowerCase())
  );
});

// 标签内容数量统计
const tagContentCounts = ref<Record<string, number>>({});

// 选择标签
const selectTag = async (tag: Tag) => {
  currentTag.value = tag;
  await loadTagContent(tag.id);
};

// 监听 modal 显示，自动聚焦输入框
watch(showTagModal, async (val) => {
  if (val) {
    await nextTick();
    tagNameInput.value?.focus();
  }
});

// 打开菜单
const openTagMenu = (tag: Tag, event: MouseEvent) => {
  contextMenuTag.value = tag;
  const rect = (event.target as HTMLElement).getBoundingClientRect();
  contextMenuPosition.value = {
    top: `${rect.bottom + 5}px`, // 稍微向下偏移
    left: `${rect.left}px`
  };
};

// 关闭菜单
const closeContextMenu = () => {
  contextMenuTag.value = null;
};

// 打开编辑
const handleEditTag = (tag: Tag) => {
  isEditMode.value = true;
  editingTagId.value = tag.id;
  tagNameForm.value = tag.name;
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
};

// 关闭 Modal
const closeTagModal = () => {
  showTagModal.value = false;
  // 重置状态
  setTimeout(() => {
    isEditMode.value = false;
    tagNameForm.value = '';
    selectedColor.value = '#3B82F6';
    editingTagId.value = null;
  }, 200); 
};

// 保存标签 (新建或更新)
const handleSaveTag = async () => {
  if (!tagNameForm.value || !tagNameForm.value.trim()) return;
  
  const name = tagNameForm.value.trim();
  const color = selectedColor.value; // 存储 HEX 值

  if (isEditMode.value && editingTagId.value) {
    // 更新
    await updateTag(editingTagId.value, { name, color });
    successMessage('标签已更新');
    
    // 如果当前选中的就是这个标签，更新其显示
    if (currentTag.value?.id === editingTagId.value) {
        currentTag.value = { ...currentTag.value, name, color };
    }
  } else {
    // 新建
    const newTag = await createTag(name);
    if (newTag) {
        await updateTag(newTag.id, { color });
        newTag.color = color;
        selectTag(newTag);
    }
  }
  
  closeTagModal();
};

// 删除标签
const handleDeleteTag = async (tag: Tag) => {
  const contentCount = tagContentCounts.value[tag.id] || 0;
  const msg = contentCount > 0
    ? `标签 #${tag.name} 下有 ${contentCount} 项关联内容，删除后关联关系将一并清除，内容本身不受影响。确定删除？`
    : `确定要删除标签 #${tag.name} 吗？删除后无法恢复。`;

  const confirmed = await confirmDanger(msg, '确认删除');

  if (confirmed) {
    await deleteTag(tag.id);
    if (currentTag.value?.id === tag.id) {
      currentTag.value = null;
    }
    successMessage('标签已删除');
  }
};

// === 内容管理 ===
const tagContent = ref<TagContent>({
  tag: {} as Tag,
  flashList: [],
  knowledgeBaseList: [],
  documentList: [],
  materialFileList: []
});
const loading = ref(false);

const loadTagContent = async (tagId: string) => {
  try {
    loading.value = true;
    console.log('[TagsPage] loadTagContent - tagId:', tagId);
    const res = await getTagContentAPI(tagId);
    console.log('[TagsPage] loadTagContent - response:', res);
    if (res.code === 200) {
      tagContent.value = res.data;
      const count = (res.data.flashList?.length || 0) +
                    (res.data.knowledgeBaseList?.length || 0) +
                    (res.data.documentList?.length || 0) +
                    (res.data.materialFileList?.length || 0);
      tagContentCounts.value[tagId] = count;
    }
  } catch (error) {
    console.error('加载内容失败:', error);
    errorMessage('加载标签内容失败');
  } finally {
    loading.value = false;
  }
};

// 计算总内容数量
const totalItemCount = computed(() => {
  return (tagContent.value.flashList?.length || 0) +
         (tagContent.value.knowledgeBaseList?.length || 0) +
         (tagContent.value.documentList?.length || 0) +
         (tagContent.value.materialFileList?.length || 0);
});

// 是否有内容
const hasContent = computed(() => totalItemCount.value > 0);

// 格式化时间
const formatTime = (timeStr: string | undefined): string => {
  if (!timeStr) return '';
  const date = new Date(timeStr);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

// === 闪念交互逻辑 (从 FlashHome.vue 移植) ===
// === 闪念交互逻辑 (复用 FlashItemCard 组件) ===
const editingFlashId = ref<string | null>(null);

const startEditing = (flash: Flash) => {
  editingFlashId.value = flash.id;
};

const cancelEditing = () => {
  editingFlashId.value = null;
};

const handleSaveFromCard = async ({ flash, content, contentJson, tags }: { flash: Flash; content: string; contentJson: string; tags: Tag[] }) => {
  try {
    const tagIds = tags.map(t => t.id);

    await saveFlashAPI({
      id: flash.id,
      content: content,
      contentJson: contentJson,
      flashType: flash.flashType,
      todoDate: flash.todoDate,
      done: flash.done,
      tagIds, 
    });

    successMessage('保存成功');
    cancelEditing();
    // 重新加载当前 Tag 内容
    if (currentTag.value) {
      await loadTagContent(currentTag.value.id);
    }
  } catch (error) {
    console.error('保存失败:', error);
    errorMessage('保存失败');
  }
};

const toggleDone = async (flash: Flash) => {
  try {
    // 乐观更新
    flash.done = !flash.done;
    
    const res = await saveFlashDoneAPI({
      id: flash.id,
      done: flash.done
    });

    if (res.code === 200) {
      successMessage(flash.done ? '已完成' : '已恢复');
    } else {
      // 失败回滚
      flash.done = !flash.done;
      errorMessage('操作失败');
    }
  } catch (error) {
    console.error('切换状态失败:', error);
    flash.done = !flash.done;
    errorMessage('操作失败');
  }
};

const togglePin = async (flash: Flash) => {
  try {
    await saveFlashAPI({ id: flash.id!, pinned: !flash.pinned });
    flash.pinned = !flash.pinned;
    successMessage(flash.pinned ? '已置顶' : '已取消置顶');
    // 注意：Menu 状态现在由组件内部管理，不需要在这里关闭
  } catch (error) {
    console.error('操作失败:', error);
    errorMessage('操作失败');
  }
};

const handleDeleteFlashItem = async (flash: Flash) => {
  const confirmed = await confirmDanger('删除后无法恢复，确定要删除这条闪念吗？');
  if (!confirmed) return;

  try {
    await deleteFlashAPI(flash.id);
    successMessage('删除成功');
    // 从列表中移除
    if (tagContent.value.flashList) {
      tagContent.value.flashList = tagContent.value.flashList.filter(f => f.id !== flash.id);
    }
  } catch (e) {
    console.error('删除失败:', e);
    errorMessage('删除失败');
  }
};

// 跳转到知识库详情
const goToKnowledgeBase = (knowledgeBaseId: string | undefined) => {
  if (!knowledgeBaseId) return;
  router.push(`/cultivation/knowledge-base/${knowledgeBaseId}`);
};

// 跳转到文档详情（文档在知识库中，需要跳转到对应知识库）
const goToDocument = (documentId: string | undefined, knowledgeBaseId: string | undefined) => {
  if (!knowledgeBaseId) return;
  // 跳转到知识库，文档ID可以作为查询参数传递
  router.push(`/cultivation/knowledge-base/${knowledgeBaseId}?documentId=${documentId}`);
};

// 根据标签ID获取标签对象
const getTagById = (tagId: string): Tag => {
  const tag = allAvailableTags.value.find(t => t.id === tagId);
  return tag || { id: tagId, name: '未知标签', color: 'gray' };
};

// 根据标签ID获取标签名称
const getTagName = (tagId: string): string => {
  const tag = allAvailableTags.value.find(t => t.id === tagId);
  return tag?.name || '';
};

// 根据标签ID获取标签颜色
const getTagColor = (tagId: string, opacity: number = 1): string => {
  const tag = allAvailableTags.value.find(t => t.id === tagId);
  if (!tag?.color) return `rgba(156, 163, 175, ${opacity})`;

  // 统一用 HEX，兼容旧颜色名
  let hex = tag.color;
  if (!hex.startsWith('#')) {
    const colorConfig = colorBlockColors.find(c => c.name === hex);
    hex = colorConfig ? colorConfig.bg : '';
  }
  if (!hex) return `rgba(156, 163, 175, ${opacity})`;

  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
};

// 将 Flash 的 tagIds 转换为 Tag 对象数组
const enrichFlashWithTags = (flash: Flash) => {
  if (!flash.tagIds || flash.tagIds.length === 0) {
    return { ...flash, tags: [] };
  }

  const tags = flash.tagIds
    .map(tagId => allAvailableTags.value.find(t => t.id === tagId))
    .filter(tag => tag !== undefined) as Tag[];

  return { ...flash, tags };
};

const getFileSrc = (path: string) => convertFileSrc(path);

// 素材按比例展示
const MATERIAL_ROW_HEIGHT = 120;
const MATERIAL_MAX_WIDTH = 300;
const materialDimensions = reactive<Record<string, { width: number; height: number }>>({});

const onMaterialImageLoad = (e: Event, file: any) => {
  const img = e.target as HTMLImageElement;
  if (img.naturalWidth && img.naturalHeight) {
    materialDimensions[file.id] = { width: img.naturalWidth, height: img.naturalHeight };
  }
};

const onMaterialVideoLoad = (e: Event, file: any) => {
  const video = e.target as HTMLVideoElement;
  if (video.videoWidth && video.videoHeight) {
    materialDimensions[file.id] = { width: video.videoWidth, height: video.videoHeight };
  }
  video.currentTime = 0.5;
};

const getMaterialStyle = (file: any) => {
  const dims = materialDimensions[file.id];
  if (dims) {
    const width = Math.min(
      Math.round(MATERIAL_ROW_HEIGHT * (dims.width / dims.height)),
      MATERIAL_MAX_WIDTH
    );
    return { width: `${width}px`, height: `${MATERIAL_ROW_HEIGHT}px` };
  }
  return { width: `${MATERIAL_ROW_HEIGHT}px`, height: `${MATERIAL_ROW_HEIGHT}px` };
};

// 素材放大预览
const previewingMaterial = ref<any>(null);
const previewMaterial = (file: any) => {
  if (file.file_type === 'images' || file.file_type === 'videos') previewingMaterial.value = file;
};

// 跳转到标签页面并选中该标签
const goToTag = (tagId: string) => {
  router.push(`/cultivation/tags?tagId=${tagId}`);
};

// 自定义图片上传器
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

// 图片上传配置
const imageConfig = computed(() => {
  return {
    uploader: customImageUploader,
    maxSize: 30, // 30MB
    acceptTypes: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    onError: errorMessage
  };
});

onMounted(async () => {
  // 预加载所有标签的内容数量统计
  await loadAllTagCounts();

  // 检查路由参数，如果有 tagId 则自动选中该标签
  const tagId = route.query.tagId as string;
  if (tagId) {
    const tag = availableTags.value.find(t => t.id === tagId);
    if (tag) {
      await selectTag(tag);
    }
  }
});

// 预加载所有标签的内容数量
const loadAllTagCounts = async () => {
  for (const tag of availableTags.value) {
    if (tag.id) {
      try {
        const res = await getTagContentAPI(tag.id);
        if (res.code === 200) {
          const count = (res.data.flashList?.length || 0) +
                        (res.data.knowledgeBaseList?.length || 0) +
                        (res.data.documentList?.length || 0) +
                        (res.data.materialFileList?.length || 0);
          tagContentCounts.value[tag.id] = count;
        }
      } catch (error) {
        console.error(`Failed to load count for tag ${tag.id}:`, error);
      }
    }
  }
};

// 当切换模块时，重置当前选中的标签
watch(activeModule, async () => {
  currentTag.value = null;
  await loadAllTagCounts();
});

// 监听标签数据变化，如果当前选中的标签被删除了，重置选择
watch(availableTags, async (newTags, oldTags) => {
   if (currentTag.value && !newTags.find(t => t.id === currentTag.value!.id)) {
     currentTag.value = null;
   }

   // 如果标签列表发生变化（新增或删除），重新加载数量统计
   if (newTags.length !== oldTags?.length) {
     await loadAllTagCounts();
   }
}, { deep: true });

// 监听路由变化，支持从其他页面跳转过来并选中标签
watch(() => route.query.tagId, async (tagId) => {
  if (tagId && typeof tagId === 'string') {
    const tag = availableTags.value.find(t => t.id === tagId);
    if (tag) {
      await selectTag(tag);
    }
  }
});

</script>

<style scoped>
/* 保持原有样式，添加新样式 */
.tags-page {
  width: 100%;
  height: 100vh;
  background: var(--color-bg-page);
  display: flex;
  justify-content: center;
  overflow: hidden;
}

.tags-container {
  width: 100%;
  max-width: 1200px;
  height: 100%;
  display: flex;
  background: var(--color-bg-page);
}

/* 左侧边栏 */
.tags-sidebar {
  width: 280px;
  height: 100%;
  border-right: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  background: transparent;
}

.module-tabs {
  display: flex;
  padding: 16px 16px 0;
  gap: 8px;
  flex-wrap: wrap;
}

.module-tab-btn {
  padding: 6px 10px;
  background: transparent;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s;
}

.module-tab-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.module-tab-btn.active {
  background: var(--color-bg-secondary);
  color: var(--color-primary);
  font-weight: 500;
}

.sidebar-header {
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.search-box {
  flex: 1;
  display: flex;
  align-items: center;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  padding: 6px 10px;
  transition: all 0.2s;
}

.search-box:focus-within {
  border-color: #3b82f6;
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.1);
}

.search-icon {
  color: var(--color-text-tertiary);
  margin-right: 6px;
}

.search-input {
  border: none;
  background: transparent;
  outline: none;
  width: 100%;
  font-size: 14px;
  color: var(--color-text-primary);
}

.add-tag-btn {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  cursor: pointer;
  color: var(--color-text-secondary);
  transition: all 0.2s;
}

.add-tag-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.tags-list {
  flex: 1;
  overflow-y: auto;
  padding: 4px 0;
  display: flex;
  flex-direction: column;
  gap: 0; /* Sidebar uses margin on item instead of gap */
}

.tag-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 12px;
  margin: 1px 8px; /* Match sidebar margin */
  border-radius: var(--radius-md, 6px); /* Use variable if available or fallback */
  cursor: pointer;
  transition: all 0.2s ease;
  color: var(--color-text-secondary);
  position: relative;
}

.tag-item:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.tag-item.active {
  background: var(--color-bg-active);
  color: var(--color-text-primary);
  font-weight: 500;
}

.tag-content {
  display: flex;
  align-items: center;
  gap: 12px; /* Match sidebar gap */
  flex: 1;
  overflow: hidden;
}

.tag-icon-small {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.tag-name {
  font-size: 14px; /* Ensure 14px matches sidebar */
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tag-count {
  font-size: 12px;
  color: var(--color-text-tertiary);
  margin-right: 4px;
}

.tag-item-actions {
  opacity: 0;
  transition: opacity 0.2s;
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  padding-right: 4px;
  flex-shrink: 0;
  z-index: 10;
}

.tag-item:hover .tag-item-actions,
.tag-item.active .tag-item-actions {
  opacity: 1;
}

.tag-action-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  transition: all 0.2s;
}

.tag-action-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.empty-tags {
  padding: 24px;
  text-align: center;
  color: var(--color-text-tertiary);
  font-size: 13px;
}

/* 菜单 UI */
.context-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 999;
  background: transparent;
}

.context-menu {
  position: fixed;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  padding: 4px;
  min-width: 120px;
  z-index: 1000;
  display: flex;
  flex-direction: column;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  cursor: pointer;
  border-radius: 4px;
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
  background: #fee2e2;
}

/* 右侧内容 */
.tags-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: transparent;
  overflow: hidden;
}

.no-selection {
  flex: 1;
  display: flex;
  flex-direction: column;
  items-center: center;
  justify-content: center;
  align-items: center;
  color: var(--color-text-tertiary);
  gap: 16px;
}

.watermark-icon {
  opacity: 0.2;
}

.content-header {
  padding: 14px 32px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.current-tag-title {
  font-size: 24px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
  display: flex;
  align-items: center;
  gap: 4px;
}

.current-tag-title .tag-icon-large {
  color: var(--color-text-tertiary);
  margin-right: 4px;
}

.item-count {
  font-size: 14px;
  color: var(--color-text-tertiary);
  margin-top: 6px;
}

.content-list-wrapper {
  flex: 1;
  overflow-y: auto;
  padding: 24px 32px;
  background: transparent;
}

.content-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 800px;
  margin: 0 auto;
}

.item-card {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 16px;
  transition: all 0.2s;
}

.item-card.clickable {
  cursor: pointer;
}

.item-card:hover {
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
  border-color: var(--color-divider);
}

.item-card.clickable:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  border-color: #3b82f6;
}

.card-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--color-text-tertiary);
  font-size: 12px;
}

.type-icon {
  opacity: 0.7;
}

.card-body {
  color: var(--color-text-primary);
}

.content-editor-readonly {
  /* 确保只读编辑器样式清爽 */
}

.content-editor-readonly :deep(.ProseMirror) {
  color: var(--color-text-primary) !important;
}

.content-editor-readonly :deep(.ProseMirror p) {
  color: var(--color-text-primary) !important;
}

.content-editor-readonly :deep(.ProseMirror *) {
  color: inherit !important;
}

.empty-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
  color: var(--color-text-tertiary);
}

.empty-icon-wrapper {
  width: 64px;
  height: 64px;
  background: var(--color-bg-hover);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
  color: var(--color-text-tertiary);
}

/* Modal 样式 */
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
  max-width: 420px; /* Reduced width for better balance */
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

/* Modal 增强 */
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
  margin-bottom: 12px; /* Increased for better spacing */
  color: var(--color-text-primary);
}

.color-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center; /* Center the colors */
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
  transform: scale(1.1);
}

.check-icon {
  width: 8px;
  height: 8px;
  background: white;
  border-radius: 50%;
  box-shadow: 0 0 2px rgba(0,0,0,0.5);
}

/* 内容分组标题 */
.content-section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 24px 0 12px;
  padding-bottom: 8px;
  border-bottom: 2px solid var(--color-border);
}

.content-section-title:first-child {
  margin-top: 0;
}

/* 知识库卡片样式 */
.book-card .book-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0 0 8px;
}

.book-card .book-description {
  font-size: 14px;
  color: var(--color-text-secondary);
  margin: 0;
  line-height: 1.6;
}

/* 文档卡片样式 */
.doc-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

/* 标签计数 */
.tag-count {
  font-size: 12px;
  color: var(--color-text-tertiary);
  background: var(--color-bg-hover);
  padding: 2px 8px;
  border-radius: 10px;
  margin-left: auto;
  margin-right: 8px;
}

.tag-item.active .tag-count {
  background: #dbeafe;
  color: #2563eb;
}

/* 内容项标签样式 */
.item-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
}

/* 素材文件网格 */
.material-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}

.material-thumb {
  height: 120px;
  width: 120px;
  border-radius: 8px;
  overflow: hidden;
  background: var(--color-bg-tertiary, var(--color-bg-hover));
  flex-shrink: 0;
  cursor: pointer;
  position: relative;
}

.material-thumb img,
.material-thumb-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.material-thumb-file {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--color-text-tertiary);
  font-size: 11px;
  padding: 8px;
  text-align: center;
  overflow: hidden;
}

.material-thumb-file span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  width: 100%;
}

.material-thumb-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 6px 8px;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.6));
  opacity: 0;
  transition: opacity 0.2s;
}

.material-thumb:hover .material-thumb-overlay {
  opacity: 1;
}

.material-thumb-name {
  font-size: 12px;
  color: #fff;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: block;
}

/* 放大预览 */
.preview-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.9);
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.preview-container {
  position: relative;
  max-width: 90vw;
  max-height: 90vh;
  cursor: default;
}

.preview-container img,
.preview-container video {
  max-width: 90vw;
  max-height: 90vh;
  object-fit: contain;
  border-radius: 8px;
}

.preview-close {
  position: absolute;
  top: -40px;
  right: 0;
  background: rgba(255, 255, 255, 0.2);
  border: none;
  border-radius: 50%;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #fff;
  transition: background 0.15s;
}

.preview-close:hover {
  background: rgba(255, 255, 255, 0.3);
}

</style>

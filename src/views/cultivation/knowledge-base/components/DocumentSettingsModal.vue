<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div v-if="visible" class="settings-overlay" @click.self="handleClose">
        <Transition name="modal-scale">
          <div v-if="visible" class="settings-modal" :style="{ width: modalWidth, height: modalHeight }">
            <!-- 关闭按钮 -->
            <button class="close-btn" @click="handleClose">
              <X :size="18" />
            </button>

            <div class="modal-body">
              <!-- 左侧菜单 -->
              <div class="modal-sidebar">
                <div class="sidebar-header">
                  <h3>文档设置</h3>
                </div>
                <div class="menu-list">
                  <div
                    v-for="menu in menuItems"
                    :key="menu.id"
                    class="menu-item"
                    :class="{ active: activeMenu === menu.id }"
                    @click="activeMenu = menu.id"
                  >
                    <component :is="menu.icon" class="menu-icon" :size="16" />
                    <span class="menu-label">{{ menu.label }}</span>
                  </div>
                </div>
              </div>

              <!-- 右侧内容 -->
              <div class="modal-content">
                <!-- 文档状态 -->
                <div v-if="activeMenu === 'status'" class="content-section">
                  <h3 class="section-title">文档状态</h3>
                  <p class="section-desc">设置文档的当前状态</p>
                  <div class="status-selector">
                    <button
                      v-for="option in statusOptions"
                      :key="option.value"
                      class="status-option"
                      :class="{ active: currentStatus === option.value }"
                      :style="{ '--status-color': option.color }"
                      @click="handleStatusChange(option.value)"
                    >
                      <span class="status-dot"></span>
                      <span class="status-label">{{ option.label }}</span>
                    </button>
                  </div>
                </div>

                <!-- 权限设置 -->
                <div v-if="activeMenu === 'visibility'" class="content-section">
                  <h3 class="section-title">权限设置</h3>
                  <p class="section-desc">控制文档的可见性和访问权限</p>
                  <VisibilitySettings
                    v-if="documentId"
                    :resourceType="ModuleType.DOCUMENT.value"
                    :resourceId="String(documentId)"
                  />
                </div>

                <!-- 自媒体 -->
                <div v-if="activeMenu === 'selfMedia'" class="content-section selfmedia-section">
                  <h3 class="section-title">自媒体分发</h3>
                  <p class="section-desc">管理文档在各平台的发布状态</p>
                  <div class="selfmedia-wrapper">
                    <SelfMediaSettings
                      v-if="documentId"
                      :documentId="String(documentId)"
                      :documentTitle="documentTitle"
                      :embedded="true"
                    />
                  </div>
                </div>

                <!-- 标签 -->
                <div v-if="activeMenu === 'tags'" class="content-section">
                  <h3 class="section-title">标签</h3>
                  <p class="section-desc">给文档添加标签，方便分类和检索</p>
                  <TagInput
                    v-model="localTags"
                    @add="handleTagAdd"
                    @remove="handleTagRemove"
                    :module-types="['KNOWLEDGE_BASE', 'GLOBAL']"
                  />
                </div>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch, markRaw, computed, onMounted, onUnmounted } from 'vue';
import { X, FileText, Lock, Share2, Tag } from 'lucide-vue-next';
import VisibilitySettings from '@/core/components/visibility/VisibilitySettings.vue';
import TagInput, { type Tag as TagType } from '@/core/components/common/TagInput.vue';
import SelfMediaSettings from '@/views/cultivation/self-media/components/SelfMediaSettings.vue';
import { getRelationTagsAPI, addRelationTagAPI, removeRelationTagAPI } from '@/api/trajectory/tag/tagRelationApi';
import { DOCUMENT_STATUS_OPTIONS } from '@/api/trajectory/document/documentData';
import { DocumentStatus } from '@/core/enums';
import { ModuleType } from '@/core/enums/common/ModuleType';
import { getDocumentByIdAPI, saveDocumentAPI } from '@/api/trajectory/document/documentApi';
import { successMessage, errorMessage } from '@/core/utils/messageUtils';

const props = defineProps<{
  visible: boolean;
  documentId: string | number | null;
  documentTitle?: string;
}>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'statusChanged', status: string): void;
}>();

// 菜单项
const menuItems = [
  { id: 'selfMedia', label: '自媒体', icon: markRaw(Share2) },
  { id: 'status', label: '文档状态', icon: markRaw(FileText) },
  { id: 'visibility', label: '权限设置', icon: markRaw(Lock) },
  { id: 'tags', label: '标签', icon: markRaw(Tag) },
];

// 当前选中的菜单
const activeMenu = ref('selfMedia');

// 文档状态选项
const statusOptions = DOCUMENT_STATUS_OPTIONS;

// 当前文档状态
const currentStatus = ref<string>(DocumentStatus.IN_PROGRESS.value);

// 本地标签状态
const localTags = ref<TagType[]>([]);
const isLoading = ref(false);

// 当弹窗打开时，加载文档标签和状态
watch(() => props.visible, async (isVisible) => {
  if (isVisible && props.documentId) {
    await loadDocumentTags();
    await loadDocumentStatus();
  }
});

// 加载文档状态
const loadDocumentStatus = async () => {
  if (!props.documentId) return;
  try {
    const response = await getDocumentByIdAPI(String(props.documentId));
    if (response.code === 200 && response.data) {
      currentStatus.value = response.data.documentStatus ?? DocumentStatus.IN_PROGRESS.value;
    }
  } catch (e) {
    console.error('Failed to load document status:', e);
  }
};

// 处理状态变更
const handleStatusChange = async (newStatus: string) => {
  if (!props.documentId || currentStatus.value === newStatus) return;

  try {
    const response = await saveDocumentAPI({
      id: String(props.documentId),
      documentStatus: newStatus
    });

    if (response.code === 200) {
      currentStatus.value = newStatus;
      emit('statusChanged', newStatus);
      successMessage('状态更新成功');
    } else {
      errorMessage(response.msg || '状态更新失败');
    }
  } catch (e) {
    console.error('Failed to update document status:', e);
    errorMessage('状态更新失败');
  }
};

// 加载文档标签
const loadDocumentTags = async () => {
  if (!props.documentId) return;
  isLoading.value = true;
  try {
    const response = await getRelationTagsAPI(ModuleType.DOCUMENT.value, String(props.documentId));
    if (response.code === 200 && response.data) {
      localTags.value = response.data.map(tag => ({
        id: tag.id,
        name: tag.name,
        color: tag.color || '#22c55e'
      }));
    }
  } catch (e) {
    console.error('Failed to load document tags:', e);
  } finally {
    isLoading.value = false;
  }
};

// 添加标签
const handleTagAdd = async (tag: TagType) => {
  if (!props.documentId) return;
  try {
    await addRelationTagAPI(ModuleType.DOCUMENT.value, String(props.documentId), tag.id);
  } catch (e) {
    console.error('Failed to add tag:', e);
  }
};

// 移除标签
const handleTagRemove = async (tag: TagType) => {
  if (!props.documentId) return;
  try {
    await removeRelationTagAPI(ModuleType.DOCUMENT.value, String(props.documentId), tag.id);
  } catch (e) {
    console.error('Failed to remove tag:', e);
  }
};

const handleClose = () => {
  emit('update:visible', false);
};

// 窗口尺寸
const windowWidth = ref(window.innerWidth);
const windowHeight = ref(window.innerHeight);

// 响应式计算弹窗宽高 - 与全局设置弹窗保持一致
const modalWidth = computed(() => {
  if (windowWidth.value < 768) {
    return '95%';
  } else if (windowWidth.value < 1024) {
    return '90%';
  } else if (windowWidth.value < 1440) {
    return '85%';
  }
  return '1200px';
});

const modalHeight = computed(() => {
  if (windowHeight.value < 600) {
    return '90vh';
  }
  return '85vh';
});

// 监听窗口大小变化
const handleResize = () => {
  windowWidth.value = window.innerWidth;
  windowHeight.value = window.innerHeight;
};

onMounted(() => {
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
});
</script>

<style scoped lang="less">
// 动画
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.2s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-scale-enter-active,
.modal-scale-leave-active {
  transition: all 0.2s ease;
}

.modal-scale-enter-from,
.modal-scale-leave-to {
  opacity: 0;
  transform: scale(0.95);
}

// 遮罩层
.settings-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(8px);
  z-index: 3000;
  display: flex;
  align-items: center;
  justify-content: center;
}

// 弹窗主体
.settings-modal {
  position: relative;
  background: var(--color-bg-primary);
  border-radius: 12px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

// 关闭按钮
.close-btn {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-secondary);
  transition: all 0.15s;
  z-index: 10;

  &:hover {
    background: var(--color-bg-hover);
    color: var(--color-text-primary);
  }
}

// 主体布局
.modal-body {
  display: flex;
  flex: 1;
  overflow: hidden;
}

// 左侧菜单
.modal-sidebar {
  width: 240px;
  background: var(--color-bg-secondary);
  border-right: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.sidebar-header {
  padding: 20px 16px 16px;

  h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--color-text-primary);
  }
}

.menu-list {
  padding: 0 12px;
  flex: 1;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s;
  color: var(--color-text-secondary);
  font-size: 14px;
  margin-bottom: 4px;

  &:hover {
    background: var(--color-bg-hover);
    color: var(--color-text-primary);
  }

  &.active {
    background: rgba(240, 128, 128, 0.1);
    color: var(--color-primary);
  }
}

.menu-icon {
  flex-shrink: 0;
}

.menu-label {
  font-weight: 500;
}

// 右侧内容
.modal-content {
  flex: 1;
  overflow-y: auto;
  padding: 32px 40px;
  display: flex;
  flex-direction: column;
}

.content-section {
  max-width: 100%;

  &.selfmedia-section {
    display: flex;
    flex-direction: column;
    height: 100%;
  }
}

.selfmedia-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.section-title {
  margin: 0 0 8px 0;
  font-size: 20px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.section-desc {
  margin: 0 0 20px 0;
  font-size: 13px;
  color: var(--color-text-secondary);
}

// 状态选择器
.status-selector {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.status-option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border: 1.5px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-bg-primary);
  cursor: pointer;
  transition: all 0.2s;
  font-size: 14px;
  color: var(--color-text-primary);
  width: 100%;
  text-align: left;

  &:hover {
    border-color: var(--color-primary);
    background: var(--color-bg-hover);
  }

  &.active {
    border-color: var(--color-primary);
    background: rgba(240, 128, 128, 0.08);
  }
}

.status-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--status-color);
  flex-shrink: 0;
}

.status-option.active .status-dot {
  box-shadow: 0 0 0 3px rgba(240, 128, 128, 0.2);
}

.status-label {
  font-weight: 500;
}

.status-option.active .status-label {
  color: var(--color-primary);
}

// 响应式
@media (max-width: 768px) {
  .modal-sidebar {
    width: 140px;
  }

  .modal-content {
    padding: 20px 16px;
  }

  .section-title {
    font-size: 18px;
  }
}
</style>

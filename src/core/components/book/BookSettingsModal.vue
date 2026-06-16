<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { X, Book, Settings, Shield, FolderCog, Upload, Trash2, Smile, Maximize2, Hash } from 'lucide-vue-next';
import VisibilitySettings from '@/core/components/visibility/VisibilitySettings.vue';
import TagInput, { type Tag } from '@/core/components/common/TagInput.vue';
import { useLocalImageHandler } from '@/core/composables/useLocalImageHandler';
import { saveKnowledgeBaseAPI } from '@/api/trajectory/knowledge-base/knowledgeBaseApi.ts';
import { getRelationTagsAPI, addRelationTagAPI, removeRelationTagAPI } from '@/api/trajectory/tag/tagRelationApi';
import { ModuleType } from '@/core/enums/common/ModuleType';
import EmojiPicker from 'vue3-emoji-picker';
import 'vue3-emoji-picker/css';

const props = defineProps<{
  visible: boolean;
  knowledgeBase: any;
  initialTab?: string; // 'settings' | 'permissions'
}>();

const emit = defineEmits<{
  close: [];
  saved: [];
}>();

// 当前选中的菜单
const activeMenu = ref('info');

// 编辑表单数据
const editForm = ref({
  title: '',
  description: '',
  cover: '',  // 封面图片URL
  url: ''
});

// 图片上传
const coverInputRef = ref<HTMLInputElement | null>(null);
const uploading = ref(false);

// 同步知识库数据到表单
watch(() => props.knowledgeBase, (kb) => {
  if (kb) {
    editForm.value = {
      title: kb.title || kb.name || '',
      description: kb.description || '',
      cover: kb.cover || '',
      url: kb.url || generateDefaultKbUrl(kb.id)
    };
  }
}, { immediate: true });

// 生成默认知识库地址
const generateDefaultKbUrl = (kbId: string) => {
  return `https://www.lianshu.show/lianshu/book/${kbId}`;
};

// 设置菜单列表
const settingsMenu = [
  { id: 'info', label: '基本信息', icon: Settings },
  { id: 'tags', label: '标签', icon: Hash },
  { id: 'permissions', label: '权限设置', icon: Shield },
  { id: 'advanced', label: '高级选项', icon: FolderCog }
];

// 上传封面图片
const triggerCoverUpload = () => {
  coverInputRef.value?.click();
};

const handleCoverUpload = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  const kbId = props.knowledgeBase?.id;
  if (!kbId) {
    console.error('未找到知识库ID');
    return;
  }

  try {
    uploading.value = true;
    // 知识库封面上传到 /kb/知识库ID/ 下（不传 documentId）
    const { saveImage } = useLocalImageHandler(kbId);
    const url = await saveImage(file);
    if (url) {
      editForm.value.cover = url;
    }
  } catch (error) {
    console.error('封面上传失败:', error);
  } finally {
    uploading.value = false;
  }
  
  // 清空 input 以便重复上传同一文件
  input.value = '';
};

const removeCover = () => {
  editForm.value.cover = '';
};

// 全屏查看封面
const showCoverFullscreen = ref(false);
const openCoverFullscreen = () => {
  if (editForm.value.cover) {
    showCoverFullscreen.value = true;
  }
};
const closeCoverFullscreen = () => {
  showCoverFullscreen.value = false;
};

// Emoji 选择器相关
const showEmojiPicker = ref(false);
const emojiPickerRef = ref<HTMLDivElement | null>(null);
const titleFocused = ref(false);  // 标题输入框是否获得焦点

// 获取书名开头的 emoji
const getBookEmoji = (name: string): string | null => {
  if (!name) return null;
  const emojiRegex = /^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)(\u200D(\p{Emoji_Presentation}|\p{Emoji}\uFE0F))*/u;
  const match = name.match(emojiRegex);
  return match ? match[0] : null;
};

// 获取去掉 emoji 后的书名
const getBookNameWithoutEmoji = (name: string): string => {
  const emoji = getBookEmoji(name);
  if (emoji) {
    return name.slice(emoji.length).trimStart();
  }
  return name;
};

// 当前选中的 emoji
const currentEmoji = computed(() => getBookEmoji(editForm.value.title));

// 切换 emoji 选择器
const toggleEmojiPicker = () => {
  showEmojiPicker.value = !showEmojiPicker.value;
};

// 选择 emoji
const onSelectEmoji = (emoji: any) => {
  const emojiChar = emoji.i || emoji.native || emoji;
  const nameWithoutEmoji = getBookNameWithoutEmoji(editForm.value.title);
  editForm.value.title = `${emojiChar} ${nameWithoutEmoji}`;
  showEmojiPicker.value = false;
};

// 移除 emoji
const removeEmoji = () => {
  editForm.value.title = getBookNameWithoutEmoji(editForm.value.title);
};

// 点击外部关闭 emoji picker
const handleClickOutsideEmojiPicker = (event: MouseEvent) => {
  if (showEmojiPicker.value && 
      emojiPickerRef.value && 
      !emojiPickerRef.value.contains(event.target as Node)) {
    showEmojiPicker.value = false;
  }
};

// 窗口尺寸
const windowWidth = ref(window.innerWidth);
const windowHeight = ref(window.innerHeight);

// 响应式计算弹窗宽高
const modalWidth = computed(() => {
  if (windowWidth.value < 768) return '95%';
  if (windowWidth.value < 1024) return '90%';
  if (windowWidth.value < 1440) return '85%';
  return '1200px';
});

const modalHeight = computed(() => {
  if (windowHeight.value < 600) return '90vh';
  return '85vh';
});

// 监听窗口大小变化
const handleResize = () => {
  windowWidth.value = window.innerWidth;
  windowHeight.value = window.innerHeight;
};

onMounted(() => {
  window.addEventListener('resize', handleResize);
  document.addEventListener('click', handleClickOutsideEmojiPicker);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
  document.removeEventListener('click', handleClickOutsideEmojiPicker);
});

const handleClose = () => {
  emit('close');
};

const selectMenu = (menuId: string) => {
  activeMenu.value = menuId;
};

// 保存设置
const saving = ref(false);
const saveSettings = async () => {
  if (!props.knowledgeBase?.id) return;
  
  saving.value = true;
  try {
    const updateData = {
      id: props.knowledgeBase.id,
      name: editForm.value.title,
      description: editForm.value.description,
      cover: editForm.value.cover,
      url: editForm.value.url
    };
    
    const response = await saveKnowledgeBaseAPI(updateData);
    if (response.code === 200) {
      console.log('✅ 知识库设置保存成功');
      emit('saved');
    } else {
      console.error('❌ 保存失败:', response.msg);
    }
  } catch (error) {
    console.error('保存知识库设置出错:', error);
  } finally {
    saving.value = false;
  }
};

// 可见性保存回调
const handleVisibilitySaved = () => {
  console.log('✅ 知识库可见性设置已保存');
};

// 标签管理
const localTags = ref<Tag[]>([]);

// 加载知识库标签
const loadKnowledgeBaseTags = async () => {
  if (!props.knowledgeBase?.id) return;

  try {
    const response = await getRelationTagsAPI(ModuleType.KNOWLEDGE_BASE.value, String(props.knowledgeBase.id));
    if (response.code === 200 && response.data) {
      localTags.value = response.data.map(tag => ({
        id: tag.id,
        name: tag.name,
        color: tag.color || '#22c55e'
      }));
    }
  } catch (error) {
    console.error('加载知识库标签失败:', error);
  }
};

// 添加标签
const handleTagAdd = async (tag: Tag) => {
  if (!props.knowledgeBase?.id) return;

  try {
    await addRelationTagAPI(ModuleType.KNOWLEDGE_BASE.value, String(props.knowledgeBase.id), tag.id);
    console.log('✅ 标签添加成功');
  } catch (error) {
    console.error('添加标签失败:', error);
  }
};

// 移除标签
const handleTagRemove = async (tag: Tag) => {
  if (!props.knowledgeBase?.id) return;

  try {
    await removeRelationTagAPI(ModuleType.KNOWLEDGE_BASE.value, String(props.knowledgeBase.id), tag.id);
    console.log('✅ 标签移除成功');
  } catch (error) {
    console.error('移除标签失败:', error);
  }
};

// 监听弹窗显示状态，加载标签
watch(() => props.visible, (visible) => {
  if (visible) {
    loadKnowledgeBaseTags();
    if (props.initialTab) {
      activeMenu.value = props.initialTab === 'permissions' ? 'permissions' : 'info';
    }
  }
}, { immediate: true });
</script>

<template>
  <transition name="modal-fade">
    <div v-if="visible" class="book-settings-overlay" @click="handleClose">
      <transition name="modal-slide">
        <div
          v-if="visible"
          class="book-settings-modal"
          @click.stop
          :style="{ width: modalWidth, height: modalHeight }"
        >
          <!-- 关闭按钮 -->
          <button class="close-btn-fixed" @click="handleClose">
            <X class="close-icon" />
          </button>

          <!-- 主要内容区域 - 左右分栏 -->
          <div class="settings-body">
            <!-- 左侧菜单 -->
            <div class="settings-sidebar">
              <!-- 知识库封面和名称（第一个菜单项） -->
              <div
                class="menu-item book-menu-item"
                :class="{ active: activeMenu === 'info' }"
                @click="selectMenu('info')"
              >
                <div class="book-cover-small" :class="{ 'has-image': editForm.cover }">
                  <img v-if="editForm.cover" :src="editForm.cover" alt="封面" class="book-cover-img" />
                  <Book v-else class="book-icon-small" />
                </div>
                <span class="menu-label">{{ editForm.title || '无标题' }}</span>
              </div>

              <!-- 其他菜单项 -->
              <div
                v-for="menu in settingsMenu.slice(1)"
                :key="menu.id"
                class="menu-item"
                :class="{ active: activeMenu === menu.id }"
                @click="selectMenu(menu.id)"
              >
                <component :is="menu.icon" class="menu-icon" />
                <span class="menu-label">{{ menu.label }}</span>
              </div>
            </div>

            <!-- 右侧内容区域 -->
            <div class="settings-content">
              <!-- 基本信息 -->
              <div v-if="activeMenu === 'info'" class="content-section">
                <!-- 封面 + 标题 Hero 区域 -->
                <div class="cover-hero" ref="emojiPickerRef" @click.stop>
                  <!-- 封面背景 -->
                  <div class="cover-background">
                    <img :src="editForm.cover || '/knowledge_base_default_cover.png'" alt="封面" class="cover-bg-image" />
                    <!-- 渐变遮罩 -->
                    <div class="cover-gradient"></div>
                    <!-- 封面操作按钮 -->
                    <div class="cover-actions-top">
                      <button v-if="editForm.cover" class="cover-action-btn-light" @click="openCoverFullscreen" title="全屏查看">
                        <Maximize2 :size="14" />
                      </button>
                      <button class="cover-action-btn-light" @click="triggerCoverUpload" :title="editForm.cover ? '更换封面' : '添加封面'">
                        <Upload :size="14" />
                      </button>
                      <button v-if="editForm.cover" class="cover-action-btn-light danger" @click="removeCover" title="删除封面">
                        <Trash2 :size="14" />
                      </button>
                    </div>
                    <input
                      ref="coverInputRef"
                      type="file"
                      accept="image/*"
                      class="cover-input-hidden"
                      @change="handleCoverUpload"
                    />
                  </div>
                  <!-- 标题叠加在底部 -->
                  <div class="title-overlay" :class="{ focused: titleFocused }">
                    <input 
                      type="text"
                      v-model="editForm.title"
                      class="title-input-overlay"
                      :class="{ 'on-cover': editForm.cover }"
                      placeholder="输入知识库名称"
                      @focus="titleFocused = true"
                      @blur="titleFocused = false"
                    />
                    <!-- 图标选择按钮 -->
                    <button 
                      v-show="titleFocused || showEmojiPicker"
                      class="title-icon-btn-overlay"
                      :class="{ 'on-cover': editForm.cover }"
                      @click="toggleEmojiPicker"
                      @mousedown.prevent
                      :title="currentEmoji ? '更换图标' : '添加图标'"
                    >
                      <span v-if="currentEmoji" class="title-emoji">{{ currentEmoji }}</span>
                      <Smile v-else :size="18" class="title-icon-placeholder" />
                      <span 
                        v-if="currentEmoji" 
                        class="title-icon-clear"
                        @click.stop="removeEmoji"
                        title="移除图标"
                      >
                        <X :size="12" />
                      </span>
                    </button>
                    <!-- Emoji Picker -->
                    <div v-if="showEmojiPicker" class="emoji-picker-wrapper title-emoji-picker">
                      <EmojiPicker
                        :native="true"
                        :disable-skin-tones="true"
                        @select="onSelectEmoji"
                      />
                    </div>
                  </div>
                </div>
                <div class="content-description">管理知识库的基本信息</div>

                <div class="setting-group">

                  <!-- 简介 -->
                  <div class="setting-item">
                    <div class="setting-label">简介</div>
                    <div class="setting-content">
                      <textarea
                        v-model="editForm.description"
                        class="setting-textarea"
                        placeholder="请输入知识库简介"
                        rows="3"
                      ></textarea>
                    </div>
                  </div>

                  <!-- 知识库地址 -->
                  <div class="setting-item">
                    <div class="setting-label">知识库地址</div>
                    <div class="setting-content">
                      <input
                        type="text"
                        v-model="editForm.url"
                        class="setting-input"
                        placeholder="https://www.lianshu.show/lianshu/book/..."
                      />
                    </div>
                  </div>
                </div>

                <div class="action-buttons">
                  <button class="save-btn" @click="saveSettings" :disabled="saving">
                    {{ saving ? '保存中...' : '保存设置' }}
                  </button>
                </div>
              </div>

              <!-- 标签 -->
              <div v-if="activeMenu === 'tags'" class="content-section">
                <h3 class="content-title">标签</h3>
                <div class="content-description">为知识库添加标签，方便分类和查找</div>

                <div class="setting-group">
                  <div class="setting-item">
                    <div class="setting-label">关联标签</div>
                    <div class="setting-content">
                      <TagInput
                        v-model="localTags"
                        @add="handleTagAdd"
                        @remove="handleTagRemove"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <!-- 权限设置 -->
              <div v-if="activeMenu === 'permissions'" class="content-section">
                <h3 class="content-title">权限设置</h3>
                <div class="content-description">设置谁可以查看本知识库</div>

                <div class="setting-group">
                  <VisibilitySettings
                    v-if="knowledgeBase?.id"
                    :resourceType="ModuleType.KNOWLEDGE_BASE.value"
                    :resourceId="knowledgeBase.id"
                    @saved="handleVisibilitySaved"
                  />
                </div>
              </div>

              <!-- 高级选项 -->
              <div v-if="activeMenu === 'advanced'" class="content-section">
                <h3 class="content-title">高级选项</h3>
                <div class="content-description">更多知识库相关设置</div>

                <div class="setting-group">
                  <div class="setting-item">
                    <div class="setting-info">
                      <div class="setting-label">导出知识库</div>
                      <div class="setting-desc">将知识库导出为 Markdown 或 PDF 格式</div>
                    </div>
                    <button class="setting-action-btn">导出</button>
                  </div>

                  <div class="setting-item">
                    <div class="setting-info">
                      <div class="setting-label">复制知识库</div>
                      <div class="setting-desc">创建本知识库的副本</div>
                    </div>
                    <button class="setting-action-btn">复制</button>
                  </div>

                  <div class="setting-item danger">
                    <div class="setting-info">
                      <div class="setting-label">删除知识库</div>
                      <div class="setting-desc">永久删除本知识库及其所有内容，此操作不可撤销</div>
                    </div>
                    <button class="setting-action-btn danger">删除</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </transition>
    </div>
  </transition>

  <!-- 全屏查看封面弹窗 -->
  <Teleport to="body">
    <transition name="modal-fade">
      <div v-if="showCoverFullscreen" class="fullscreen-overlay" @click="closeCoverFullscreen">
        <img :src="editForm.cover" alt="封面" class="fullscreen-image" @click.stop />
        <button class="fullscreen-close-btn" @click="closeCoverFullscreen">
          <X :size="24" />
        </button>
      </div>
    </transition>
  </Teleport>
</template>

<style scoped lang="less">
// 动画
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.25s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-slide-enter-active,
.modal-slide-leave-active {
  transition: all 0.25s ease;
}

.modal-slide-enter-from,
.modal-slide-leave-to {
  opacity: 0;
  transform: scale(0.96);
}

.book-settings-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3000;
  backdrop-filter: blur(8px);
}

.book-settings-modal {
  background-color: var(--color-bg-primary, #ffffff);
  border-radius: 12px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
}

.close-btn-fixed {
  position: absolute;
  top: 20px;
  right: 24px;
  background: none;
  border: none;
  cursor: pointer;
  color: var(--color-text-secondary, #6b7280);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 6px;
  transition: all 0.2s;
  z-index: 10;

  &:hover {
    background-color: var(--color-bg-hover, rgba(0, 0, 0, 0.05));
    color: var(--color-text-primary, #1f2937);
  }
}

.close-icon {
  width: 18px;
  height: 18px;
}

.settings-body {
  display: flex;
  flex: 1;
  overflow: hidden;
}

// 左侧菜单
.settings-sidebar {
  width: 240px;
  background-color: var(--color-bg-secondary, #f9fafb);
  border-right: 1px solid var(--color-border, #e5e7eb);
  overflow-y: auto;
  padding: 16px 12px;
  flex-shrink: 0;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s;
  color: var(--color-text-secondary, #6b7280);
  font-size: 14px;
  font-weight: 500;

  &:hover {
    background-color: var(--color-bg-hover, rgba(0, 0, 0, 0.05));
    color: var(--color-text-primary, #1f2937);
  }

  &.active {
    background-color: var(--color-bg-active, rgba(240, 128, 128, 0.1));
    color: var(--color-primary, #f08080);
  }
}

.menu-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.menu-label {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

// 知识库菜单项
.book-menu-item {
  margin-bottom: 12px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--color-border, #e5e7eb);
}

.book-cover-small {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.book-icon-small {
  width: 16px;
  height: 16px;
  color: white;
}

// 右侧内容区域
.settings-content {
  flex: 1;
  overflow-y: auto;
  padding: 48px 40px 32px 40px;
  background-color: var(--color-bg-primary, #ffffff);
}

.content-section {
  max-width: 720px;
}

.content-title {
  margin: 0 0 8px 0;
  font-size: 28px;
  font-weight: 700;
  color: var(--color-text-primary, #1f2937);
}

// 书名标题行样式
.title-header-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
  position: relative;
}

.title-input {
  flex: 1;
  font-size: 28px;
  font-weight: 700;
  color: var(--color-text-primary, #1f2937);
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  padding: 4px 0;
  outline: none;
  transition: border-color 0.2s;
  min-width: 0;

  &::placeholder {
    color: var(--color-text-tertiary, #9ca3af);
    font-weight: 400;
  }

  &:focus {
    border-bottom-color: var(--color-primary, #f08080);
  }

  &:hover:not(:focus) {
    border-bottom-color: var(--color-border, #e5e7eb);
  }
}

.title-icon-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 12px;
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 8px;
  background: var(--color-bg-primary, #ffffff);
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;

  &:hover {
    border-color: var(--color-primary, #f08080);
    background: rgba(240, 128, 128, 0.05);
  }
}

.title-emoji {
  font-size: 22px;
  line-height: 1;
}

.title-icon-placeholder {
  color: var(--color-text-tertiary, #9ca3af);
}

.title-icon-clear {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  color: var(--color-text-tertiary, #9ca3af);
  transition: all 0.15s;

  &:hover {
    color: #ef4444;
    background: rgba(239, 68, 68, 0.1);
  }
}

.title-emoji-picker {
  top: calc(100% + 8px);
  right: 0;
}

.content-description {
  margin: 0 0 32px 0;
  font-size: 14px;
  color: var(--color-text-secondary, #6b7280);
  line-height: 1.6;
}

.setting-group {
  margin-bottom: 32px;
}

.setting-item {
  display: flex;
  align-items: center;
  padding: 16px 0;
  border-bottom: 1px solid var(--color-border, #e5e7eb);
  gap: 24px;

  &:last-child {
    border-bottom: none;
  }

  &.danger {
    .setting-label {
      color: #EF4444;
    }
  }
}

.setting-label {
  font-size: 15px;
  font-weight: 500;
  color: var(--color-text-primary, #1f2937);
  min-width: 100px;
  flex-shrink: 0;
}

.setting-content {
  flex: 1;
  min-width: 0;
}

.setting-info {
  flex: 1;
}

.setting-desc {
  font-size: 13px;
  color: var(--color-text-tertiary, #9ca3af);
  margin-top: 4px;
}

.setting-input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 6px;
  font-size: 14px;
  background-color: var(--color-bg-primary, #ffffff);
  color: var(--color-text-primary, #1f2937);
  transition: border-color 0.2s;

  &:focus {
    outline: none;
    border-color: var(--color-primary, #f08080);
  }
}

.setting-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 6px;
  font-size: 14px;
  background-color: var(--color-bg-primary, #ffffff);
  color: var(--color-text-primary, #1f2937);
  resize: vertical;
  min-height: 80px;
  transition: border-color 0.2s;

  &:focus {
    outline: none;
    border-color: var(--color-primary, #f08080);
  }
}

// 封面 + 标题 Hero 区域
.cover-hero {
  position: relative;
  margin-bottom: 16px;
  border-radius: 12px;
}

.cover-background {
  position: relative;
  width: 100%;
  height: 200px;
  overflow: hidden;
  
  &:hover .cover-actions-top {
    opacity: 1;
  }
}

.cover-bg-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-gradient {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 80px;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.6), transparent);
  pointer-events: none;
}

.cover-actions-top {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  gap: 6px;
  opacity: 0;
  transition: opacity 0.2s;
}

.cover-action-btn-light {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: rgba(255, 255, 255, 0.9);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-text-secondary, #6b7280);
  transition: all 0.2s;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);

  &:hover {
    background: white;
    color: var(--color-primary, #f08080);
    transform: scale(1.05);
  }
}

// 标题叠加层
.title-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 16px 20px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.title-input-overlay {
  flex: 1;
  font-size: 26px;
  font-weight: 700;
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  padding: 4px 0;
  outline: none;
  transition: border-color 0.2s;
  min-width: 0;
  color: var(--color-text-primary, #1f2937);

  &.on-cover {
    color: white;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
  }

  &::placeholder {
    color: var(--color-text-tertiary, #9ca3af);
    font-weight: 400;
  }

  &.on-cover::placeholder {
    color: rgba(255, 255, 255, 0.7);
  }

  &:focus {
    border-bottom-color: var(--color-primary, #f08080);
  }

  &:hover:not(:focus) {
    border-bottom-color: rgba(255, 255, 255, 0.3);
  }

  &:not(.on-cover):hover:not(:focus) {
    border-bottom-color: var(--color-border, #e5e7eb);
  }
}

.title-icon-btn-overlay {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 12px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(8px);
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
  color: white;

  &:not(.on-cover) {
    border-color: var(--color-border, #e5e7eb);
    background: var(--color-bg-primary, #ffffff);
    color: var(--color-text-primary, #1f2937);
  }

  &:hover {
    border-color: var(--color-primary, #f08080);
    background: rgba(240, 128, 128, 0.1);
  }
}

.cover-action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: rgba(255, 255, 255, 0.95);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-text-secondary, #6b7280);
  transition: all 0.2s;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);

  &:hover {
    background: white;
    color: var(--color-primary, #f08080);
    transform: scale(1.05);
  }

  &.danger:hover {
    color: #ef4444;
  }
}

// 全屏查看封面弹窗
.fullscreen-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  cursor: pointer;
}

.fullscreen-image {
  max-width: 90vw;
  max-height: 90vh;
  object-fit: contain;
  border-radius: 8px;
  cursor: default;
}

.fullscreen-close-btn {
  position: absolute;
  top: 20px;
  right: 20px;
  width: 48px;
  height: 48px;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  border-radius: 50%;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;

  &:hover {
    background: rgba(255, 255, 255, 0.2);
  }
}

.upload-icon {
  color: var(--color-text-tertiary, #9ca3af);
}

.upload-text {
  font-size: 12px;
  color: var(--color-text-tertiary, #9ca3af);
}

.cover-input-hidden {
  display: none;
}

.book-cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.book-cover-small.has-image {
  background: transparent;
  overflow: hidden;
}

.setting-action-btn {
  padding: 8px 16px;
  border: 1px solid var(--color-border, #e5e7eb);
  background-color: var(--color-bg-primary, #ffffff);
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  color: var(--color-text-primary, #1f2937);

  &:hover {
    background-color: var(--color-bg-secondary, #f9fafb);
  }

  &.danger {
    color: #EF4444;
    border-color: #EF4444;

    &:hover {
      background-color: rgba(239, 68, 68, 0.1);
    }
  }
}

.action-buttons {
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid var(--color-border, #e5e7eb);
}

.save-btn {
  padding: 10px 20px;
  background-color: var(--color-lian-ti, #f08080);
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: opacity 0.2s;

  &:hover {
    opacity: 0.9;
  }
}

// 知识库名称 + 图标选择器样式
.name-with-icon {
  .setting-content {
    flex: 1;
  }
}

.name-icon-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.name-input {
  flex: 1;
  min-width: 0;
}

.icon-selector-inline {
  display: flex;
  align-items: center;
  position: relative;
  flex-shrink: 0;
}

.icon-btn-combined {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 6px;
  background: var(--color-bg-primary, #ffffff);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: var(--color-primary, #f08080);
    background: rgba(240, 128, 128, 0.05);
  }
}

.emoji-display-inline {
  font-size: 20px;
  line-height: 1;
}

.icon-placeholder-inline {
  color: var(--color-text-tertiary, #9ca3af);
}

.clear-icon-inline {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  color: var(--color-text-tertiary, #9ca3af);
  transition: all 0.15s;
  margin-left: 2px;

  &:hover {
    color: #ef4444;
    background: rgba(239, 68, 68, 0.1);
  }
}

.emoji-picker-wrapper {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 100;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  border-radius: 12px;
  overflow: hidden;
}

// 覆盖 vue3-emoji-picker 默认样式
:deep(.v3-emoji-picker) {
  --ep-color-bg: var(--color-bg-primary, #ffffff);
  --ep-color-border: var(--color-border, #e5e7eb);
  --ep-color-text: var(--color-text-primary, #1f2937);
}
</style>

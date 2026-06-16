<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, inject, watch } from 'vue';
import { useRouter } from 'vue-router';
import {
  X, User, Globe, Users, Download, Plus,
  Settings as SettingsIcon, Mail, Phone, Layout, Menu,
  Cpu, Image as ImageIcon, Brain, Plug, Sparkles, Trash2, Command, Database,
  ShieldAlert
} from 'lucide-vue-next';
import Message from '@/core/utils/messageUtils.ts';
import useUserStore from '@/core/stores/user.ts';
import { useQuestGuardianStore } from '@/core/stores/questGuardianStore';
import { openUrl } from '@/core/utils/openUrl';
import { SET_TOKEN } from '@/core/utils/user.ts';
import { useModuleConfig } from '@/core/composables/useModuleConfig.ts';
import { MODULE_DEFINITIONS, type ModuleId } from '@/core/types/moduleConfig.ts';

import AIModelConfigPanel from '@/views/ai/components/AIModelConfigPanel.vue';
import ImageHostConfigPanel from '@/views/ai/components/ImageHostConfigPanel.vue';
import PersonaConfigPanel from '@/views/ai/components/PersonaConfigPanel.vue';
import SkillsConfigPanel from '@/views/ai/components/SkillsConfigPanel.vue';
import PromptAppsPanel from '@/views/ai/components/PromptAppsPanel.vue';
import RecycleBinPanel from '@/core/components/common/RecycleBinPanel.vue';
import AccountSettingsGuest from '@/core/components/settings/AccountSettingsGuest.vue';


const props = defineProps<{
  visible: boolean;
}>();

const emit = defineEmits<{
  close: [];
}>();

const router = useRouter();
const userStore = useUserStore();
const questGuardianStore = useQuestGuardianStore();

const newQuote = ref('');

const addQuote = () => {
  if (newQuote.value.trim()) {
    questGuardianStore.setQuotes([...questGuardianStore.quotes, newQuote.value.trim()]);
    newQuote.value = '';
  }
};

const removeQuote = (index: number) => {
  const newQuotes = [...questGuardianStore.quotes];
  newQuotes.splice(index, 1);
  questGuardianStore.setQuotes(newQuotes);
};

// 使用模块配置
const { allMenuModules, allHomeModules, toggleMenuModule, toggleHomeModule, updateHomeOrder, loadConfig } = useModuleConfig();

// 当模态框打开时加载配置
watch(() => props.visible, (newVal) => {
  if (newVal) {
    loadConfig();
  }
});

// 拖拽排序状态
const draggedHomeModuleId = ref<string | null>(null);
const dragOverHomeModuleId = ref<string | null>(null);

// 主页模块拖拽开始
const onHomeModuleDragStart = (e: DragEvent, moduleId: string) => {
  draggedHomeModuleId.value = moduleId;
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move';
  }
};

// 主页模块拖拽经过
const onHomeModuleDragOver = (e: DragEvent, moduleId: string) => {
  e.preventDefault();
  if (draggedHomeModuleId.value && draggedHomeModuleId.value !== moduleId) {
    dragOverHomeModuleId.value = moduleId;
  }
};

// 主页模块拖拽离开
const onHomeModuleDragLeave = () => {
  dragOverHomeModuleId.value = null;
};

// 主页模块放置
const onHomeModuleDrop = (e: DragEvent, targetModuleId: string) => {
  e.preventDefault();
  if (!draggedHomeModuleId.value || draggedHomeModuleId.value === targetModuleId) {
    draggedHomeModuleId.value = null;
    dragOverHomeModuleId.value = null;
    return;
  }

  // 获取当前模块列表的副本
  const modules = [...allHomeModules.value];
  const draggedIndex = modules.findIndex(m => m.id === draggedHomeModuleId.value);
  const targetIndex = modules.findIndex(m => m.id === targetModuleId);

  if (draggedIndex !== -1 && targetIndex !== -1) {
    // 移动元素
    const [draggedModule] = modules.splice(draggedIndex, 1);
    modules.splice(targetIndex, 0, draggedModule);

    // 更新排序
    const newOrder = modules.map((m, index) => ({
      id: m.id as ModuleId,
      order: index
    }));
    updateHomeOrder(newOrder);
  }

  draggedHomeModuleId.value = null;
  dragOverHomeModuleId.value = null;
};

// 拖拽结束
const onHomeModuleDragEnd = () => {
  draggedHomeModuleId.value = null;
  dragOverHomeModuleId.value = null;
};

// 当前选中的设置菜单
const activeMenu = ref('account');

// 设置菜单列表
const settingsSections = [
  {
    title: '通用设置',
    items: [
      {
        id: 'preferences',
        label: '偏好',
        icon: SettingsIcon
      },
      {
        id: 'menu_layout',
        label: '菜单设置',
        icon: Menu
      },
      {
        id: 'home_layout',
        label: '主页设置',
        icon: Layout
      },
      {
        id: 'image_hosting',
        label: '图床配置',
        icon: ImageIcon
      },
      {
        id: 'main_quest_guardian',
        label: '主线守护',
        icon: ShieldAlert
      },
      // TODO: 【待删除】数据迁移功能已废弃，改用文件系统存储后不再需要
      // 暂时隐藏菜单，后续版本删除相关代码
      // {
      //   id: 'data_migration',
      //   label: '数据迁移',
      //   icon: Database
      // }
    ]
  }
];


// 窗口尺寸
const windowWidth = ref(window.innerWidth);
const windowHeight = ref(window.innerHeight);

// 响应式计算弹窗宽高 - 类似Notion的大尺寸
const modalWidth = computed(() => {
  if (windowWidth.value < 768) {
    return '95%';
  } else if (windowWidth.value < 1024) {
    return '90%';
  } else if (windowWidth.value < 1440) {
    return '85%';
  }
  return '1200px'; // 最大宽度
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

const handleClose = () => {
  emit('close');
};

// 切换菜单
const selectMenu = (menuId: string) => {
  activeMenu.value = menuId;
};
</script>

<template>
  <Teleport to="body">
    <transition name="modal-fade">
      <div v-if="visible" class="global-settings-overlay" @click="handleClose">
        <transition name="modal-slide">
          <div
            v-if="visible"
            class="global-settings-modal"
            @click.stop
            :style="{
              width: modalWidth,
              height: modalHeight
            }"
          >
            <!-- 关闭按钮 -->
            <button class="close-btn-fixed" @click="handleClose">
              <X class="close-icon" />
            </button>

          <!-- 主要内容区域 - 左右分栏 -->
          <div class="settings-body">
            <!-- 左侧菜单 -->
            <div class="settings-sidebar">
              <!-- 用户头像和昵称（第一个菜单项） -->
              <div
                class="menu-item user-menu-item"
                :class="{ active: activeMenu === 'account' }"
                @click="selectMenu('account')"
              >
                <div class="user-avatar">
                  <img
                    v-if="userStore.userInfo?.user?.avatar"
                    :src="userStore.userInfo.user.avatar"
                    alt="头像"
                    class="avatar-img"
                  />
                  <template v-else>{{ userStore.userInfo?.user?.nickName?.[0] || '修' }}</template>
                </div>
                <span class="menu-label">{{ userStore.userInfo?.user?.nickName || '修炼者' }}</span>
              </div>

              <!-- 其他菜单项 -->
              <div class="settings-menu-sections">
                <div 
                  v-for="(section, index) in settingsSections" 
                  :key="index" 
                  class="settings-section"
                >
                  <div class="section-title">{{ section.title }}</div>
                  
                  <div
                    v-for="menu in section.items"
                    :key="menu.id"
                    class="menu-item"
                    :class="{ active: activeMenu === menu.id }"
                    @click="selectMenu(menu.id)"
                  >
                    <component :is="menu.icon" class="menu-icon" />
                    <span class="menu-label">{{ menu.label }}</span>
                  </div>
                </div>
              </div>

              <!-- 底部回收站 -->
              <div class="sidebar-footer">
                <div
                  class="menu-item"
                  :class="{ active: activeMenu === 'recycle_bin' }"
                  @click="selectMenu('recycle_bin')"
                >
                  <Trash2 class="menu-icon" />
                  <span class="menu-label">回收站</span>
                </div>
              </div>
            </div>

            <!-- 右侧内容区域 -->
            <div class="settings-content">
              <div v-if="activeMenu === 'account'" class="content-section">
                <div class="account-header">
                  <div>
                    <h3 class="content-title">{{ userStore.userInfo?.user?.nickName || '修炼者' }}</h3>
                    <div class="content-description">管理你的个人形象和画像</div>
                  </div>
                </div>

                <!-- 账号设置内容组件 (仅显示基础信息) -->
                 <AccountSettingsGuest />

                 <!-- 个人画像配置 (嵌入式) -->
                 <PersonaConfigPanel :embedded="true" />
              </div>

              <!-- 菜单栏配置 -->
              <div v-if="activeMenu === 'menu_layout'" class="content-section">
                <h3 class="content-title">菜单设置</h3>
                <div class="content-description">自定义左侧菜单栏显示的模块</div>

                <div class="setting-group">
                  <div
                    v-for="module in allMenuModules"
                    :key="'menu-' + module.id"
                    class="setting-item"
                  >
                    <div class="setting-info">
                      <div class="setting-label">{{ module.definition.name }}</div>
                      <div class="setting-desc">
                        {{ module.definition.description || '显示在菜单栏中' }}
                      </div>
                    </div>
                    <label class="toggle-switch">
                      <input
                        type="checkbox"
                        :checked="module.visible"
                        :disabled="module.definition.isFixed"
                        @change="toggleMenuModule(module.id as ModuleId, !module.visible)"
                      >
                      <span class="toggle-slider"></span>
                    </label>
                  </div>
                </div>
              </div>

              <!-- 主页配置 -->
              <div v-if="activeMenu === 'home_layout'" class="content-section">
                <h3 class="content-title">主页设置</h3>
                <div class="content-description">自定义主页显示的模块概览，拖拽调整顺序</div>

                <div class="setting-group">
                  <div
                    v-for="module in allHomeModules"
                    :key="'home-' + module.id"
                    class="setting-item draggable-item"
                    :class="{
                      'dragging': draggedHomeModuleId === module.id,
                      'drag-over': dragOverHomeModuleId === module.id
                    }"
                    draggable="true"
                    @dragstart="onHomeModuleDragStart($event, module.id)"
                    @dragover="onHomeModuleDragOver($event, module.id)"
                    @dragleave="onHomeModuleDragLeave"
                    @drop="onHomeModuleDrop($event, module.id)"
                    @dragend="onHomeModuleDragEnd"
                  >
                    <div class="drag-handle">
                      <Menu :size="14" />
                    </div>
                    <div class="setting-info">
                      <div class="setting-label">{{ module.definition.name }}</div>
                      <div class="setting-desc">
                        {{ module.definition.description || '在主页显概览' }}
                      </div>
                    </div>
                    <label class="toggle-switch">
                      <input
                        type="checkbox"
                        :checked="module.visible"
                        @change="toggleHomeModule(module.id as ModuleId, !module.visible)"
                      >
                      <span class="toggle-slider"></span>
                    </label>
                  </div>
                </div>
              </div>

              <!-- 偏好设置 -->
              <div v-if="activeMenu === 'preferences'" class="content-section">
                <h3 class="content-title">偏好</h3>
                <div class="content-description">自定义你的使用体验</div>

                <div class="setting-group">
                  <div class="setting-item">
                    <div class="setting-info">
                      <div class="setting-label">主题</div>
                      <div class="setting-desc">选择明亮或暗黑主题</div>
                    </div>
                    <div class="setting-control">
                      <select class="setting-select">
                        <option>跟随系统</option>
                        <option>明亮</option>
                        <option>暗黑</option>
                      </select>
                    </div>
                  </div>

                  <div class="setting-item">
                    <div class="setting-info">
                      <div class="setting-label">语言</div>
                      <div class="setting-desc">选择界面语言</div>
                    </div>
                    <div class="setting-control">
                      <select class="setting-select">
                        <option>简体中文</option>
                        <option>English</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 图床配置 -->
              <div v-if="activeMenu === 'image_hosting'" class="content-section">
                <ImageHostConfigPanel />
              </div>

              <!-- 主线守护 -->
              <div v-if="activeMenu === 'main_quest_guardian'" class="content-section">
                <h3 class="content-title">主线守护</h3>
                <div class="content-description">定时检查今日主线（打卡）进度，未完成时全局弹窗提醒，专治摸鱼。</div>

                <div class="setting-group">
                  <div class="setting-item">
                    <div class="setting-info">
                      <div class="setting-label">开启主线守护</div>
                      <div class="setting-desc">开启后系统将定时检查任务进度</div>
                    </div>
                    <label class="toggle-switch">
                      <input
                        type="checkbox"
                        :checked="questGuardianStore.isEnabled"
                        @change="(e) => questGuardianStore.setEnabled((e.target as HTMLInputElement).checked)"
                      >
                      <span class="toggle-slider"></span>
                    </label>
                  </div>
                  
                  <div class="setting-item" :style="{ opacity: questGuardianStore.isEnabled ? 1 : 0.5, pointerEvents: questGuardianStore.isEnabled ? 'auto' : 'none' }">
                    <div class="setting-info">
                      <div class="setting-label">检查间隔时间</div>
                      <div class="setting-desc">多久检查一次进度并提醒（分钟）</div>
                    </div>
                    <div class="setting-control">
                      <select 
                        class="setting-select" 
                        :value="questGuardianStore.intervalMinutes"
                        @change="(e) => questGuardianStore.setIntervalMinutes(Number((e.target as HTMLSelectElement).value))"
                      >
                        <option :value="1">1 分钟 (测试用)</option>
                        <option :value="10">10 分钟</option>
                        <option :value="15">15 分钟</option>
                        <option :value="30">30 分钟</option>
                        <option :value="60">1 小时</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div class="setting-group" :style="{ opacity: questGuardianStore.isEnabled ? 1 : 0.5, pointerEvents: questGuardianStore.isEnabled ? 'auto' : 'none' }">
                  <div class="setting-item" style="border-bottom: none; padding-bottom: 0;">
                    <div class="setting-info" style="width: 100%;">
                      <div class="setting-label">守护寄语</div>
                      <div class="setting-desc">主线守护弹窗时随机展示的清新文案</div>
                      
                      <div class="quote-input-group mt-3">
                        <input 
                          type="text" 
                          v-model="newQuote" 
                          class="quote-input" 
                          placeholder="添加一条新的寄语..." 
                          @keyup.enter="addQuote"
                        />
                        <button class="quote-add-btn" @click="addQuote">
                          <Plus :size="16" />
                          添加
                        </button>
                      </div>
                      
                      <div class="quote-list mt-3">
                        <div v-for="(quote, index) in questGuardianStore.quotes" :key="index" class="quote-item">
                          <span class="quote-text">{{ quote }}</span>
                          <button class="quote-delete-btn" @click="removeQuote(index)" title="删除寄语">
                            <Trash2 :size="14" />
                          </button>
                        </div>
                        <div v-if="questGuardianStore.quotes.length === 0" class="quote-empty">
                          暂无寄语，将使用系统默认提示。
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 个人画像 -->
              <div v-if="activeMenu === 'persona'" class="content-section">
                <PersonaConfigPanel />
              </div>



              <!-- 回收站 -->
              <div v-if="activeMenu === 'recycle_bin'" class="content-section">
                <RecycleBinPanel />
              </div>
            </div>
          </div>
        </div>
      </transition>
    </div>
  </transition>
  </Teleport>
</template>

<style scoped lang="less">
// 遮罩层淡入淡出动画
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.25s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

// 弹窗滑入滑出动画
.modal-slide-enter-active,
.modal-slide-leave-active {
  transition: all 0.25s ease;
}

.modal-slide-enter-from,
.modal-slide-leave-to {
  opacity: 0;
  transform: scale(0.96);
}

.global-settings-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 99999;
  backdrop-filter: blur(8px);
}

.global-settings-modal {
  background-color: var(--color-bg-primary, #ffffff);
  border-radius: 12px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;

  @media (max-width: 768px) {
    border-radius: 8px;
    width: 95% !important;
    height: 90vh !important;
  }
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

  @media (max-width: 768px) {
    top: 16px;
    right: 20px;
  }
}

.close-icon {
  width: 18px;
  height: 18px;
}

.account-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--color-border, #e5e7eb);
  background-color: var(--color-bg-secondary, #f9fafb);
}

.settings-body {
  display: flex;
  flex: 1;
  overflow: hidden;

  @media (max-width: 768px) {
    flex-direction: column;
  }
}

// 左侧菜单
.settings-sidebar {
  width: 240px;
  background-color: var(--color-bg-secondary, #f9fafb);
  border-right: 1px solid var(--color-border, #e5e7eb);
  overflow-y: hidden; // Changed from auto to hidden to allow children to scroll
  padding: 16px 12px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;

  @media (max-width: 768px) {
    width: 100%;
    border-right: none;
    border-bottom: 1px solid var(--color-border, #e5e7eb);
    padding: 12px;
    max-height: 200px;
  }

  // 自定义滚动条
  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: var(--color-border, #e5e7eb);
    border-radius: 3px;

    &:hover {
      background: var(--color-text-tertiary, #9ca3af);
    }
  }
}

.sidebar-section {
  margin-bottom: 4px;

  &:last-child {
    margin-bottom: 0;
  }
}

.settings-menu-sections {
  flex: 1;
  overflow-y: auto;
}

.settings-section {
  margin-bottom: 16px;
}

.section-title {
  padding: 8px 12px 4px;
  font-size: 12px;
  font-weight: 600;
  color: #888;
  text-transform: uppercase;
  letter-spacing: 0.5px;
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
}

// 用户头像菜单项
.user-menu-item {
  margin-bottom: 12px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--color-border, #e5e7eb);

  .user-avatar {
    width: 32px;
    height: 32px;
    background-color: var(--color-primary, #f08080);
    color: white;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    font-weight: bold;
    flex-shrink: 0;
    overflow: hidden;
  }

  .avatar-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.submenu-list {
  margin-left: 26px;
  margin-top: 2px;
  margin-bottom: 4px;
}

.submenu-item {
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.15s;
  color: var(--color-text-tertiary, #9ca3af);
  font-size: 13px;
  margin-bottom: 2px;

  &:hover {
    background-color: var(--color-bg-hover, rgba(0, 0, 0, 0.05));
    color: var(--color-text-secondary, #6b7280);
  }

  &.active {
    background-color: var(--color-bg-active, rgba(240, 128, 128, 0.08));
    color: var(--color-primary, #f08080);
    font-weight: 500;
  }
}

// 右侧内容区域
.settings-content {
  flex: 1;
  overflow-y: auto;
  padding: 32px 40px;
  background-color: var(--color-bg-primary, #ffffff);

  @media (max-width: 1024px) {
    padding: 24px 28px;
  }

  @media (max-width: 768px) {
    padding: 20px;
  }

  // 自定义滚动条
  &::-webkit-scrollbar {
    width: 8px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: var(--color-border, #e5e7eb);
    border-radius: 4px;

    &:hover {
      background: var(--color-text-tertiary, #9ca3af);
    }
  }
}

.content-section {
  max-width: 100%;
}

.content-title {
  margin: 0 0 8px 0;
  font-size: 28px;
  font-weight: 700;
  color: var(--color-text-primary, #1f2937);

  @media (max-width: 768px) {
    font-size: 24px;
  }
}

.content-description {
  margin: 0 0 32px 0;
  font-size: 14px;
  color: var(--color-text-secondary, #6b7280);
  line-height: 1.6;

  @media (max-width: 768px) {
    margin-bottom: 24px;
  }
}

.setting-group {
  margin-bottom: 32px;

  &:last-child {
    margin-bottom: 0;
  }
}

.mt-3 {
  margin-top: 12px;
}

.quote-input-group {
  display: flex;
  gap: 8px;
  width: 100%;
}

.quote-input {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 6px;
  background-color: var(--color-bg-primary, #ffffff);
  color: var(--color-text-primary, #1f2937);
  font-size: 14px;
  transition: border-color 0.2s;
  
  &:focus {
    outline: none;
    border-color: var(--color-primary, #10b981);
  }
}

.quote-add-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 16px;
  background-color: var(--color-primary, #10b981);
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    filter: brightness(1.1);
  }
}

.quote-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 200px;
  overflow-y: auto;
  
  &::-webkit-scrollbar {
    width: 6px;
  }
  
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  
  &::-webkit-scrollbar-thumb {
    background: var(--color-border, #e5e7eb);
    border-radius: 3px;
  }
}

.quote-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background-color: var(--color-bg-primary, #ffffff);
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 4px;
  
  &:hover {
    .quote-delete-btn {
      opacity: 1;
    }
  }
}

.quote-text {
  font-size: 13px;
  color: var(--color-text-secondary, #4b5563);
  line-height: 1.4;
  word-break: break-all;
}

.quote-delete-btn {
  opacity: 0.5;
  background: none;
  border: none;
  color: var(--color-text-tertiary, #9ca3af);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  
  &:hover {
    background-color: rgba(239, 68, 68, 0.1);
    color: #ef4444;
    opacity: 1;
  }
}

.quote-empty {
  padding: 12px;
  text-align: center;
  font-size: 13px;
  color: var(--color-text-tertiary, #9ca3af);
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

  @media (max-width: 768px) {
    padding: 14px 0;
    gap: 16px;
    flex-wrap: wrap;
  }

  // 拖拽样式
  &.draggable-item {
    padding: 12px 16px;
    margin: 4px 0;
    border-radius: 8px;
    border: 1px solid transparent;
    background: var(--color-bg-primary, #ffffff);
    cursor: grab;
    transition: all 0.15s ease;

    &:hover {
      background: var(--color-bg-hover, rgba(0, 0, 0, 0.02));
    }

    &.dragging {
      opacity: 0.5;
      cursor: grabbing;
    }

    &.drag-over {
      border-color: var(--color-primary, #f08080);
      background: rgba(240, 128, 128, 0.05);
    }
  }
}

.drag-handle {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-tertiary, #9ca3af);
  cursor: grab;
  flex-shrink: 0;

  &:hover {
    color: var(--color-text-secondary, #6b7280);
  }
}

.setting-label {
  font-size: 15px;
  font-weight: 500;
  color: var(--color-text-primary, #1f2937);
  min-width: 100px;
  flex-shrink: 0;

  @media (max-width: 768px) {
    min-width: 80px;
    font-size: 14px;
  }
}

.setting-content {
  flex: 1;
  min-width: 0;
}

.setting-value {
  font-size: 15px;
  color: var(--color-text-secondary, #6b7280);
  line-height: 1.5;

  @media (max-width: 768px) {
    font-size: 14px;
  }
}

.setting-info {
  flex: 1;
  min-width: 0;
}

.setting-desc {
  font-size: 13px;
  color: var(--color-text-secondary, #6b7280);
  line-height: 1.5;
}

.setting-input {
  width: 100%;
  padding: 8px 12px;
  background-color: var(--color-bg-secondary, #f9fafb);
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 6px;
  font-size: 15px;
  color: var(--color-text-primary, #1f2937);
  transition: all 0.2s;

  &:hover {
    border-color: var(--color-text-tertiary, #9ca3af);
  }

  &:focus {
    outline: none;
    border-color: var(--color-primary, #f08080);
    box-shadow: 0 0 0 3px rgba(240, 128, 128, 0.1);
    background-color: var(--color-bg-primary, #ffffff);
  }

  @media (max-width: 768px) {
    font-size: 14px;
  }
}

.setting-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.setting-control {
  flex-shrink: 0;
}

.setting-select {
  padding: 6px 32px 6px 12px;
  background-color: var(--color-bg-secondary, #f9fafb);
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 6px;
  font-size: 14px;
  color: var(--color-text-primary, #1f2937);
  cursor: pointer;
  transition: all 0.2s;
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236b7280' d='M6 9L1 4h10z'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 10px center;
  min-width: 140px;

  &:hover {
    border-color: var(--color-text-tertiary, #9ca3af);
  }

  &:focus {
    outline: none;
    border-color: var(--color-primary, #f08080);
    box-shadow: 0 0 0 3px rgba(240, 128, 128, 0.1);
  }
}

.setting-action-btn {
  padding: 6px 16px;
  background-color: transparent;
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-secondary, #6b7280);
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;

  &:hover {
    background-color: var(--color-bg-hover, rgba(0, 0, 0, 0.05));
    border-color: var(--color-text-tertiary, #9ca3af);
    color: var(--color-text-primary, #1f2937);
  }

  &:active {
    transform: scale(0.98);
  }

  &.cancel {
    color: var(--color-text-secondary, #6b7280);

    &:hover {
      background-color: var(--color-bg-hover, rgba(0, 0, 0, 0.05));
      border-color: var(--color-text-tertiary, #9ca3af);
    }
  }

  &.save {
    background-color: var(--color-primary, #f08080);
    border-color: var(--color-primary, #f08080);
    color: white;

    &:hover {
      opacity: 0.9;
    }
  }
}

// Toggle Switch
.toggle-switch {
  position: relative;
  display: inline-block;
  width: 44px;
  height: 24px;
  flex-shrink: 0;

  input {
    opacity: 0;
    width: 0;
    height: 0;

    &:checked + .toggle-slider {
      background-color: var(--color-primary, #f08080);

      &:before {
        transform: translateX(20px);
      }
    }

    &:focus + .toggle-slider {
      box-shadow: 0 0 0 3px rgba(240, 128, 128, 0.1);
    }
  }
}

.toggle-slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: var(--color-border, #e5e7eb);
  transition: all 0.2s;
  border-radius: 24px;

  &:before {
    position: absolute;
    content: "";
    height: 18px;
    width: 18px;
    left: 3px;
    bottom: 3px;
    background-color: white;
    transition: all 0.2s;
    border-radius: 50%;
  }
}

// 个人资料头像显示
.profile-avatar {
  margin-top: 8px;
}

.profile-avatar-img {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--color-border, #e5e7eb);
}

.profile-avatar-placeholder {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background-color: var(--color-primary, #f08080);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  font-weight: bold;
  border: 2px solid var(--color-border, #e5e7eb);
}
</style>

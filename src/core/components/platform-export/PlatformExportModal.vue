<template>
  <Teleport to="body">
    <div v-if="visible" class="platform-export-overlay" @click.self="handleClose">
      <div class="platform-export-modal">
        <!-- Header with Tabs -->
        <div class="modal-header">
          <div class="platform-tabs">
            <button 
              v-for="tab in availableTabs" 
              :key="tab.id"
              class="platform-tab"
              :class="{ active: activeTab === tab.id }"
              @click="activeTab = tab.id"
            >
              <span class="tab-icon">{{ tab.icon }}</span>
              <span class="tab-name">{{ tab.name }}</span>
            </button>
          </div>
          <button @click="handleClose" class="close-btn" aria-label="关闭">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
        
        <!-- Dynamic Panel -->
        <div class="panel-container">
          <WechatExportPanel 
            v-if="activeTab === 'wechat'"
            :html="html"
            :themes="wechatThemes"
            :default-theme-id="defaultWechatThemeId"
            @add-theme="$emit('wechat:add-theme')"
            @save-theme="$emit('wechat:save-theme', $event)"
            @delete-theme="$emit('wechat:delete-theme', $event)"
            @rename-theme="(id, name) => $emit('wechat:rename-theme', id, name)"
            @copy="$emit('wechat:copy', $event)"
            @set-default-theme="$emit('wechat:set-default-theme', $event)"
          />
          
          <XiaohongshuExportPanel
            v-else-if="activeTab === 'xiaohongshu'"
            :html="html"
            :themes="xiaohongshuThemes"
            :wechatThemes="wechatThemes"
            :default-theme-id="defaultXiaohongshuThemeId"
            @add-theme="$emit('xiaohongshu:add-theme')"
            @save-theme="$emit('xiaohongshu:save-theme', $event)"
            @delete-theme="$emit('xiaohongshu:delete-theme', $event)"
            @rename-theme="(id, name) => $emit('xiaohongshu:rename-theme', id, name)"
            @copy="$emit('xiaohongshu:copy', $event)"
            @set-default-theme="$emit('xiaohongshu:set-default-theme', $event)"
          />


          
          <!-- Placeholder for future platforms -->
          <div v-else class="coming-soon">
            <span class="coming-soon-icon">🚧</span>
            <p>{{ getTabName(activeTab) }} 导出功能即将上线</p>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import WechatExportPanel from './wechat/WechatExportPanel.vue';
import XiaohongshuExportPanel from './xiaohongshu/XiaohongshuExportPanel.vue';
import type { WechatTheme } from './wechat/themes';
import type { XiaohongshuTheme } from './xiaohongshu/XiaohongshuExportPanel.vue';

// 平台 Tab 定义
interface PlatformTab {
  id: string;
  name: string;
  icon: string;
  enabled: boolean;
}

const allTabs: PlatformTab[] = [
  { id: 'wechat', name: '微信公众号', icon: '💬', enabled: true },
  { id: 'xiaohongshu', name: '小红书', icon: '📕', enabled: true },
  { id: 'twitter', name: 'X (Twitter)', icon: '𝕏', enabled: false },
  { id: 'zhihu', name: '知乎', icon: '知', enabled: false },
  { id: 'toutiao', name: '今日头条', icon: '📰', enabled: false },
  { id: 'juejin', name: '掘金', icon: '💎', enabled: false },
  { id: 'csdn', name: 'CSDN', icon: '🖥️', enabled: false },
];

// 只显示已启用的 Tab
const availableTabs = allTabs.filter(tab => tab.enabled);

// Props
const props = withDefaults(defineProps<{
  visible: boolean;
  html: string;
  // 微信相关
  wechatThemes?: WechatTheme[];
  defaultWechatThemeId?: string;
  // 小红书相关
  xiaohongshuThemes?: XiaohongshuTheme[];
  defaultXiaohongshuThemeId?: string;
}>(), {
  wechatThemes: () => [],
  defaultWechatThemeId: 'original',
  xiaohongshuThemes: () => [],
  defaultXiaohongshuThemeId: 'fresh',
});

// Emits
const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  // 微信事件
  (e: 'wechat:add-theme'): void;
  (e: 'wechat:save-theme', theme: WechatTheme): void;
  (e: 'wechat:delete-theme', themeId: string): void;
  (e: 'wechat:rename-theme', themeId: string, newName: string): void;
  (e: 'wechat:copy', result: { success: boolean; message: string; html?: string }): void;
  (e: 'wechat:set-default-theme', themeId: string): void;
  // 小红书事件
  (e: 'xiaohongshu:add-theme'): void;
  (e: 'xiaohongshu:save-theme', theme: XiaohongshuTheme): void;
  (e: 'xiaohongshu:delete-theme', themeId: string): void;
  (e: 'xiaohongshu:rename-theme', themeId: string, newName: string): void;
  (e: 'xiaohongshu:copy', result: { success: boolean; message: string }): void;
  (e: 'xiaohongshu:set-default-theme', themeId: string): void;
}>();

// State
const activeTab = ref('wechat');

// Methods
const handleClose = () => {
  emit('update:visible', false);
};

const getTabName = (tabId: string) => {
  return allTabs.find(t => t.id === tabId)?.name || tabId;
};

// Reset to first tab when modal opens
watch(() => props.visible, (newVal) => {
  if (newVal) {
    activeTab.value = availableTabs[0]?.id || 'wechat';
  }
});
</script>

<style scoped>
.platform-export-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.platform-export-modal {
  width: 94vw;
  max-width: 1280px;
  height: 88vh;
  background: var(--color-bg-primary, #fff);
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.2);
}

/* Header with Tabs */
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  border-bottom: 1px solid var(--color-border, #f0f0f0);
  background: var(--color-bg-secondary, #fafafa);
}

.platform-tabs {
  display: flex;
  gap: 4px;
}

.platform-tab {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border: none;
  background: transparent;
  border-radius: 10px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-secondary, #666);
  transition: all 0.2s;
}

.platform-tab:hover {
  background: var(--color-bg-hover, #f0f0f0);
  color: var(--color-text-primary, #333);
}

.platform-tab.active {
  background: var(--color-bg-primary, #fff);
  color: #00bb7a;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.tab-icon {
  font-size: 16px;
}

.tab-name {
  font-size: 14px;
}

.close-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: var(--color-bg-primary, #fff);
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-secondary, #666);
  transition: all 0.2s;
}

.close-btn:hover {
  background: var(--color-bg-hover, #eee);
  color: var(--color-text-primary, #333);
}

/* Panel Container */
.panel-container {
  flex: 1;
  overflow: hidden;
}

/* Coming Soon */
.coming-soon {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--color-text-tertiary, #999);
}

.coming-soon-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.coming-soon p {
  font-size: 16px;
}
</style>

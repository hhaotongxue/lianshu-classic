<template>
  <Teleport to="body">
    <div v-if="visible" class="wechat-export-overlay" @click.self="handleClose">
      <div class="wechat-export-modal">
        <!-- Header -->
        <div class="modal-header">
          <div class="header-left">
            <span class="header-icon">🌿</span>
            <span class="header-title">微信公众号导出</span>
          </div>
          <button @click="handleClose" class="close-btn" aria-label="关闭">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
        
        <!-- Main Content -->
        <div class="modal-main">
          <!-- 左侧：样式列表 -->
          <div class="theme-list-panel">
            <div class="theme-list-header">
              <span class="theme-list-title">📁 我的样式</span>
              <button class="add-theme-btn" @click="handleAddTheme" title="新增样式">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 5v14M5 12h14"/>
                </svg>
              </button>
            </div>
            
            <!-- 内置样式 -->
            <div class="theme-group">
              <div class="theme-group-label">内置样式</div>
              <div
                v-for="theme in builtInThemes"
                :key="theme.id"
                class="theme-item"
                :class="{ active: selectedThemeId === theme.id }"
                @click="selectTheme(theme)"
              >
                <span class="theme-radio"></span>
                <span class="theme-name">{{ theme.name }}</span>
              </div>
            </div>
            
            <!-- 用户自定义样式 -->
            <div v-if="userThemes.length > 0" class="theme-group">
              <div class="theme-group-label">自定义样式</div>
              <div
                v-for="theme in userThemes"
                :key="theme.id"
                class="theme-item"
                :class="{ active: selectedThemeId === theme.id }"
                @click="selectTheme(theme)"
              >
                <span class="theme-radio"></span>
                <!-- 可编辑的名称 -->
                <input 
                  v-if="editingThemeId === theme.id"
                  ref="renameInputRef"
                  v-model="editingThemeName"
                  class="theme-name-input"
                  @blur="confirmRename(theme)"
                  @keyup.enter="confirmRename(theme)"
                  @keyup.esc="cancelRename"
                  @click.stop
                />
                <span 
                  v-else 
                  class="theme-name" 
                  @dblclick.stop="startRename(theme)"
                  title="双击重命名"
                >{{ theme.name }}</span>
                <button 
                  class="theme-action-btn default-btn"
                  :class="{ 'is-default': theme.id === props.defaultThemeId }"
                  @click.stop="handleSetDefaultTheme(theme.id)"
                  :title="theme.id === props.defaultThemeId ? '当前默认' : '设为默认'"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" :fill="theme.id === props.defaultThemeId ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                  </svg>
                </button>
                <button 
                  class="theme-action-btn delete-btn" 
                  @click.stop="handleDeleteTheme(theme)"
                  title="删除"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M18 6L6 18M6 6l12 12"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
          
          <!-- 中间：预览面板 -->
          <div class="preview-panel">
            <div class="iphone-frame">
              <div class="iphone-notch">
                <div class="dynamic-island"></div>
              </div>
              
              <div class="iphone-status-bar">
                <span class="status-time">10:07</span>
                <div class="status-right">
                  <span class="status-signal"><i></i><i></i><i></i><i></i></span>
                  <span class="status-wifi">
                    <svg width="15" height="11" viewBox="0 0 15 11" fill="currentColor">
                      <path d="M7.5 2.5C9.5 2.5 11.3 3.3 12.6 4.6L14 3.2C12.3 1.5 10 0.5 7.5 0.5S2.7 1.5 1 3.2L2.4 4.6C3.7 3.3 5.5 2.5 7.5 2.5Z"/>
                      <path d="M7.5 5.5C8.9 5.5 10.1 6 11 7L12.4 5.6C11.1 4.3 9.4 3.5 7.5 3.5S3.9 4.3 2.6 5.6L4 7C4.9 6 6.1 5.5 7.5 5.5Z"/>
                      <path d="M7.5 8.5C8.3 8.5 9 8.8 9.5 9.3L7.5 11.3L5.5 9.3C6 8.8 6.7 8.5 7.5 8.5Z"/>
                    </svg>
                  </span>
                  <span class="status-battery">
                    <span class="battery-level"></span>
                  </span>
                </div>
              </div>
              
              <div class="wechat-navbar">
                <span class="nav-back">‹</span>
                <span class="nav-title"></span>
                <span class="nav-more">•••</span>
              </div>
              
              <div class="iphone-content" v-html="previewHtml"></div>
              
              <div class="iphone-home-indicator"></div>
            </div>
          </div>
          
          <!-- 右侧：CSS 编辑器面板 -->
          <div class="editor-panel">
            <div class="editor-panel-header">
              <span class="editor-title">样式代码</span>
              <span class="editor-hint">CSS</span>
            </div>
            <div class="css-editor">
              <Codemirror
                v-model="customCss"
                :style="{ height: '100%' }"
                :autofocus="false"
                :indent-with-tab="true"
                :tab-size="2"
                :extensions="codemirrorExtensions"
                placeholder="/* 在这里编辑 CSS 样式 */"
              />
            </div>
          </div>
        </div>
        
        <!-- 删除确认弹窗 -->
        <div v-if="showDeleteConfirm" class="delete-confirm-overlay">
          <div class="delete-confirm-dialog">
            <div class="delete-confirm-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/>
                <line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
            </div>
            <div class="delete-confirm-text">确定删除样式「{{ deleteTargetTheme?.name }}」吗？</div>
            <div class="delete-confirm-actions">
              <button class="btn btn-secondary" @click="cancelDelete">取消</button>
              <button class="btn btn-danger" @click="confirmDelete">删除</button>
            </div>
          </div>
        </div>
        
        <!-- Footer -->
        <div class="modal-footer">
          <button 
            v-if="isEditingCustomTheme" 
            @click="handleSaveTheme" 
            class="btn btn-secondary"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
              <polyline points="17,21 17,13 7,13 7,21"/>
              <polyline points="7,3 7,8 15,8"/>
            </svg>
            保存样式
          </button>
          <button @click="handleCopy" class="btn btn-primary" :disabled="isCopying">
            <svg v-if="!isCopying" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
            </svg>
            <span v-if="isCopying">复制中...</span>
            <span v-else>{{ copyStatus || '复制到微信' }}</span>
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch, computed, nextTick } from 'vue';
// 从 lianshu-editor 导入核心工具函数和内置主题
import {
  generateWechatPreviewHtml,
  copyHtmlToWechat,
  getAvailableWechatThemes,
  type WechatTheme
} from 'lianshu-editor';

// 获取内置主题
const builtInThemes = getAvailableWechatThemes();

// CodeMirror 相关导入
import { Codemirror } from 'vue-codemirror';
import { css } from '@codemirror/lang-css';
import { EditorView } from '@codemirror/view';

// CodeMirror 扩展配置
const codemirrorExtensions = [
  css(),
  EditorView.lineWrapping,
  EditorView.theme({
    '&': { fontSize: '13px' },
    '.cm-content': { fontFamily: "'SF Mono', 'Monaco', 'Menlo', 'Consolas', monospace" },
  })
];

// 导出类型供外部使用
export type { WechatTheme };

// ============================================
// Props & Emits
// ============================================
const props = withDefaults(defineProps<{
  visible: boolean;
  html: string;
  themes?: WechatTheme[];
  defaultThemeId?: string;
}>(), {
  themes: () => [],
  defaultThemeId: 'original'
});

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'copy', result: { success: boolean; message: string; html?: string }): void;
  (e: 'save-theme', theme: WechatTheme): void;
  (e: 'delete-theme', themeId: string): void;
  (e: 'add-theme'): void;
  (e: 'rename-theme', themeId: string, newName: string): void;
  (e: 'set-default-theme', themeId: string): void;
}>();


// ============================================
// State
// ============================================
const selectedThemeId = ref('original');
const customCss = ref('');
const previewHtml = ref('');
const isCopying = ref(false);
const copyStatus = ref('');

// 重命名相关
const editingThemeId = ref<string | null>(null);
const editingThemeName = ref('');
const renameInputRef = ref<HTMLInputElement | null>(null);

// 用户自定义样式列表
const userThemes = computed(() => props.themes || []);

// 当前是否在编辑自定义样式
const isEditingCustomTheme = computed(() => {
  const theme = [...builtInThemes, ...userThemes.value].find(t => t.id === selectedThemeId.value);
  return theme && !theme.isBuiltIn;
});

// ============================================
// 方法
// ============================================

// 选择样式
const selectTheme = (theme: WechatTheme) => {
  selectedThemeId.value = theme.id;
  customCss.value = theme.css;
  updatePreview();
};

// 新增样式
const handleAddTheme = () => {
  emit('add-theme');
};

// 删除相关
const showDeleteConfirm = ref(false);
const deleteTargetTheme = ref<WechatTheme | null>(null);

// 请求删除
const handleDeleteTheme = (theme: WechatTheme) => {
  deleteTargetTheme.value = theme;
  showDeleteConfirm.value = true;
};

// 确认删除
const confirmDelete = () => {
  if (deleteTargetTheme.value) {
    emit('delete-theme', deleteTargetTheme.value.id);
    if (selectedThemeId.value === deleteTargetTheme.value.id) {
      selectTheme(builtInThemes[0]);
    }
  }
  showDeleteConfirm.value = false;
  deleteTargetTheme.value = null;
};

// 取消删除
const cancelDelete = () => {
  showDeleteConfirm.value = false;
  deleteTargetTheme.value = null;
};

// 开始重命名
const startRename = (theme: WechatTheme) => {
  editingThemeId.value = theme.id;
  editingThemeName.value = theme.name;
  nextTick(() => {
    // 使用 setTimeout 确保 DOM 完全更新
    setTimeout(() => {
      if (renameInputRef.value) {
        renameInputRef.value.focus();
        renameInputRef.value.select();
      }
    }, 0);
  });
};

// 确认重命名
const confirmRename = (theme: WechatTheme) => {
  if (editingThemeName.value.trim() && editingThemeName.value !== theme.name) {
    emit('rename-theme', theme.id, editingThemeName.value.trim());
  }
  editingThemeId.value = null;
};

// 取消重命名
const cancelRename = () => {
  editingThemeId.value = null;
};

// 保存样式
const handleSaveTheme = () => {
  const currentTheme = userThemes.value.find(t => t.id === selectedThemeId.value);
  if (currentTheme) {
    emit('save-theme', {
      ...currentTheme,
      css: customCss.value
    });
  }
};

// 更新预览
const updatePreview = () => {
  if (!props.html) {
    previewHtml.value = '<p style="color: #999; text-align: center; padding: 40px 0;">暂无内容</p>';
    return;
  }

  try {
    previewHtml.value = generateWechatPreviewHtml(props.html, customCss.value);
  } catch (e) {
    console.warn('[WeChat Preview] 预览生成失败:', e);
    previewHtml.value = `<p style="color: #e00; text-align: center; padding: 40px 0;">预览生成失败</p>`;
  }
};

// 关闭弹窗
const handleClose = () => {
  emit('update:visible', false);
};

// 复制到微信
const handleCopy = async () => {
  if (isCopying.value) return;

  isCopying.value = true;
  copyStatus.value = '';

  try {
    const result = await copyHtmlToWechat(props.html, customCss.value);

    if (result.success) {
      copyStatus.value = '✓ 已复制';
      emit('copy', result);
      setTimeout(() => { copyStatus.value = ''; }, 2000);
    } else {
      copyStatus.value = '✗ 失败';
      emit('copy', result);
    }
  } catch (error) {
    copyStatus.value = '✗ 失败';
    console.error('[WeChat Export] Copy failed:', error);
    emit('copy', { success: false, message: error instanceof Error ? error.message : '复制失败' });
  } finally {
    isCopying.value = false;
  }
};

// 设为默认样式
const handleSetDefaultTheme = (themeId: string) => {
  emit('set-default-theme', themeId);
};

// ============================================
// Watchers
// ============================================
watch(customCss, () => {
  updatePreview();
});

watch(() => props.visible, (newVal) => {
  if (newVal) {
    // 选中默认样式
    const defaultTheme = [...builtInThemes, ...userThemes.value].find(t => t.id === props.defaultThemeId);
    if (defaultTheme) {
      selectTheme(defaultTheme);
    } else {
      selectTheme(builtInThemes[0]);
    }
    updatePreview();
  }
});

watch(() => props.html, () => {
  if (props.visible) {
    updatePreview();
  }
});
</script>

<style scoped>
/* ==========================================
   整体布局
   ========================================== */
.wechat-export-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.wechat-export-modal {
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

/* ==========================================
   Header
   ========================================== */
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--color-border, #f0f0f0);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.header-icon {
  font-size: 20px;
}

.header-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary, #1a1a1a);
}

.close-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: var(--color-bg-tertiary, #f5f5f5);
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

/* ==========================================
   Main Content
   ========================================== */
.modal-main {
  flex: 1;
  display: flex;
  overflow: hidden;
}

/* ==========================================
   左侧：样式列表
   ========================================== */
.theme-list-panel {
  width: 180px;
  margin: 12px 0 12px 12px;
  border-radius: 16px;
  border: 1px solid var(--color-border, #e8e8e8);
  display: flex;
  flex-direction: column;
  background: var(--color-bg-secondary, #fafafa);
  overflow: hidden;
}

.theme-list-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid var(--color-border, #f0f0f0);
}

.theme-list-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text-primary, #333);
}

.add-theme-btn {
  width: 28px;
  height: 28px;
  border: 1px dashed var(--color-border, #ccc);
  background: var(--color-bg-primary, #fff);
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-tertiary, #999);
  transition: all 0.2s;
}

.add-theme-btn:hover {
  border-color: #00bb7a;
  color: #00bb7a;
  background: #f0fff8;
}

.theme-group {
  padding: 12px 0;
}

.theme-group-label {
  padding: 0 16px 8px;
  font-size: 11px;
  color: var(--color-text-tertiary, #999);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.theme-item {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  cursor: pointer;
  transition: background 0.15s;
  gap: 10px;
}

.theme-item:hover {
  background: var(--color-bg-hover, #f0f0f0);
}

.theme-item.active {
  background: var(--color-bg-active, rgba(0, 187, 122, 0.15));
}

.theme-radio {
  width: 14px;
  height: 14px;
  border: 2px solid var(--color-border, #ccc);
  border-radius: 50%;
  flex-shrink: 0;
  position: relative;
  transition: all 0.2s;
}

.theme-item.active .theme-radio {
  border-color: #00bb7a;
}

.theme-item.active .theme-radio::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 6px;
  height: 6px;
  background: #00bb7a;
  border-radius: 50%;
}

.theme-name {
  flex: 1;
  font-size: 13px;
  color: var(--color-text-primary, #333);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.theme-name-input {
  flex: 1;
  max-width: 100px;
  font-size: 13px;
  padding: 2px 6px;
  margin-right: 4px;
  border: 1px solid #00bb7a;
  border-radius: 4px;
  outline: none;
  background: var(--color-bg-primary, #fff);
  color: var(--color-text-primary, #333);
}

.theme-action-btn {
  width: 22px;
  height: 22px;
  border: none;
  background: transparent;
  cursor: pointer;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: all 0.15s;
  color: var(--color-text-tertiary, #999);
}

.theme-item:hover .theme-action-btn {
  opacity: 1;
}

.theme-action-btn.is-default {
  opacity: 1;
  color: #f59e0b;
}

.default-btn:hover {
  color: #f59e0b;
  background: #fff8e6;
}

.delete-btn:hover {
  background: #fee;
  color: #e00;
}

/* ==========================================
   中间：预览面板
   ========================================== */
.preview-panel {
  flex: 1;
  padding: 0;
  margin: 12px;
  border-radius: 16px;
  /* 苹果风格渐变背景 - 浅色主题 */
  background: linear-gradient(160deg, 
    #c3dfc5 0%, 
    #d4e5d6 25%, 
    #e8f0f0 50%, 
    #d8e3f0 75%, 
    #c5d5e8 100%
  );
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
}

/* 深色主题渐变背景 */
:root.dark .preview-panel,
.dark .preview-panel,
[data-theme="dark"] .preview-panel {
  background: linear-gradient(160deg, 
    #1a2a1f 0%, 
    #1e2d28 25%, 
    #1a2530 50%, 
    #1e2538 75%, 
    #1a2535 100%
  );
}

.iphone-frame {
  width: 375px;
  height: 812px;
  background: #fff;
  border-radius: 50px;
  box-shadow: 
    0 0 0 10px #1a1a1a,
    0 0 0 12px #333,
    0 20px 50px rgba(0, 0, 0, 0.3);
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
  flex-shrink: 0;
  transform: scale(0.78);
  transform-origin: center center;
}

.iphone-notch {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
}

.dynamic-island {
  width: 120px;
  height: 34px;
  background: #000;
  border-radius: 20px;
}

.iphone-status-bar {
  height: 54px;
  padding: 14px 24px 0;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  background: #fff;
  font-size: 14px;
  font-weight: 600;
  color: #000;
}

.status-time {
  font-size: 15px;
  font-weight: 600;
}

.status-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.status-signal {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 12px;
}

.status-signal i {
  display: block;
  width: 3px;
  background: #000;
  border-radius: 1px;
}

.status-signal i:nth-child(1) { height: 4px; }
.status-signal i:nth-child(2) { height: 6px; }
.status-signal i:nth-child(3) { height: 8px; }
.status-signal i:nth-child(4) { height: 10px; }

.status-wifi {
  display: flex;
  align-items: center;
  color: #000;
}

.status-battery {
  display: flex;
  align-items: center;
  gap: 3px;
  position: relative;
}

.status-battery::before {
  content: '';
  width: 22px;
  height: 11px;
  border: 1.5px solid #34c759;
  border-radius: 3px;
  display: block;
}

.status-battery::after {
  content: '';
  width: 2px;
  height: 5px;
  background: #34c759;
  border-radius: 0 1px 1px 0;
  position: absolute;
  right: -2px;
  top: 50%;
  transform: translateY(-50%);
}

.battery-level {
  position: absolute;
  left: 3px;
  top: 50%;
  transform: translateY(-50%);
  width: 18px;
  height: 7px;
  background: #34c759;
  border-radius: 1px;
}

.wechat-navbar {
  height: 44px;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  border-bottom: 0.5px solid #e5e5e5;
}

.nav-back {
  font-size: 28px;
  font-weight: 300;
  color: #000;
  line-height: 1;
}

.nav-title {
  flex: 1;
  text-align: center;
  font-size: 17px;
  font-weight: 600;
}

.nav-more {
  font-size: 16px;
  color: #000;
  letter-spacing: 2px;
}

.iphone-content {
  flex: 1;
  overflow-y: auto;
  background: #fff;
  -webkit-overflow-scrolling: touch;
  padding: 0 16px;
}

.iphone-home-indicator {
  height: 34px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 8px;
  background: #fff;
}

.iphone-home-indicator::after {
  content: '';
  width: 134px;
  height: 5px;
  background: #000;
  border-radius: 3px;
}

/* ==========================================
   右侧：CSS 编辑器
   ========================================== */
.editor-panel {
  width: 420px;
  margin: 12px 12px 12px 0;
  border-radius: 16px;
  border: 1px solid var(--color-border, #e8e8e8);
  display: flex;
  flex-direction: column;
  background: var(--color-bg-primary, #fff);
  overflow: hidden;
}

.editor-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid var(--color-border, #f0f0f0);
}

.editor-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text-primary, #333);
}

.editor-hint {
  font-size: 11px;
  color: var(--color-text-tertiary, #999);
  background: var(--color-bg-tertiary, #f5f5f5);
  padding: 2px 8px;
  border-radius: 4px;
  font-family: monospace;
}

.css-editor {
  flex: 1;
  padding: 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* CodeMirror 容器样式 */
.css-editor :deep(.v-codemirror) {
  height: 100%;
  border: 1px solid var(--color-border, #e8e8e8);
  border-radius: 10px;
  overflow: hidden;
  transition: all 0.2s;
}

.css-editor :deep(.v-codemirror:focus-within) {
  border-color: #00bb7a;
  box-shadow: 0 0 0 3px rgba(0, 187, 122, 0.1);
}

.css-editor :deep(.cm-editor) {
  height: 100%;
  background: var(--color-bg-primary, #fff);
}

.css-editor :deep(.cm-scroller) {
  overflow: auto;
}

.css-editor :deep(.cm-gutters) {
  background: var(--color-bg-secondary, #fafafa);
  border-right: 1px solid var(--color-border, #e8e8e8);
  color: var(--color-text-tertiary, #999);
}

.css-editor :deep(.cm-activeLineGutter) {
  background: var(--color-bg-hover, #f0f0f0);
}

.css-editor :deep(.cm-activeLine) {
  background: var(--color-bg-hover, rgba(0, 0, 0, 0.03));
}

.css-editor :deep(.cm-content) {
  color: var(--color-text-primary, #333);
}

/* ==========================================
   Footer
   ========================================== */
.modal-footer {
  padding: 14px 20px;
  border-top: 1px solid var(--color-border, #f0f0f0);
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border: none;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-secondary {
  background: var(--color-bg-tertiary, #f5f5f5);
  color: var(--color-text-primary, #333);
}

.btn-secondary:hover {
  background: var(--color-bg-hover, #eee);
}

.btn-primary {
  background: #00bb7a;
  color: #fff;
}

.btn-primary:hover:not(:disabled) {
  background: #00a56d;
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* ==========================================
   删除确认弹窗
   ========================================== */
.delete-confirm-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  border-radius: 16px;
}

.delete-confirm-dialog {
  background: var(--color-bg-primary, #fff);
  border-radius: 12px;
  padding: 24px;
  width: 320px;
  text-align: center;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
}

.delete-confirm-icon {
  width: 48px;
  height: 48px;
  margin: 0 auto 16px;
  background: #fff3cd;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #d97706;
}

.delete-confirm-text {
  font-size: 15px;
  color: var(--color-text-primary, #333);
  margin-bottom: 20px;
  line-height: 1.5;
}

.delete-confirm-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
}

.btn-danger {
  background: #ef4444;
  color: #fff;
}

.btn-danger:hover {
  background: #dc2626;
}
</style>

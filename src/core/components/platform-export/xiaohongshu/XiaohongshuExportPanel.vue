<template>
  <div class="xiaohongshu-export-panel">
    <!-- Main Content -->
    <div class="panel-main">
      <!-- 左侧：样式列表 -->
      <div class="theme-list-panel">
        <div class="theme-list-header">
          <span class="theme-list-title">📕 我的样式</span>
          <button 
            class="add-theme-btn" 
            @click="styleSourceTab === 'wechat' ? handleAddTheme() : handleAddXhsTheme()" 
            :title="styleSourceTab === 'wechat' ? '新增微信样式' : '新增小红书样式'"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 5v14M5 12h14"/>
            </svg>
          </button>
        </div>
        
        <!-- Tab切换 -->
        <div class="style-source-tabs">
          <button 
            class="source-tab" 
            :class="{ active: styleSourceTab === 'wechat' }"
            @click="styleSourceTab = 'wechat'"
          >
            💬 微信样式
          </button>
          <button 
            class="source-tab" 
            :class="{ active: styleSourceTab === 'xhs' }"
            @click="styleSourceTab = 'xhs'"
          >
            📕 小红书
          </button>
        </div>
        
        <!-- 微信样式列表 -->
        <div v-if="styleSourceTab === 'wechat'" class="theme-list-content">
          <!-- 微信内置样式 -->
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
          <!-- 微信自定义样式 -->
          <div v-if="wechatCustomThemes.length > 0" class="theme-group">
            <div class="theme-group-label">自定义样式</div>
            <div
              v-for="theme in wechatCustomThemes"
              :key="theme.id"
              class="theme-item"
              :class="{ active: selectedThemeId === theme.id }"
              @click="selectTheme(theme)"
            >
              <span class="theme-radio"></span>
              <span class="theme-name">{{ theme.name }}</span>
            </div>
          </div>
        </div>
        
        <!-- 小红书样式列表 -->
        <div v-else class="theme-list-content">
          <!-- 小红书内置样式（暂无，可以后续添加） -->
          <!-- 小红书自定义样式 -->
          <div class="theme-group">
            <div class="theme-group-label">自定义样式</div>
            <div
              v-for="theme in [...xhsCustomThemes, ...userThemes]"
              :key="theme.id"
              class="theme-item"
              :class="{ active: selectedThemeId === theme.id }"
              @click="selectTheme(theme)"
            >
              <span class="theme-radio"></span>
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
            <div v-if="xhsCustomThemes.length === 0 && userThemes.length === 0" class="empty-theme-hint">
              暂无小红书样式，点击 + 新增
            </div>
          </div>
        </div>
        
        <!-- 分段信息 -->
        <div class="control-section">
          <div class="section-label">
            <span>卡片预览</span>
          </div>
          <div class="segment-info">
            <span class="segment-count">共 {{ totalPages }} 页</span>
          </div>
        </div>
      </div>
      
      <!-- 中间：图片预览（手机框） -->
      <div class="preview-panel">
        <div class="iphone-frame">
          <!-- 灵动岛 -->
          <div class="iphone-notch">
            <div class="dynamic-island"></div>
          </div>
          
          <!-- 状态栏 -->
          <div class="iphone-status-bar">
            <span class="status-time">9:41</span>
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
          
          <!-- 小红书导航栏 -->
          <div class="xhs-navbar">
            <span class="nav-back">‹</span>
            <div class="nav-user">
              <img class="nav-avatar" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Ccircle cx='20' cy='20' r='20' fill='%23ffd54f'/%3E%3Ccircle cx='14' cy='16' r='3' fill='%23333'/%3E%3Ccircle cx='26' cy='16' r='3' fill='%23333'/%3E%3Cellipse cx='20' cy='26' rx='6' ry='4' fill='%23333'/%3E%3C/svg%3E" alt="头像" />
              <span class="nav-username">我在炼书中修炼</span>
            </div>
            <button class="nav-follow">关注</button>
            <span class="nav-share">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
                <polyline points="16 6 12 2 8 6"/>
                <line x1="12" y1="2" x2="12" y2="15"/>
              </svg>
            </span>
          </div>
          
          <!-- 内容区域 -->
          <div class="iphone-content">
            <!-- 动态样式注入 -->
            <component :is="'style'" v-if="customCss">{{ scopedCss }}</component>

            <!-- 图片卡片区域 -->
            <div class="xhs-image-wrapper">
              <div class="xhs-image-area" ref="viewportRef">
                <!-- 滑动容器 -->
                <div 
                  class="card-slider"
                  :style="{ transform: `translateX(-${currentPage * 375}px)` }"
                >
                  <!-- Multi-column 容器 (宽度自动扩展) -->
                  <div class="multi-column-box">
                    <div class="content-flow wechat-content" v-html="processedHtml"></div>
                  </div>
                </div>

                <div v-if="!processedHtml" class="empty-card">
                  <div class="empty-icon">📷</div>
                  <p>暂无内容</p>
                </div>

                <!-- 内部导航按钮 -->
                <div v-if="totalPages > 1" class="internal-nav">
                  <button class="int-nav-btn prev" @click="prevPage" :disabled="currentPage === 0">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M15 18l-6-6 6-6"/>
                    </svg>
                  </button>
                  <button class="int-nav-btn next" @click="nextPage" :disabled="currentPage === totalPages - 1">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M9 18l6-6-6-6"/>
                    </svg>
                  </button>
                </div>
              </div>

              <!-- 页码指示器 -->
              <div v-if="totalPages > 1" class="image-dots">
                <span
                  v-for="i in visiblePageDots"
                  :key="i"
                  class="dot"
                  :class="{ active: i - 1 === currentPage }"
                  @click="currentPage = i - 1"
                ></span>
                <span v-if="totalPages > 10" class="dot-more">...</span>
              </div>
            </div>

            <!-- 文字区域 - 标题和正文 -->
            <div class="xhs-text-area">
              <h3 class="xhs-title">{{ displayTitle }}</h3>
              <p class="xhs-body">{{ displayPlainText }}</p>
            </div>
          </div>

          <!-- 底部互动栏 -->
          <div class="xhs-bottom-bar">
            <div class="bottom-input">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
              <span>说点什么...</span>
            </div>
            <div class="bottom-actions">
              <div class="action-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                </svg>
                <span>774</span>
              </div>
              <div class="action-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                </svg>
                <span>68</span>
              </div>
              <div class="action-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
                </svg>
                <span>1113</span>
              </div>
            </div>
          </div>
          
          <!-- Home Indicator -->
          <div class="iphone-home-indicator"></div>
        </div>
      </div>
      
      <!-- 右侧：编辑面板 -->
      <div class="editor-panel">
        <!-- Tab 切换 -->
        <div class="editor-tabs">
          <button
            class="editor-tab"
            :class="{ active: activeTab === 'content' }"
            @click="activeTab = 'content'"
          >
            内容编辑
          </button>
          <button
            class="editor-tab"
            :class="{ active: activeTab === 'style' }"
            @click="activeTab = 'style'"
          >
            样式代码
          </button>
        </div>

        <!-- 内容编辑 Tab -->
        <div v-show="activeTab === 'content'" class="tab-content content-editor-tab">
          <!-- 卡片内容编辑 -->
          <div class="edit-section flex-1">
            <div class="edit-label-row">
              <label class="edit-label">
                内容编辑
                <span class="edit-hint">实时预览 (共 {{ totalPages }} 页)</span>
              </label>
              <div class="card-nav-btns">
                <button
                  class="card-nav-btn"
                  @click="prevPage"
                  :disabled="currentPage === 0"
                  title="上一页"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M15 18l-6-6 6-6"/>
                  </svg>
                </button>
                <button
                  class="card-nav-btn"
                  @click="nextPage"
                  :disabled="currentPage === totalPages - 1"
                  title="下一页"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M9 18l6-6-6-6"/>
                  </svg>
                </button>
              </div>
            </div>
            <div
              ref="cardEditorRef"
              class="edit-textarea rich-editor wechat-content"
              contenteditable="true"
              @input="onCardContentInput"
            ></div>
          </div>

          <!-- 标题编辑 -->
          <div class="edit-section">
            <label class="edit-label">标题</label>
            <input
              v-model="editableTitle"
              class="edit-input"
              placeholder="输入标题..."
              @input="onContentChange"
            />
          </div>

          <!-- 正文编辑 -->
          <div class="edit-section flex-1">
            <div class="edit-label-row">
              <label class="edit-label">正文</label>
              <button class="copy-text-btn" @click="copyPlainText">复制</button>
            </div>
            <textarea
              v-model="editablePlainText"
              class="edit-textarea"
              placeholder="输入正文..."
              @input="onPlainTextChange"
            ></textarea>
            <div class="char-count" :class="{ 'over-limit': editablePlainText.length > 1000 }">
              {{ editablePlainText.length }} / 1000 字
            </div>
          </div>
        </div>

        <!-- 样式代码 Tab -->
        <div v-show="activeTab === 'style'" class="tab-content style-editor-tab">
          <div class="css-editor">
            <Codemirror
              v-model="customCss"
              :style="{ height: '100%' }"
              :autofocus="false"
              :indent-with-tab="true"
              :tab-size="2"
              :extensions="codemirrorExtensions"
              placeholder="/* 编辑卡片样式 */"
            />
          </div>
        </div>
      </div>
    </div>
    
    <!-- 删除确认弹窗 -->
    <div v-if="showDeleteConfirm" class="delete-confirm-overlay">
      <div class="delete-confirm-dialog">
        <div class="delete-confirm-icon">⚠️</div>
        <div class="delete-confirm-text">确定删除「{{ deleteTargetTheme?.name }}」吗？</div>
        <div class="delete-confirm-actions">
          <button class="btn btn-secondary" @click="cancelDelete">取消</button>
          <button class="btn btn-danger" @click="confirmDelete">删除</button>
        </div>
      </div>
    </div>
    
    <!-- Footer -->
    <div class="panel-footer">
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
      <button 
        class="btn btn-outline" 
        @click="downloadAllImages" 
        :disabled="totalPages === 0 || isDownloading"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="7,10 12,15 17,10"/>
          <line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        {{ isDownloading ? '下载中...' : '下载全部' }}
      </button>
      <button 
        class="btn btn-primary btn-xhs" 
        @click="copyCurrentImage"
        :disabled="totalPages === 0 || isCopying"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
        </svg>
        {{ copyStatus || '复制当前图片' }}
      </button>
    </div>
    
    <!-- 隐藏的截图用卡片（移到根级别，不受 iphone-frame 的 transform 影响） -->
    <!-- 隐藏的截图用容器 (用于生成图片) -->
    <div class="hidden-capture-container">
      <component :is="'style'" v-if="customCss">{{ captureScopedCss }}</component>
      <!-- 截图时，每次只渲染此容器，并通过 transform 移动内容 -->
      <div class="capture-card" ref="captureCardRef">
        <!-- 结构与预览保持一致，也是 multi-column -->
        <div class="capture-slider" :style="{ transform: `translateX(-${capturePage * 375}px)` }">
           <div class="multi-column-box capture-box" ref="captureMultiColumnRef">
             <div class="content-flow wechat-content" v-html="processedHtml"></div>
           </div>
        </div>
      </div>
    </div>

    <!-- Toast -->
    <div class="toast" :class="{ show: showToast }">{{ toastMessage }}</div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted } from 'vue';
import html2canvas from 'html2canvas';
import { Codemirror } from 'vue-codemirror';
import { css } from '@codemirror/lang-css';
import { EditorView } from '@codemirror/view';
// 从 lianshu-editor 导入主题和转换工具
import {
  getAvailableWechatThemes,
  transformHtmlForWechat,
  type WechatTheme
} from 'lianshu-editor';

// 获取内置主题
const builtInThemes = getAvailableWechatThemes();

// CodeMirror 扩展
const codemirrorExtensions = [
  css(),
  EditorView.lineWrapping,
  EditorView.theme({
    '&': { fontSize: '12px' },
    '.cm-content': { fontFamily: "'SF Mono', 'Monaco', monospace" },
  })
];

// 使用微信主题类型（兼容性别名）
export type XiaohongshuTheme = WechatTheme;

// Props
const props = withDefaults(defineProps<{
  html: string;
  wechatThemes?: XiaohongshuTheme[];  // 微信自定义样式（继承）
  xhsThemes?: XiaohongshuTheme[];     // 小红书专属样式
  themes?: XiaohongshuTheme[];        // 兼容旧的themes属性
  defaultThemeId?: string;
}>(), {
  wechatThemes: () => [],
  xhsThemes: () => [],
  themes: () => [],
  defaultThemeId: 'original'
});

// Emits
const emit = defineEmits<{
  (e: 'copy', result: { success: boolean; message: string }): void;
  (e: 'save-theme', theme: XiaohongshuTheme): void;
  (e: 'delete-theme', themeId: string): void;
  (e: 'add-theme'): void;
  (e: 'add-xhs-theme'): void;  // 新增小红书专属样式
  (e: 'rename-theme', themeId: string, newName: string): void;
  (e: 'set-default-theme', themeId: string): void;
}>();

// State
// State
const selectedThemeId = ref('original');
const styleSourceTab = ref<'wechat' | 'xhs'>('wechat');
const customCss = ref('');

// 核心状态：使用完整 HTML 而非分段数组
const localHtml = ref(''); // 存储当前的 HTML 内容（可编辑）
const currentPage = ref(0);
const totalPages = ref(1);

const isGenerating = ref(false);
const isDownloading = ref(false);
const isCopying = ref(false);
const copyStatus = ref('');
const plainText = ref('');

// 用于截图的状态
const capturePage = ref(0);

// Refs
const viewportRef = ref<HTMLElement | null>(null);
const captureCardRef = ref<HTMLElement | null>(null);
const captureMultiColumnRef = ref<HTMLElement | null>(null);

// 右侧编辑面板
const activeTab = ref<'content' | 'style'>('content');
const editableTitle = ref('');
const editableCardContent = ref('');
const editablePlainText = ref('');



// 重命名相关
const editingThemeId = ref<string | null>(null);
const editingThemeName = ref('');
const renameInputRef = ref<HTMLInputElement | null>(null);

// 删除相关
const showDeleteConfirm = ref(false);
const deleteTargetTheme = ref<XiaohongshuTheme | null>(null);

// Toast
const showToast = ref(false);
const toastMessage = ref('');

const showToastMsg = (msg: string) => {
  toastMessage.value = msg;
  showToast.value = true;
  setTimeout(() => { showToast.value = false; }, 2000);
};

// 用户自定义样式
const userThemes = computed(() => props.themes || []);

// 微信自定义样式（继承自微信）
const wechatCustomThemes = computed(() => props.wechatThemes || []);

// 小红书专属样式
const xhsCustomThemes = computed(() => props.xhsThemes || []);

// 所有可用样式
const allThemes = computed(() => [
  ...builtInThemes,
  ...wechatCustomThemes.value,
  ...xhsCustomThemes.value,
  ...userThemes.value
]);

// 当前是否编辑自定义样式
const isEditingCustomTheme = computed(() => {
  const theme = allThemes.value.find(t => t.id === selectedThemeId.value);
  return theme && !theme.isBuiltIn;
});

// 处理后的 HTML (应用微信转换)
const processedHtml = computed(() => {
  return transformHtmlForWechat(localHtml.value || props.html || '');
});

const visiblePageDots = computed(() => {
  return Math.min(totalPages.value, 10);
});

// 显示用的标题
const displayTitle = computed(() => {
  if (editableTitle.value) return editableTitle.value;
  return extractTitleFromHtml();
});

// 显示用的正文
const displayPlainText = computed(() => {
  return editablePlainText.value || plainText.value;
});

// 卡片内容编辑器的 Ref
const cardEditorRef = ref<HTMLElement | null>(null);

// 从 HTML 提取标题 (使用 localHtml)
const extractTitleFromHtml = () => {
  if (!localHtml.value) return '标题';
  const div = document.createElement('div');
  div.innerHTML = localHtml.value;
  const h1 = div.querySelector('h1');
  const h2 = div.querySelector('h2');
  if (h1) return h1.textContent?.slice(0, 30) || '标题';
  if (h2) return h2.textContent?.slice(0, 30) || '标题';
  return plainText.value.slice(0, 20) || '标题';
};
const extractTitle = () => displayTitle.value;

const htmlToText = (html: string): string => {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent || div.innerText || '';
};

const onContentChange = () => { };

// 编辑器输入：更新 localHtml
const onCardContentInput = () => {
  if (cardEditorRef.value) {
    localHtml.value = cardEditorRef.value.innerHTML;
  }
};

const onPlainTextChange = () => { };

// 同步编辑器内容
const syncEditableContent = () => {
  if (cardEditorRef.value && localHtml.value) {
    // 只有当编辑器为空 或者 内容差异较大时才覆盖，避免光标跳动
    // 但为了简化，这里直接覆盖（之后可以用更智能的 diff）
    // 注意：contenteditable 的 input 事件已经更新了 localHtml，
    // 这里主要是用于初始化或 props 变化时的同步
    if (cardEditorRef.value.innerHTML !== localHtml.value) {
       cardEditorRef.value.innerHTML = localHtml.value;
    }
  }
};

// 动态 CSS（应用到预览卡片）
const scopedCss = computed(() => {
  // 直接使用 customCss，样式会应用到 .xhs-card 和 .card-content
  return customCss.value;
});

// 动态 CSS（应用到截图卡片，把 .xhs-card 替换为 .capture-card）
const captureScopedCss = computed(() => {
  return customCss.value.replace(/\.xhs-card/g, '.capture-card');
});

// 卡片动态样式（保留用于兼容）
const cardStyle = computed(() => {
  return {};
});

// 选择样式
const selectTheme = (theme: XiaohongshuTheme) => {
  selectedThemeId.value = theme.id;
  customCss.value = theme.css;
};

// 新增样式
const handleAddTheme = () => {
  emit('add-theme');
};

// 新增小红书专属样式
const handleAddXhsTheme = () => {
  emit('add-xhs-theme');
};

// 保存样式
const handleSaveTheme = () => {
  const currentTheme = userThemes.value.find(t => t.id === selectedThemeId.value);
  if (currentTheme) {
    emit('save-theme', {
      ...currentTheme,
      css: customCss.value
    });
    showToastMsg('样式已保存');
  }
};

// 删除相关
const handleDeleteTheme = (theme: XiaohongshuTheme) => {
  deleteTargetTheme.value = theme;
  showDeleteConfirm.value = true;
};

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

const cancelDelete = () => {
  showDeleteConfirm.value = false;
  deleteTargetTheme.value = null;
};

// 重命名
const startRename = (theme: XiaohongshuTheme) => {
  editingThemeId.value = theme.id;
  editingThemeName.value = theme.name;
  nextTick(() => {
    if (renameInputRef.value) {
      renameInputRef.value.focus();
      renameInputRef.value.select();
    }
  });
};

const confirmRename = (theme: XiaohongshuTheme) => {
  if (editingThemeName.value.trim() && editingThemeName.value !== theme.name) {
    emit('rename-theme', theme.id, editingThemeName.value.trim());
  }
  editingThemeId.value = null;
};

const cancelRename = () => {
  editingThemeId.value = null;
};

// 设为默认
const handleSetDefaultTheme = (themeId: string) => {
  emit('set-default-theme', themeId);
};

// 提取纯文本（排除第一个标题）
const extractPlainText = (html: string): string => {
  const div = document.createElement('div');
  div.innerHTML = html;
  // 只移除第一个标题元素（h1 或 h2）
  const firstTitle = div.querySelector('h1, h2');
  if (firstTitle) firstTitle.remove();
  return div.textContent || div.innerText || '';
};

// 智能分片算法：基于渲染高度测量


// 计算总页数
const calculatePages = async () => {
  await nextTick();
  // 等待渲染
  await new Promise(resolve => setTimeout(resolve, 50));

  if (!viewportRef.value) return;

  // 找到 multi-column-box
  const box = viewportRef.value.querySelector('.multi-column-box') as HTMLElement;
  if (!box) return;

  // 这里的 scrollWidth 是所有列的总宽度
  // 每页步进 = 列宽(335px) + 间距(40px) = 375px
  const totalWidth = box.scrollWidth;
  const PAGE_WIDTH = 375;
  
  // 计算页数
  const pages = Math.ceil(totalWidth / PAGE_WIDTH);
  totalPages.value = Math.max(1, pages);
  
  // 修正当前页
  if (currentPage.value >= totalPages.value) {
    currentPage.value = Math.max(0, totalPages.value - 1);
  }
};

// 导航
const prevPage = () => {
  if (currentPage.value > 0) currentPage.value--;
};

const nextPage = () => {
  if (currentPage.value < totalPages.value - 1) currentPage.value++;
};

// 生成图片：移动 hidden-capture-container 里的 slider 并截图
const generateImage = async (pageIndex: number): Promise<HTMLCanvasElement | null> => {
  if (!captureCardRef.value) return null;

  // 设置截图容器的当前页
  capturePage.value = pageIndex;
  await nextTick();
  
  // 等待 transition 和渲染
  await new Promise(resolve => setTimeout(resolve, 300)); 

  // 等待图片加载完成（依赖 OSS 配置 CORS）
  const images = captureCardRef.value.querySelectorAll('img');
  const imagePromises = Array.from(images).map(img => {
    if (img.complete) return Promise.resolve();
    return new Promise(resolve => {
      img.onload = resolve;
      img.onerror = resolve; 
      setTimeout(resolve, 2000);
    });
  });
  
  if (imagePromises.length > 0) {
    await Promise.all(imagePromises);
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  try {
    return await html2canvas(captureCardRef.value, {
      scale: 2,
      backgroundColor: null,
      logging: false,
      useCORS: true, // 关键：开启 CORS 支持，需要 OSS 配置 Access-Control-Allow-Origin
      allowTaint: true,
      scrollX: 0,
      scrollY: -window.scrollY,
      onclone: (clonedDoc) => {
        const clonedCard = clonedDoc.querySelector('.capture-card') as HTMLElement;
        if (clonedCard) {
            clonedCard.style.transform = 'none';
        }
      }
    });
  } catch (error) {
    console.error('生成图片失败:', error);
    return null;
  }
};

// 下载全部
const downloadAllImages = async () => {
  if (totalPages.value === 0 || isDownloading.value) return;
  
  isDownloading.value = true;
  
  try {
    for (let i = 0; i < totalPages.value; i++) {
      const canvas = await generateImage(i);
      if (canvas) {
        const dataUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `小红书卡片-${i + 1}.png`;
        link.href = dataUrl;
        link.click();
      }
    }
    showToastMsg(`已保存 ${totalPages.value} 张图片`);
  } catch (error) {
    console.error('下载失败:', error);
    showToastMsg('下载失败');
  } finally {
    isDownloading.value = false;
  }
};

// 复制当前图片
const copyCurrentImage = async () => {
  if (totalPages.value === 0 || isCopying.value) return;
  
  isCopying.value = true;
  copyStatus.value = '';
  
  try {
    const canvas = await generateImage(currentPage.value);
    if (!canvas) throw new Error('生成图片失败');
    
    canvas.toBlob(async (blob) => {
      if (!blob) {
        showToastMsg('生成图片失败');
        isCopying.value = false;
        return;
      }
      
      try {
        const item = new ClipboardItem({ 'image/png': blob });
        await navigator.clipboard.write([item]);
        copyStatus.value = '✓ 已复制';
        emit('copy', { success: true, message: '图片已复制' });
        setTimeout(() => { copyStatus.value = ''; }, 2000);
      } catch (err) {
        showToastMsg('复制失败，请使用下载');
        emit('copy', { success: false, message: '复制失败' });
      }
      
      isCopying.value = false;
    });
    
  } catch (error) {
    showToastMsg('复制失败');
    isCopying.value = false;
  }
};

// 复制纯文本
const copyPlainText = async () => {
  const textToCopy = editablePlainText.value || plainText.value;
  if (!textToCopy) return;

  try {
    await navigator.clipboard.writeText(textToCopy);
    showToastMsg('文本已复制');
  } catch (error) {
    showToastMsg('复制失败');
  }
};

// 初始化
onMounted(() => {
  const defaultTheme = allThemes.value.find(t => t.id === props.defaultThemeId);
  if (defaultTheme) {
    selectTheme(defaultTheme);
  } else {
    selectTheme(builtInThemes[0]);
  }

  if (props.html) {
    localHtml.value = props.html;
    plainText.value = extractPlainText(props.html);
    editablePlainText.value = plainText.value;
    editableTitle.value = extractTitleFromHtml();
    syncEditableContent();
    calculatePages();
  }

  // 监听容器大小变化
  if (viewportRef.value) {
    const resizeObserver = new ResizeObserver(() => {
      calculatePages();
    });
    resizeObserver.observe(viewportRef.value);
  }
});

watch(() => props.html, (newHtml) => {
  if (newHtml) {
    localHtml.value = newHtml;
    plainText.value = extractPlainText(newHtml);
    // 重置编辑状态
    if (cardEditorRef.value) {
      cardEditorRef.value.innerHTML = newHtml;
    }
    calculatePages();
  }
});

watch([processedHtml, customCss], () => {
    // 内容或样式变化时重新计算页数
    calculatePages();
});
</script>

<style scoped>
.xiaohongshu-export-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.panel-main {
  flex: 1;
  display: flex;
  overflow: hidden;
}

/* 左侧样式列表 */
.theme-list-panel {
  width: 220px;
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
  border-color: #fe2c55;
  color: #fe2c55;
  background: #fff5f5;
}

.theme-group {
  padding: 8px 0;
  overflow-y: auto;
}

.theme-group-label {
  padding: 0 16px 6px;
  font-size: 11px;
  color: var(--color-text-tertiary, #999);
  text-transform: uppercase;
}

.theme-item {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  cursor: pointer;
  transition: background 0.15s;
  gap: 8px;
}

.theme-item:hover {
  background: var(--color-bg-hover, #f0f0f0);
}

.theme-item.active {
  background: rgba(254, 44, 85, 0.1);
}

.theme-radio {
  width: 12px;
  height: 12px;
  border: 2px solid var(--color-border, #ccc);
  border-radius: 50%;
  flex-shrink: 0;
  position: relative;
}

.theme-item.active .theme-radio {
  border-color: #fe2c55;
}

.theme-item.active .theme-radio::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 4px;
  height: 4px;
  background: #fe2c55;
  border-radius: 50%;
}

.theme-name {
  flex: 1;
  font-size: 12px;
  color: var(--color-text-primary, #333);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.theme-name-input {
  flex: 1;
  font-size: 12px;
  padding: 2px 4px;
  border: 1px solid #fe2c55;
  border-radius: 4px;
  outline: none;
}

/* 样式徽章 */
.theme-badge {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 8px;
  flex-shrink: 0;
  font-weight: 500;
}

.theme-badge.wechat {
  background: linear-gradient(135deg, #07c160 0%, #10b981 100%);
  color: #fff;
}

.theme-badge.xhs {
  background: linear-gradient(135deg, #ff2442 0%, #ff6b6b 100%);
  color: #fff;
}

/* 样式来源Tab切换 */
.style-source-tabs {
  display: flex;
  gap: 4px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--color-border, #eee);
}

.source-tab {
  flex: 1;
  padding: 8px 12px;
  border: none;
  background: transparent;
  border-radius: 8px;
  font-size: 12px;
  cursor: pointer;
  color: var(--color-text-secondary, #666);
  transition: all 0.2s;
}

.source-tab:hover {
  background: var(--color-bg-hover, #f5f5f5);
}

.source-tab.active {
  background: var(--color-bg-active, rgba(0, 0, 0, 0.05));
  color: var(--color-text-primary, #333);
  font-weight: 600;
}

.theme-list-content {
  flex: 1;
  overflow-y: auto;
}

.empty-theme-hint {
  padding: 20px 16px;
  text-align: center;
  color: var(--color-text-tertiary, #999);
  font-size: 12px;
}

.theme-action-btn {
  width: 20px;
  height: 20px;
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

.default-btn:hover { color: #f59e0b; background: #fff8e6; }
.delete-btn:hover { background: #fee; color: #e00; }

/* 分段控制 */
.control-section {
  padding: 12px 16px;
  border-top: 1px solid var(--color-border, #f0f0f0);
  margin-top: auto;
}

.section-label {
  font-size: 11px;
  color: var(--color-text-tertiary, #999);
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.regenerate-btn {
  width: 24px;
  height: 24px;
  border: 1px solid var(--color-border, #ddd);
  background: var(--color-bg-primary, #fff);
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-secondary, #666);
  transition: all 0.2s;
}

.regenerate-btn:hover:not(:disabled) {
  border-color: #fe2c55;
  color: #fe2c55;
}

.regenerate-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.generating-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #fe2c55;
}

.segment-info {
  font-size: 12px;
  color: var(--color-text-primary, #333);
}

.loading-spinner {
  width: 12px;
  height: 12px;
  border: 2px solid #fe2c55;
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  display: inline-block;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 中间预览 - iPhone 手机框 */
.preview-panel {
  flex: 1;
  margin: 12px;
  border-radius: 16px;
  background: linear-gradient(160deg, #ffe5e5 0%, #fff0f0 50%, #ffe8f0 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  position: relative;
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
  /* 去掉 flex-shrink，允许被压缩 */
  /* flex-shrink: 0; */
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

.status-time { font-size: 15px; font-weight: 600; }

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

.status-wifi { display: flex; align-items: center; color: #000; }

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

/* 小红书导航栏 */
.xhs-navbar {
  height: 44px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  background: #fff;
  border-bottom: 0.5px solid #e5e5e5;
}

.nav-back {
  font-size: 24px;
  font-weight: 300;
  color: #333;
  line-height: 1;
}

.nav-user {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
}

.nav-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
}

.nav-username {
  font-size: 14px;
  font-weight: 500;
  color: #333;
}

.nav-follow {
  padding: 4px 12px;
  background: #fff;
  border: 1px solid #fe2c55;
  color: #fe2c55;
  border-radius: 14px;
  font-size: 12px;
  font-weight: 500;
  cursor: default;
}

.nav-share {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #333;
}

.nav-share svg {
  width: 20px;
  height: 20px;
}

/* 内容区域 */
.iphone-content {
  flex: 1;
  overflow-y: auto;
  background: #fff;
  -webkit-overflow-scrolling: touch;
  /* 隐藏滚动条 */
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE/Edge */
}

.iphone-content::-webkit-scrollbar {
  display: none; /* Chrome/Safari */
}

/* 图片包装器 */
.xhs-image-wrapper {
  display: flex;
  flex-direction: column;
}

/* 图片卡片区域 - 视口容器（参考 XiaohongshuExportPanelNew） */
.xhs-image-area {
  width: 375px;
  height: 500px;
  position: relative;
  overflow: hidden; /* 裁剪溢出内容 */
  background: #fff;
  flex-shrink: 0;
}

/* 卡片样式 */
.xhs-card {
  width: 100%;
  height: 100%;
  padding: 20px;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
}

/* 卡片基础样式（主题样式通过动态 CSS 注入） */
.xhs-card {
  background: #fff;
}

.wechat-content {
  font-size: 14px;
  line-height: 1.8;
  color: #333;
}

.empty-card {
  text-align: center;
  color: #999;
}

.empty-card .empty-icon {
  font-size: 36px;
  margin-bottom: 8px;
}

/* 内部导航按钮 */
.internal-nav {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  justify-content: space-between;
  padding: 0 6px;
  pointer-events: none;
  z-index: 10;
  opacity: 0;
  transition: opacity 0.2s;
}

/* hover图片区域时显示导航按钮 */
.xhs-image-area:hover .internal-nav {
  opacity: 1;
}

.int-nav-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: rgba(255, 255, 255, 0.5);
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #333;
  pointer-events: auto;
  transition: all 0.2s;
  backdrop-filter: blur(4px);
}

.int-nav-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.8);
}

.int-nav-btn:disabled {
  opacity: 0.2;
  cursor: not-allowed;
}

/* 页码点（图片下方） */
.image-dots {
  display: flex;
  justify-content: center;
  gap: 5px;
  padding: 10px 0;
  background: #fff;
}

.image-dots .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #e0e0e0;
  cursor: pointer;
  transition: all 0.2s;
}

.image-dots .dot.active {
  background: #333;
}

/* 文字区域 - 标题和正文 */
.xhs-text-area {
  padding: 16px;
  background: #fff;
}

.xhs-title {
  font-size: 17px;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0 0 10px 0;
  line-height: 1.4;
}

.xhs-body {
  font-size: 16px;
  line-height: 1.7;
  color: #333;
  margin: 0;
  white-space: pre-wrap;
}

/* 底部互动栏 - 模仿真实小红书 */
.xhs-bottom-bar {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  border-top: 1px solid #f0f0f0;
  background: #fff;
  gap: 12px;
}

.bottom-input {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: #fff;
  border: 1px solid #e5e5e5;
  border-radius: 18px;
  color: #999;
  font-size: 13px;
  white-space: nowrap;
}

.bottom-input svg {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  color: #999;
}

.bottom-actions {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 16px;
}

.action-item {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #333;
  font-size: 14px;
}

.action-item svg {
  color: #333;
  width: 22px;
  height: 22px;
}

.action-item span {
  font-weight: 400;
}

/* Home Indicator */
.iphone-home-indicator {
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
}

.iphone-home-indicator::after {
  content: '';
  width: 134px;
  height: 5px;
  background: #000;
  border-radius: 3px;
}


/* 分页 */
.pagination {
  display: flex;
  align-items: center;
  gap: 12px;
}

.nav-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: rgba(255,255,255,0.9);
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #333;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.nav-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.page-dots {
  display: flex;
  gap: 6px;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(0,0,0,0.2);
  cursor: pointer;
}

.dot.active {
  background: #fe2c55;
}

/* 右侧编辑器 */
.editor-panel {
  width: 360px; /* 加宽以给内容更多空间 */
  margin: 12px 12px 12px 0;
  border-radius: 16px;
  border: 1px solid var(--color-border, #e8e8e8);
  display: flex;
  flex-direction: column;
  background: var(--color-bg-primary, #fff);
  overflow: hidden;
}

/* Tab 切换 */
.editor-tabs {
  display: flex;
  border-bottom: 1px solid var(--color-border, #f0f0f0);
}

.editor-tab {
  flex: 1;
  padding: 12px 16px;
  border: none;
  background: transparent;
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-tertiary, #999);
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
}

.editor-tab:hover {
  color: var(--color-text-primary, #333);
}

.editor-tab.active {
  color: #fe2c55;
}

.editor-tab.active::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 16px;
  right: 16px;
  height: 2px;
  background: #fe2c55;
  border-radius: 1px;
}

/* Tab 内容 */
.tab-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* 内容编辑 Tab */
.content-editor-tab {
  padding: 16px;
  gap: 16px;
  overflow-y: auto;
}

.edit-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.edit-section.flex-1 {
  flex: 1;
  min-height: 150px; /* 增加最小高度 */
}

.edit-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--color-text-secondary, #666);
  display: flex;
  align-items: center;
  gap: 8px;
}

.edit-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.edit-hint {
  font-size: 11px;
  font-weight: 400;
  color: var(--color-text-tertiary, #999);
}

/* 卡片导航按钮 */
.card-nav-btns {
  display: flex;
  gap: 4px;
}

.card-nav-btn {
  width: 26px;
  height: 26px;
  border: 1px solid var(--color-border, #e0e0e0);
  background: var(--color-bg-primary, #fff);
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-secondary, #666);
  transition: all 0.15s;
}

.card-nav-btn:hover:not(:disabled) {
  border-color: #fe2c55;
  color: #fe2c55;
  background: #fff5f5;
}

.card-nav-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.edit-input {
  padding: 8px 12px;
  border: 1px solid var(--color-border, #e8e8e8);
  border-radius: 8px;
  font-size: 13px;
  color: var(--color-text-primary, #333);
  background: var(--color-bg-primary, #fff);
  transition: border-color 0.2s;
}

.edit-input:focus {
  outline: none;
  border-color: #fe2c55;
  box-shadow: 0 0 0 2px rgba(254, 44, 85, 0.1);
}

.edit-textarea {
  flex: 1;
  min-height: 80px;
  padding: 10px 12px;
  border: 1px solid var(--color-border, #e8e8e8);
  border-radius: 8px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--color-text-primary, #333);
  background: var(--color-bg-primary, #fff);
  resize: none;
  font-family: inherit;
  transition: border-color 0.2s;
  overflow-y: auto;
}

.rich-editor {
  white-space: pre-wrap;
  word-break: break-all;
  overflow-y: auto;
  outline: none;
}
/* 确保编辑器内显示原有样式 */
.rich-editor :deep(*) {
  max-width: 100%;
}

.edit-textarea:focus {
  outline: none;
  border-color: #fe2c55;
  box-shadow: 0 0 0 2px rgba(254, 44, 85, 0.1);
}

/* 样式代码 Tab */
.style-editor-tab {
  padding: 8px;
}

.css-editor {
  flex: 1;
  min-height: 200px;
  overflow: hidden;
}

.css-editor :deep(.v-codemirror) {
  height: 100%;
  border: 1px solid var(--color-border, #e8e8e8);
  border-radius: 8px;
  overflow: hidden;
}

.css-editor :deep(.v-codemirror:focus-within) {
  border-color: #fe2c55;
  box-shadow: 0 0 0 2px rgba(254, 44, 85, 0.1);
}

.css-editor :deep(.cm-editor) {
  height: 100%;
}

.copy-text-btn {
  padding: 4px 8px;
  border: 1px solid var(--color-border, #ddd);
  background: var(--color-bg-primary, #fff);
  border-radius: 4px;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
}

.copy-text-btn:hover {
  border-color: #fe2c55;
  color: #fe2c55;
}

.char-count {
  text-align: right;
  font-size: 11px;
  color: var(--color-text-tertiary, #999);
  margin-top: 6px;
}

.char-count.over-limit {
  color: #fe2c55;
}

/* Footer */
.panel-footer {
  padding: 12px 20px;
  border-top: 1px solid var(--color-border, #f0f0f0);
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  border: none;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-secondary {
  background: var(--color-bg-tertiary, #f5f5f5);
  color: var(--color-text-primary, #333);
}

.btn-secondary:hover { background: var(--color-bg-hover, #eee); }

.btn-outline {
  background: var(--color-bg-primary, #fff);
  border: 1px solid var(--color-border, #ddd);
  color: var(--color-text-primary, #333);
}

.btn-outline:hover:not(:disabled) {
  border-color: #fe2c55;
  color: #fe2c55;
}

.btn-primary.btn-xhs {
  background: #fe2c55;
  color: #fff;
}

.btn-primary.btn-xhs:hover:not(:disabled) {
  background: #e02550;
}

/* 删除确认 */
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
  width: 280px;
  text-align: center;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
}

.delete-confirm-icon {
  font-size: 36px;
  margin-bottom: 12px;
}

.delete-confirm-text {
  font-size: 14px;
  color: var(--color-text-primary, #333);
  margin-bottom: 16px;
}

.delete-confirm-actions {
  display: flex;
  gap: 10px;
  justify-content: center;
}

.btn-danger {
  background: #ef4444;
  color: #fff;
}

.btn-danger:hover { background: #dc2626; }

/* Toast */
.toast {
  position: fixed;
  bottom: 100px;
  left: 50%;
  transform: translateX(-50%) translateY(20px);
  background: rgba(0,0,0,0.8);
  color: #fff;
  padding: 10px 20px;
  border-radius: 20px;
  font-size: 13px;
  opacity: 0;
  transition: all 0.3s;
  pointer-events: none;
  z-index: 1000;
}

.toast.show {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
}

/* 隐藏的截图用卡片容器（必须放在组件根级别，不能嵌套在有 transform 的父元素内） */
.hidden-capture-container {
  position: absolute;
  left: -9999px;
  top: 0;
  pointer-events: none;
}

/* 截图卡片基础样式（主题样式通过动态 CSS 注入） */
/* 截图卡片基础样式 */
.capture-card {
  width: 375px;
  height: 500px;
  /* 去掉 padding，因为 padding 由内部的 multi-column-box 处理? 
     不对，preview 的 .xhs-card 有 padding 吗？
     preview 的 .xhs-image-area 没有 padding。
     preview 的 .multi-column-box 有 padding 24px。
     
     .capture-card 是容器，类似 .xhs-image-area。
     所以 .capture-card 应该没有 padding，或者 overflow hidden。
  */
  padding: 0;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  background: #fff;
  overflow: hidden; /* 必须裁剪，否则 html2canvas 可能截取到外部 */
  position: relative;
}

.capture-card .wechat-content {
  font-size: 14px;
  line-height: 1.8;
  color: #333;
}

/* 滑动容器 - 使用 flex 布局（参考 XiaohongshuExportPanelNew） */
.card-slider {
  display: flex;
  transition: transform 0.4s cubic-bezier(0.25, 0.1, 0.25, 1);
}

.capture-slider {
  display: flex;
  transition: none; /* 截图时不需要动画，确保立即到位 */
}

/* Multi-column 容器 - CSS 分列核心 */
.multi-column-box {
  box-sizing: border-box;
  background: #fff;
  /* 高度固定为卡片高度 */
  height: 500px;
  /* 宽度自动扩展以容纳所有列 */
  width: max-content;
  /* 每列宽度 = 卡片宽度 - padding*2 = 375 - 48 = 327px */
  columns: 327px;
  /* 列间距 = padding*2 = 48px，这样翻页步进 = 327 + 48 = 375px */
  column-gap: 48px;
  column-fill: auto;
  /* 内边距 */
  padding: 24px;
  /* 字体 */
  font-size: 15px;
  line-height: 1.8;
}

/* 截图时的 multi-column (与预览保持完全一致) */
.capture-box {
  width: max-content;
  height: 500px;
  padding: 24px;
  columns: 327px;
  column-gap: 48px;
  column-fill: auto;
}

/* 内容流动规则 */
.content-flow :deep(*) {
   max-width: 100%;
}

/* 防止内容被分割 */
.content-flow :deep(h1),
.content-flow :deep(h2),
.content-flow :deep(h3),
.content-flow :deep(h4),
.content-flow :deep(h5),
.content-flow :deep(h6),
.content-flow :deep(p),
.content-flow :deep(li),
.content-flow :deep(blockquote),
.content-flow :deep(pre),
.content-flow :deep(table),
.content-flow :deep(figure),
.content-flow :deep(img) {
  break-inside: avoid;
}

.content-flow :deep(ul),
.content-flow :deep(ol) {
  padding-left: 1.5em;
}

.empty-card {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #999;
}

.dot-more {
  font-size: 12px;
  color: #999;
}
</style>

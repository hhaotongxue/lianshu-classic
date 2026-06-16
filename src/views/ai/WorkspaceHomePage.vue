<template>
  <div class="workspace-home-page">
    <!-- 主内容区 -->
    <div class="main-content">
      <!-- 左侧：菜单面板 -->
      <div class="menu-panel">
        <!-- 知识空间 - 固定，不可删除 -->
        <div class="menu-section">
          <div class="section-title">知识空间</div>
          <div
            class="menu-item knowledge-space-item"
            :class="{ active: selectedWorkspace === knowledgeSpacePath && activePanel === 'workspace' }"
            @click="selectKnowledgeSpace"
          >
            <BookOpen :size="16" class="menu-icon knowledge-icon" />
            <span class="menu-label">知识空间</span>
            <span class="fixed-badge">固定</span>
          </div>
        </div>

        <!-- 工作区选择区域 -->
        <div class="menu-section">
          <div class="section-title">工作区</div>
          <div
            v-for="tab in filteredWorkspaceTabs"
            :key="tab.id"
            class="menu-item"
            :class="{ active: activePanel === 'workspace' && tab.path === selectedWorkspace }"
            @click="selectWorkspaceMenu(tab.path)"
          >
            <Folder :size="16" class="menu-icon" />
            <span class="menu-label">{{ getWorkspaceName(tab.path) }}</span>
          </div>
          
          <!-- 添加工作区 -->
          <div class="menu-item add-item" @click="handleAddWorkspace">
            <Plus :size="16" class="menu-icon" />
            <span class="menu-label">添加工作区</span>
          </div>
        </div>

        <!-- AI 设置区域 -->
        <div class="menu-section">
          <div class="section-title">AI 设置</div>
          <div
            v-for="item in aiSettingsMenu"
            :key="item.id"
            class="menu-item"
            :class="{ active: activePanel === item.id }"
            @click="activePanel = item.id"
          >
            <component :is="item.icon" :size="16" class="menu-icon" />
            <span class="menu-label">{{ item.label }}</span>
          </div>
        </div>
      </div>

      <!-- 右侧：内容面板 -->
      <div class="content-panel">
        <!-- 工作区配置内容 -->
        <div v-if="activePanel === 'workspace'" class="panel-section">
          <div class="panel-header">
            <h2 class="panel-title">{{ selectedWorkspace ? getWorkspaceName(selectedWorkspace) : '工作区配置' }}</h2>
            <div class="panel-subtitle">{{ selectedWorkspace || '请在左侧选择工作区' }}</div>
          </div>
          
          <!-- 工作区内的 Tab 切换 -->
          <div v-if="selectedWorkspace" class="workspace-tabs">
            <button 
              class="ws-tab" 
              :class="{ active: workspaceTab === 'files' }"
              @click="switchToFiles"
            >
              <FolderOpen :size="14" />
              文件
            </button>
            <button 
              class="ws-tab" 
              :class="{ active: workspaceTab === 'skills' }"
              @click="workspaceTab = 'skills'"
            >
              <Sparkles :size="14" />
              Skills
            </button>
            <button 
              class="ws-tab" 
              :class="{ active: workspaceTab === 'mcp' }"
              @click="workspaceTab = 'mcp'"
            >
              <Server :size="14" />
              MCP
            </button>
          </div>

          <!-- Skills 内容 -->
          <div v-if="selectedWorkspace && workspaceTab === 'skills'" class="panel-content">
            <!-- 列表视图 -->
            <template v-if="skillViewState === 'list'">
              <div v-if="isLoadingSkills" class="loading-state">
                <div class="spinner"></div>
                <p>加载中...</p>
              </div>
              <div v-else-if="skills.length === 0" class="skills-empty-card">
                <div class="skills-empty-content">
                  <Sparkles :size="40" class="skills-empty-icon" />
                  <p class="skills-empty-title">该工作区还没有技能</p>
                  <p class="skills-empty-hint">在工作区中添加技能，让 AI 助手拥有专属能力</p>
                  <div class="skills-empty-actions">
                    <button class="skills-add-btn" @click="showCreateSkillDialog">
                      <Plus :size="16" />
                      新增技能
                    </button>
                    <button class="skills-import-btn" @click="showImportFolderDialog">
                      <FolderInput :size="14" />
                      导入文件夹
                    </button>
                  </div>
                </div>
              </div>
              <div v-else class="skills-section">
                <!-- 标题栏：左侧标题+数量，右侧新增按钮 -->
                <div class="skills-section-header">
                  <div class="skills-section-title">
                    <Sparkles :size="18" class="skills-section-icon" />
                    <span>工作区技能</span>
                    <span class="skills-count">({{ skills.length }})</span>
                  </div>
                  <div class="skills-header-actions">
                    <button class="skills-import-btn" @click="showImportFolderDialog">
                      <FolderInput :size="14" />
                      导入
                    </button>
                    <button class="skills-add-btn" @click="showCreateSkillDialog">
                      <Plus :size="14" />
                      新建
                    </button>
                  </div>
                </div>
                <!-- 两列网格 -->
                <div class="skills-grid">
                  <div
                    v-for="skill in skills"
                    :key="skill.name"
                    class="skill-grid-card"
                    @click="viewWorkspaceSkill(skill)"
                  >
                    <div class="skill-grid-card-header">
                      <span class="skill-grid-name">{{ skill.name }}</span>
                      <Sparkles :size="14" class="skill-grid-icon" />
                    </div>
                    <div class="skill-grid-desc">{{ skill.description || '暂无描述' }}</div>
                    <div class="skill-grid-footer">
                      <label class="skill-toggle" @click.stop>
                        <input type="checkbox" :checked="!disabledSkills.has(skill.folderName)" @change="toggleSkill(skill.folderName)" />
                        <span class="skill-toggle-slider"></span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- 详情视图 -->
            <template v-if="skillViewState === 'detail' && currentSkill">
              <div class="skill-detail-header">
                <button class="back-btn" @click="backToSkillList">
                  <ChevronLeft :size="16" />
                  返回列表
                </button>
                <div class="skill-detail-title">{{ currentSkill.name }}</div>
                <div class="skill-detail-actions">
                  <template v-if="isEditingSkill">
                    <button class="skill-action-btn" @click="cancelEditSkill">取消</button>
                    <button class="skill-action-btn is-primary" @click="saveWorkspaceSkill">保存</button>
                  </template>
                  <template v-else>
                    <button class="skill-action-btn" @click="startEditSkill">
                      <Edit3 :size="14" />
                      编辑
                    </button>
                    <button class="skill-action-btn is-danger" @click="confirmDeleteSkill">
                      <Trash2 :size="14" />
                      删除
                    </button>
                  </template>
                </div>
              </div>
              <div class="skill-detail-body">
                <textarea
                  v-if="isEditingSkill"
                  v-model="skillEditForm.content"
                  class="skill-editor"
                  placeholder="编辑 SKILL.md 内容..."
                />
                <pre v-else class="skill-preview"><code>{{ currentSkill.content }}</code></pre>
              </div>
            </template>
          </div>

          <!-- 创建技能对话框 -->
          <Teleport to="body">
            <div v-if="showSkillCreateDialog" class="dialog-backdrop" @click.self="showSkillCreateDialog = false">
              <div class="dialog-modal">
                <div class="dialog-header">
                  <h3>新增技能</h3>
                  <button class="dialog-close" @click="showSkillCreateDialog = false">
                    <X :size="16" />
                  </button>
                </div>
                <div class="skill-dialog-body">
                  <div class="skill-form-group">
                    <label>技能名称</label>
                    <input v-model="newSkillForm.name" class="skill-form-input" placeholder="例如：code-review" />
                  </div>
                  <div class="skill-form-group">
                    <label>描述</label>
                    <input v-model="newSkillForm.description" class="skill-form-input" placeholder="简短描述技能的用途" />
                  </div>
                </div>
                <div class="skill-dialog-footer">
                  <button class="skill-dialog-btn" @click="showSkillCreateDialog = false">取消</button>
                  <button class="skill-dialog-btn is-primary" :disabled="!newSkillForm.name.trim()" @click="createWorkspaceSkill">创建</button>
                </div>
              </div>
            </div>
          </Teleport>

          <!-- MCP 内容 -->
          <div v-if="selectedWorkspace && workspaceTab === 'mcp'" class="panel-content">
            <div class="empty-state">
              <Server :size="48" />
              <p>MCP 配置功能开发中...</p>
              <p class="hint">即将支持 MCP 服务器配置</p>
            </div>
          </div>

          <!-- 文件树 -->
          <div v-if="selectedWorkspace && workspaceTab === 'files'" class="panel-content" @click="closeContextMenu" @contextmenu.prevent>
            <div v-if="isLoadingFiles" class="loading-state">
              <div class="spinner"></div>
              <p>加载中...</p>
            </div>
            <div v-else>
              <div v-if="flatTree.length === 0" class="empty-state">
                <FolderOpen :size="48" />
                <p>此目录为空</p>
              </div>
              <div v-else class="files-list">
                <div
                  v-for="node in flatTree"
                  :key="node.path"
                  class="file-item"
                  :class="{ 'is-dir': node.isDirectory, 'is-selected': selectedFilePath === node.path }"
                  :style="{ paddingLeft: `${8 + node.depth * 16}px` }"
                  @click="node.isDirectory ? toggleFolder(node) : selectFile(node)"
                  @dblclick="!node.isDirectory ? previewFile(node) : null"
                  @contextmenu.prevent="showContextMenu($event, node)"
                >
                  <!-- 折叠箭头（文件夹专用） -->
                  <span v-if="node.isDirectory" class="toggle-icon">
                    <ChevronDown v-if="expandedFolders.has(node.path)" :size="13" />
                    <ChevronRight v-else :size="13" />
                  </span>
                  <span v-else class="toggle-icon-placeholder" />

                  <div class="file-icon">
                    <component :is="node.isDirectory ? (expandedFolders.has(node.path) ? FolderOpen : Folder) : FileText" :size="15" />
                  </div>
                  <div class="file-info">
                    <!-- 重命名输入框 -->
                    <input
                      v-if="renamingPath === node.path"
                      ref="renameInputRef"
                      v-model="renameValue"
                      class="rename-input"
                      @click.stop
                      @keydown.enter="confirmRename(node)"
                      @keydown.esc="cancelRename"
                      @blur="cancelRename"
                    />
                    <span v-else class="file-name">{{ node.name }}</span>
                  </div>
                  <!-- 加载指示 -->
                  <span v-if="loadingFolders.has(node.path)" class="loading-dot">…</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 未选择工作区 -->
          <div v-if="!selectedWorkspace" class="panel-content">
            <div class="empty-state">
              <Folder :size="48" />
              <p>请在左侧选择一个工作区</p>
            </div>
          </div>
        </div>

        <!-- 模型配置 -->
        <div v-if="activePanel === 'model'" class="panel-section">
          <AIModelConfigPanel />
        </div>

        <!-- Skills 全局配置 -->
        <div v-if="activePanel === 'skills_global'" class="panel-section">
          <SkillsConfigPanel />
        </div>

        <!-- Prompt 配置 -->
        <div v-if="activePanel === 'prompt'" class="panel-section">
          <PromptAppsPanel />
        </div>
      </div>
    </div>
  </div>
  <!-- 右键上下文菜单 -->
  <Teleport to="body">
    <div
      v-if="contextMenu.visible"
      class="file-context-menu"
      :style="{ top: contextMenu.y + 'px', left: contextMenu.x + 'px' }"
      @click.stop
    >
      <button v-if="!contextMenu.node?.isDirectory" class="ctx-item" @click="previewFile(contextMenu.node!)">
        <Eye :size="15" />
        <span>预览</span>
      </button>
      <button class="ctx-item" @click="openInFinder(contextMenu.node!)">
        <FolderOpen :size="15" />
        <span>打开所在文件夹</span>
      </button>
      <div class="ctx-divider" />
      <button class="ctx-item" @click="startRename(contextMenu.node!)">
        <Pencil :size="15" />
        <span>重命名</span>
      </button>
      <button class="ctx-item danger" @click="deleteFileNode(contextMenu.node!)">
        <Trash2 :size="15" />
        <span>删除</span>
      </button>
    </div>

    <!-- 文件预览弹窗 -->
    <div v-if="preview.visible" class="preview-backdrop" @click.self="closePreview">
      <div class="preview-modal">
        <div class="preview-header">
          <div class="preview-title-row">
            <FileText :size="16" />
            <span class="preview-filename">{{ preview.name }}</span>
            <span class="preview-size">{{ formatSize(preview.size) }}</span>
            <span v-if="preview.isEditing" class="preview-editing-badge">{{ preview.dirty ? '编辑中（未保存）' : '编辑中' }}</span>
          </div>
          <div class="preview-path-row">
            <span class="preview-path">{{ preview.path }}</span>
          </div>
        </div>
        <div class="preview-toolbar">
          <template v-if="preview.isEditing">
            <button class="preview-btn" @click="cancelEdit">取消</button>
            <button class="preview-btn primary" :disabled="!preview.dirty" @click="saveEdit">保存</button>
          </template>
          <template v-else>
            <button class="preview-btn primary" @click="startEdit">编辑</button>
          </template>
          <button class="preview-btn" @click="closePreview">关闭</button>
        </div>
        <div class="preview-body">
          <div v-if="preview.loading" class="loading-state"><div class="spinner"></div><p>加载中...</p></div>
          <div v-else-if="preview.error" class="preview-error">{{ preview.error }}</div>
          <textarea
            v-else-if="preview.isEditing"
            v-model="preview.editContent"
            class="preview-editor"
            @input="preview.dirty = true"
          />
          <pre v-else class="preview-content"><code>{{ preview.content }}</code></pre>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import {
  Folder,
  FolderOpen,
  Plus,
  Sparkles,
  Server,
  Cpu,
  Command,
  FileText,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  BookOpen,
  Eye,
  Pencil,
  Trash2,
  Edit3,
  FolderInput,
  X
} from 'lucide-vue-next';
import AIModelConfigPanel from '@/views/ai/components/AIModelConfigPanel.vue';
import SkillsConfigPanel from '@/views/ai/components/SkillsConfigPanel.vue';
import PromptAppsPanel from '@/views/ai/components/PromptAppsPanel.vue';
import {
  getWorkspaceName,
  getWorkspaceHistory,
  getWorkspaceSkillsPath,
  addWorkspaceToHistory
} from '@/core/workspace/workspace-service';
import {
  useWorkspaceTabs,
  addWorkspaceTab
} from '@/core/workspace/workspace-tabs-service';
import { readDir, readTextFile } from '@tauri-apps/plugin-fs';
import { join, appDataDir } from '@tauri-apps/api/path';
import { invoke } from '@tauri-apps/api/core';
import {
  getSkillsList as getSkillsListAPI,
  getSkillDetail as getSkillDetailAPI,
  createSkill as createSkillAPI,
  updateSkill as updateSkillAPI,
  deleteSkill as deleteSkillAPI,
  importSkillFolder as importSkillFolderAPI,
  ensureAgentServerRunning,
  type Skill as SkillType,
  type SkillDetail as SkillDetailType
} from '@/api/agent/agentApi';

const router = useRouter();

// 工作区 Tab 管理
const { openTabs: workspaceTabs, loadTabs } = useWorkspaceTabs();

// 知识空间固定路径（appDataDir = ~/.lianshu/）
const knowledgeSpacePath = ref<string>('');

// 过滤掉知识空间路径的工作区列表（避免重复显示）
const filteredWorkspaceTabs = computed(() => {
  return workspaceTabs.value.filter(tab => tab.path !== knowledgeSpacePath.value);
});

const loadKnowledgeSpacePath = async () => {
  try {
    const base = await appDataDir();

    // 根据环境区分目录
    const isDev = import.meta.env.DEV;
    const workspaceName = isDev ? 'dev-workspace' : 'workspace';

    knowledgeSpacePath.value = await join(base, workspaceName);
  } catch (e) {
    console.error('获取知识空间路径失败:', e);
  }
};

const selectKnowledgeSpace = async () => {
  if (!knowledgeSpacePath.value) return;
  activePanel.value = 'workspace';
  selectedWorkspace.value = knowledgeSpacePath.value;
  workspaceTab.value = 'files';
  await loadFiles(knowledgeSpacePath.value);
};

// 当前选中的工作区
const selectedWorkspace = ref<string>('');

// 当前激活的面板
const activePanel = ref<'workspace' | 'model' | 'image_hosting' | 'skills_global' | 'prompt'>('workspace');

// 工作区内的 Tab（Skills/MCP/文件）
const workspaceTab = ref<'skills' | 'mcp' | 'files'>('skills');

// AI 设置菜单配置
const aiSettingsMenu = [
  { id: 'model', label: '模型配置', icon: Cpu },
  { id: 'skills_global', label: 'Skills 配置', icon: Sparkles },
  { id: 'prompt', label: 'Prompt 配置', icon: Command }
];

// Skills 数据
const skills = ref<Array<{ name: string; description: string; path: string; folderName: string }>>([]);
const isLoadingSkills = ref(false);
const skillsPath = ref('');

// Skills CRUD 状态
type SkillViewState = 'list' | 'detail';
const skillViewState = ref<SkillViewState>('list');
const currentSkill = ref<SkillDetailType | null>(null);
const isEditingSkill = ref(false);
const showSkillCreateDialog = ref(false);
const skillEditForm = ref({ name: '', description: '', content: '' });
const newSkillForm = ref({ name: '', description: '' });

// Skills 启用/禁用状态（存 localStorage）
const disabledSkills = ref<Set<string>>(new Set());

const loadDisabledSkills = (workspacePath: string) => {
  try {
    const key = `disabled_skills_${workspacePath}`;
    const saved = localStorage.getItem(key);
    disabledSkills.value = saved ? new Set(JSON.parse(saved)) : new Set();
  } catch {
    disabledSkills.value = new Set();
  }
};

const toggleSkill = (folderName: string) => {
  const newSet = new Set(disabledSkills.value);
  if (newSet.has(folderName)) {
    newSet.delete(folderName);
  } else {
    newSet.add(folderName);
  }
  disabledSkills.value = newSet;
  if (selectedWorkspace.value) {
    const key = `disabled_skills_${selectedWorkspace.value}`;
    localStorage.setItem(key, JSON.stringify([...newSet]));
  }
};

// === 文件树相关逻辑（树形内联展开）===

interface FileEntry {
  name: string;
  isDirectory: boolean;
  size: number;
  path: string;
  depth: number;
}

// 根目录文件列表
const rootFiles = ref<FileEntry[]>([]);
const isLoadingFiles = ref(false);

// 展开状态：记录已展开文件夹路径
const expandedFolders = ref<Set<string>>(new Set());

// 子项缓存：path -> children
const childrenCache = ref<Map<string, FileEntry[]>>(new Map());

// 正在加载中的文件夹
const loadingFolders = ref<Set<string>>(new Set());

// 从 readDir 加载某路径的子项
const readChildren = async (dirPath: string, depth: number): Promise<FileEntry[]> => {
  try {
    const entries = await readDir(dirPath);
    const result: FileEntry[] = [];
    for (const entry of entries) {
      if (!entry.name || entry.name.startsWith('.')) continue;
      result.push({
        name: entry.name,
        isDirectory: !!entry.isDirectory,
        size: 0,
        path: await join(dirPath, entry.name),
        depth
      });
    }
    result.sort((a, b) => {
      if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    return result;
  } catch {
    return [];
  }
};

// 加载根目录
const loadFiles = async (dirPath: string) => {
  isLoadingFiles.value = true;
  expandedFolders.value = new Set();
  childrenCache.value = new Map();
  rootFiles.value = [];
  try {
    rootFiles.value = await readChildren(dirPath, 0);
  } finally {
    isLoadingFiles.value = false;
  }
};

// 递归生成扁平树（带 depth）
const buildFlatTree = (items: FileEntry[]): FileEntry[] => {
  const result: FileEntry[] = [];
  for (const item of items) {
    result.push(item);
    if (item.isDirectory && expandedFolders.value.has(item.path)) {
      const children = childrenCache.value.get(item.path) || [];
      result.push(...buildFlatTree(children));
    }
  }
  return result;
};

const flatTree = computed(() => buildFlatTree(rootFiles.value));

// 点击文件夹：展开/折叠，懒加载子项
const toggleFolder = async (node: FileEntry) => {
  const path = node.path;
  if (expandedFolders.value.has(path)) {
    expandedFolders.value.delete(path);
    expandedFolders.value = new Set(expandedFolders.value);
  } else {
    if (!childrenCache.value.has(path)) {
      loadingFolders.value.add(path);
      loadingFolders.value = new Set(loadingFolders.value);
      const children = await readChildren(path, node.depth + 1);
      childrenCache.value.set(path, children);
      childrenCache.value = new Map(childrenCache.value);
      loadingFolders.value.delete(path);
      loadingFolders.value = new Set(loadingFolders.value);
    }
    expandedFolders.value.add(path);
    expandedFolders.value = new Set(expandedFolders.value);
  }
};

// 切换到文件 Tab
const switchToFiles = async () => {
  workspaceTab.value = 'files';
  if (selectedWorkspace.value) {
    await loadFiles(selectedWorkspace.value);
  }
};

// 文件大小格式化
const formatSize = (bytes: number): string => {
  if (bytes === 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

// === 文件选中 ===
const selectedFilePath = ref('');
const selectFile = (node: FileEntry) => {
  selectedFilePath.value = node.path;
};

// === 右键上下文菜单 ===
const contextMenu = ref<{ visible: boolean; x: number; y: number; node: FileEntry | null }>({
  visible: false, x: 0, y: 0, node: null
});

const showContextMenu = (e: MouseEvent, node: FileEntry) => {
  contextMenu.value = { visible: true, x: e.clientX, y: e.clientY, node };
  // 全局点击关闭
  window.addEventListener('click', closeContextMenu, { once: true });
};

const closeContextMenu = () => {
  contextMenu.value.visible = false;
};

// === 重命名 ===
const renamingPath = ref('');
const renameValue = ref('');
const renameInputRef = ref<HTMLInputElement | null>(null);

const startRename = (node: FileEntry) => {
  closeContextMenu();
  renamingPath.value = node.path;
  renameValue.value = node.name;
  setTimeout(() => renameInputRef.value?.select(), 50);
};

const cancelRename = () => {
  renamingPath.value = '';
  renameValue.value = '';
};

const confirmRename = async (node: FileEntry) => {
  const newName = renameValue.value.trim();
  if (!newName || newName === node.name) { cancelRename(); return; }
  try {
    const { rename } = await import('@tauri-apps/plugin-fs');
    const parentDir = node.path.substring(0, node.path.lastIndexOf('/'));
    const newPath = `${parentDir}/${newName}`;
    await rename(node.path, newPath);
    // 刷新父目录
    const parentPath = parentDir;
    if (expandedFolders.value.has(parentPath) || rootFiles.value.some(f => f.path === node.path)) {
      const depth = node.depth;
      const newChildren = await readChildren(parentPath, depth);
      if (depth === 0) {
        rootFiles.value = newChildren;
      } else {
        childrenCache.value.set(parentPath, newChildren);
        childrenCache.value = new Map(childrenCache.value);
      }
    }
  } catch (e) {
    console.error('重命名失败:', e);
  }
  cancelRename();
};

// === 删除 ===
const deleteFileNode = async (node: FileEntry) => {
  closeContextMenu();
  if (!confirm(`确定删除 "${node.name}"？此操作不可撤销。`)) return;
  try {
    const { remove } = await import('@tauri-apps/plugin-fs');
    await remove(node.path, { recursive: node.isDirectory });
    // 刷新：从缓存或根列表移除
    const parentDir = node.path.substring(0, node.path.lastIndexOf('/'));
    if (node.depth === 0) {
      rootFiles.value = rootFiles.value.filter(f => f.path !== node.path);
    } else {
      const siblings = (childrenCache.value.get(parentDir) || []).filter(f => f.path !== node.path);
      childrenCache.value.set(parentDir, siblings);
      childrenCache.value = new Map(childrenCache.value);
    }
    expandedFolders.value.delete(node.path);
    expandedFolders.value = new Set(expandedFolders.value);
  } catch (e) {
    console.error('删除失败:', e);
    alert('删除失败：' + String(e));
  }
};

// === 打开所在文件夹 ===
const openInFinder = async (node: FileEntry) => {
  closeContextMenu();
  try {
    const { open } = await import('@tauri-apps/plugin-shell');
    const dir = node.isDirectory ? node.path : node.path.substring(0, node.path.lastIndexOf('/'));
    await open(dir);
  } catch (e) {
    console.error('打开文件夹失败:', e);
  }
};

// === 文件预览 ===
const preview = ref({
  visible: false,
  loading: false,
  error: '',
  name: '',
  path: '',
  size: 0,
  content: '',
  editContent: '',
  isEditing: false,
  dirty: false
});

const previewFile = async (node: FileEntry) => {
  closeContextMenu();
  preview.value = { visible: true, loading: true, error: '', name: node.name, path: node.path, size: node.size, content: '', editContent: '', isEditing: false, dirty: false };
  try {
    const content = await readTextFile(node.path);
    preview.value.content = content;
    preview.value.editContent = content;
  } catch (e) {
    preview.value.error = String(e);
  } finally {
    preview.value.loading = false;
  }
};

const closePreview = () => {
  if (preview.value.dirty && !confirm('有未保存的更改，确定关闭？')) return;
  preview.value.visible = false;
};

const startEdit = () => {
  preview.value.editContent = preview.value.content;
  preview.value.isEditing = true;
  preview.value.dirty = false;
};

const cancelEdit = () => {
  if (preview.value.dirty && !confirm('放弃更改？')) return;
  preview.value.isEditing = false;
  preview.value.dirty = false;
};

const saveEdit = async () => {
  try {
    const { writeTextFile } = await import('@tauri-apps/plugin-fs');
    await writeTextFile(preview.value.path, preview.value.editContent);
    preview.value.content = preview.value.editContent;
    preview.value.isEditing = false;
    preview.value.dirty = false;
  } catch (e) {
    alert('保存失败：' + String(e));
  }
};

// 选择工作区菜单项
const selectWorkspaceMenu = async (path: string) => {
  activePanel.value = 'workspace';
  selectedWorkspace.value = path;
  localStorage.setItem('workspace_home_selected', path);
  await loadSkills(path);
  if (workspaceTab.value === 'files') {
    await loadFiles(path);
  }
};

const handleAddWorkspace = async () => {
  try {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const selected = await open({
      directory: true,
      multiple: false,
      title: '选择工作区目录'
    });

    if (selected) {
      const tab = addWorkspaceTab(selected);
      if (tab) {
        addWorkspaceToHistory(selected);
        selectWorkspaceMenu(selected);
      }
    }
  } catch (error) {
    console.error('选择工作区失败:', error);
  }
};

// 加载技能列表
const loadSkills = async (workspacePath: string) => {
  if (!workspacePath) return;

  isLoadingSkills.value = true;
  skills.value = [];
  skillViewState.value = 'list';
  currentSkill.value = null;
  loadDisabledSkills(workspacePath);

  try {
    // 优先走 Agent Server API（Server 端用 Node.js fs，不受 Tauri 权限限制）
    try {
      await ensureAgentServerRunning();
      const response = await getSkillsListAPI('project', workspacePath);
      if (response.success) {
        skills.value = (response.skills || []).map(s => ({
          name: s.name,
          description: s.description,
          path: s.path,
          folderName: s.folderName
        }));
        // 仅用于显示，拼接路径字符串即可
        skillsPath.value = workspacePath + '/skills';
        return;
      }
    } catch {
      // Agent Server 未启动，fallback 到 Tauri readDir
    }

    // Fallback: 通过 Tauri 前端 API 读取
    // getWorkspaceSkillsPath 会调用 ensureWorkspaceStructure（需要 fs 权限）
    try {
      await invoke('allow_directory_scope', { path: workspacePath });
      const skillsDirPath = await getWorkspaceSkillsPath(workspacePath);
      skillsPath.value = skillsDirPath;

      const entries = await readDir(skillsDirPath);
      for (const entry of entries) {
        if (entry.isDirectory && entry.name) {
          const skillFilePath = await join(skillsDirPath, entry.name, 'SKILL.md');
          try {
            const content = await readTextFile(skillFilePath);
            const { name, description } = parseSkillFile(content, entry.name);
            skills.value.push({
              name,
              description,
              path: await join(skillsDirPath, entry.name),
              folderName: entry.name
            });
          } catch {
            // 忽略没有 SKILL.md 的目录
          }
        }
      }
    } catch {
      // 权限不足或目录不存在，静默处理，显示空列表
      skillsPath.value = workspacePath + '/skills';
    }
  } catch (error) {
    console.error('加载技能列表失败:', error);
  } finally {
    isLoadingSkills.value = false;
  }
};

// Skills CRUD 操作
const showCreateSkillDialog = () => {
  newSkillForm.value = { name: '', description: '' };
  showSkillCreateDialog.value = true;
};

const showImportFolderDialog = async () => {
  try {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const selected = await open({
      directory: true,
      multiple: false,
      title: '选择包含 SKILL.md 的文件夹'
    });
    if (selected && selectedWorkspace.value) {
      await ensureAgentServerRunning();
      const result = await importSkillFolderAPI(selected, 'project', selectedWorkspace.value);
      if (result.success) {
        await loadSkills(selectedWorkspace.value);
      } else {
        alert(result.error || '导入失败');
      }
    }
  } catch (error) {
    console.error('导入文件夹失败:', error);
    alert('导入失败：' + String(error));
  }
};

const createWorkspaceSkill = async () => {
  if (!newSkillForm.value.name.trim() || !selectedWorkspace.value) return;
  try {
    await ensureAgentServerRunning();
    const result = await createSkillAPI({
      name: newSkillForm.value.name.trim(),
      description: newSkillForm.value.description.trim(),
      scope: 'project',
      projectPath: selectedWorkspace.value
    });
    if (result.success && result.folderName) {
      showSkillCreateDialog.value = false;
      await loadSkills(selectedWorkspace.value);
      // 进入详情编辑模式
      const detailRes = await getSkillDetailAPI(result.folderName, 'project', selectedWorkspace.value);
      if (detailRes.success && detailRes.skill) {
        currentSkill.value = detailRes.skill;
        skillEditForm.value = {
          name: detailRes.skill.name,
          description: detailRes.skill.description,
          content: detailRes.skill.content
        };
        skillViewState.value = 'detail';
        isEditingSkill.value = true;
      }
    } else {
      alert(result.error || '创建失败');
    }
  } catch (error) {
    console.error('创建技能失败:', error);
    alert('创建失败：' + String(error));
  }
};

const viewWorkspaceSkill = async (skill: { name: string; folderName: string }) => {
  if (!selectedWorkspace.value) return;
  try {
    isLoadingSkills.value = true;
    await ensureAgentServerRunning();
    const response = await getSkillDetailAPI(skill.folderName, 'project', selectedWorkspace.value);
    if (response.success && response.skill) {
      currentSkill.value = response.skill;
      skillEditForm.value = {
        name: response.skill.name,
        description: response.skill.description,
        content: response.skill.content
      };
      skillViewState.value = 'detail';
      isEditingSkill.value = false;
    } else {
      alert(response.error || '获取详情失败');
    }
  } catch (error) {
    console.error('获取技能详情失败:', error);
    alert('获取详情失败：' + String(error));
  } finally {
    isLoadingSkills.value = false;
  }
};

const startEditSkill = () => {
  if (currentSkill.value) {
    skillEditForm.value.content = currentSkill.value.content;
    isEditingSkill.value = true;
  }
};

const cancelEditSkill = () => {
  isEditingSkill.value = false;
  if (currentSkill.value) {
    skillEditForm.value.content = currentSkill.value.content;
  }
};

const saveWorkspaceSkill = async () => {
  if (!currentSkill.value || !selectedWorkspace.value) return;
  try {
    await ensureAgentServerRunning();
    const result = await updateSkillAPI(
      currentSkill.value.folderName,
      skillEditForm.value.content,
      'project',
      selectedWorkspace.value
    );
    if (result.success) {
      currentSkill.value.content = skillEditForm.value.content;
      isEditingSkill.value = false;
      // 刷新列表以更新可能变化的名称/描述
      await loadSkills(selectedWorkspace.value);
      skillViewState.value = 'detail';
    } else {
      alert(result.error || '保存失败');
    }
  } catch (error) {
    console.error('保存技能失败:', error);
    alert('保存失败：' + String(error));
  }
};

const confirmDeleteSkill = async () => {
  if (!currentSkill.value || !selectedWorkspace.value) return;
  if (!confirm(`确定删除技能 "${currentSkill.value.name}"？此操作不可撤销。`)) return;
  try {
    await ensureAgentServerRunning();
    const result = await deleteSkillAPI(currentSkill.value.folderName, 'project', selectedWorkspace.value);
    if (result.success) {
      currentSkill.value = null;
      skillViewState.value = 'list';
      await loadSkills(selectedWorkspace.value);
    } else {
      alert(result.error || '删除失败');
    }
  } catch (error) {
    console.error('删除技能失败:', error);
    alert('删除失败：' + String(error));
  }
};

const backToSkillList = () => {
  skillViewState.value = 'list';
  currentSkill.value = null;
  isEditingSkill.value = false;
};

// 解析 SKILL.md 文件
const parseSkillFile = (content: string, fallbackName: string): { name: string; description: string } => {
  let name = fallbackName;
  let description = '';
  
  const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
  if (frontmatterMatch) {
    const frontmatter = frontmatterMatch[1];
    
    const nameMatch = frontmatter.match(/name:\s*(.+)/);
    if (nameMatch) {
      name = nameMatch[1].trim();
    }
    
    const descMatch = frontmatter.match(/description:\s*(.+)/);
    if (descMatch) {
      description = descMatch[1].trim();
    }
  }
  
  return { name, description };
};


onMounted(async () => {
  loadTabs();
  await loadKnowledgeSpacePath();
  
  // 恢复上次选中的工作区
  const savedWorkspace = localStorage.getItem('workspace_home_selected');
  if (savedWorkspace && workspaceTabs.value.some(t => t.path === savedWorkspace)) {
    selectWorkspaceMenu(savedWorkspace);
  } else if (workspaceTabs.value.length > 0) {
    selectWorkspaceMenu(workspaceTabs.value[0].path);
  }
});
</script>

<style scoped>
.workspace-home-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  background: var(--color-bg-primary);
}

/* 主内容区 */
.main-content {
  display: flex;
  flex: 1;
  overflow: hidden;
}

/* 左侧菜单面板 */
.menu-panel {
  width: 240px;
  flex-shrink: 0;
  border-right: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  background: var(--color-bg-primary);
  overflow-y: auto;
  padding: 12px;
}

.menu-section {
  margin-bottom: 24px;
}

.section-title {
  font-size: 11px;
  font-weight: 600;
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 8px 12px 8px;
  margin-bottom: 4px;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 6px 12px;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all 0.2s ease;
  color: var(--color-text-secondary);
  margin: 1px 0;
}

.menu-item:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.menu-item.active {
  background: var(--color-bg-active);
  color: var(--color-text-primary);
  font-weight: 500;
}

.menu-item.add-item {
  border: 1px dashed var(--color-border);
  margin-top: 4px;
}

.menu-item.add-item:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

/* 知识空间固定条目 */
.knowledge-space-item {
  position: relative;
}

.knowledge-icon {
  color: var(--color-primary) !important;
}

.fixed-badge {
  margin-left: auto;
  font-size: 10px;
  color: var(--color-text-tertiary);
  background: var(--color-bg-hover);
  padding: 1px 5px;
  border-radius: 4px;
  white-space: nowrap;
  flex-shrink: 0;
}

.menu-icon {
  flex-shrink: 0;
}

.menu-label {
  font-size: 14px;
  font-weight: 400;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 右侧内容面板 */
.content-panel {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

.panel-section {
  height: 100%;
}

.panel-header {
  margin-bottom: 20px;
}

.panel-title {
  margin: 0 0 4px;
  font-size: 20px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.panel-subtitle {
  font-size: 13px;
  color: var(--color-text-tertiary);
}

/* 工作区 Tab 切换 */
.workspace-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--color-border);
}

.ws-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  font-size: 14px;
  font-weight: 400;
  color: var(--color-text-secondary);
  background: transparent;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all 0.2s ease;
}

.ws-tab:hover {
  color: var(--color-text-primary);
  background: var(--color-bg-hover);
}

.ws-tab.active {
  color: var(--color-text-primary);
  background: var(--color-bg-active);
  font-weight: 500;
}

.panel-content {
  height: calc(100% - 80px);
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 300px;
  color: var(--color-text-tertiary);
  text-align: center;
}

.empty-state svg {
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-state p {
  margin: 4px 0;
  font-size: 14px;
}

.empty-state .hint {
  font-size: 12px;
  opacity: 0.7;
}

/* 加载状态 */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: var(--color-text-tertiary);
}

.spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 16px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 技能列表 - 不再使用旧的单列布局 */

/* 面包屑导航 */
.file-breadcrumb {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
  padding: 0 0 12px;
  margin-bottom: 12px;
  border-bottom: 1px solid var(--color-border);
}

.breadcrumb-item {
  display: flex;
  align-items: center;
  gap: 2px;
  font-size: 13px;
  color: var(--color-text-secondary);
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 4px;
  transition: all 0.15s;
}

.breadcrumb-item:hover {
  color: var(--color-text-primary);
  background: var(--color-bg-hover);
}

.breadcrumb-item.active {
  color: var(--color-text-primary);
  font-weight: 500;
  cursor: default;
}

.breadcrumb-item.active:hover {
  background: transparent;
}

.breadcrumb-sep {
  color: var(--color-text-tertiary);
  margin-right: 2px;
}

/* 文件列表 */
.files-list {
  display: flex;
  flex-direction: column;
}

.file-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 8px;
  border-radius: 6px;
  cursor: default;
  transition: background 0.15s;
  color: var(--color-text-primary);
}

.file-item.is-dir {
  cursor: pointer;
}

.file-item:hover {
  background: var(--color-bg-hover);
}

.file-icon {
  flex-shrink: 0;
  color: var(--color-text-secondary);
}

.file-item.is-dir .file-icon {
  color: var(--color-primary);
}

.file-info {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.file-name {
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.file-meta {
  font-size: 11px;
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}

.file-arrow {
  flex-shrink: 0;
  color: var(--color-text-tertiary);
}

/* 树形展开图标 */
.toggle-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  flex-shrink: 0;
  color: var(--color-text-tertiary);
}

.toggle-icon-placeholder {
  display: inline-block;
  width: 16px;
  flex-shrink: 0;
}

.loading-dot {
  font-size: 12px;
  color: var(--color-text-tertiary);
  margin-left: auto;
  flex-shrink: 0;
}

/* 文件选中状态 */
.file-item.is-selected {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

/* 重命名输入框 */
.rename-input {
  width: 100%;
  border: 1px solid var(--color-primary);
  border-radius: 4px;
  padding: 2px 4px;
  font-size: 13px;
  color: var(--color-text-primary);
  background: var(--color-bg-secondary);
  outline: none;
}

/* 右键上下文菜单 */
.file-context-menu {
  position: fixed;
  z-index: 9999;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  padding: 4px;
  min-width: 160px;
  display: flex;
  flex-direction: column;
}

.ctx-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border: none;
  background: none;
  width: 100%;
  text-align: left;
  border-radius: 4px;
  cursor: pointer;
  color: var(--color-text-primary);
  font-size: 13px;
  transition: all 0.2s;
}

.ctx-item:hover {
  background: var(--color-bg-hover);
}

.ctx-item.danger {
  color: var(--color-error);
}

.ctx-item.danger:hover {
  background: rgba(var(--color-error-rgb), 0.1);
}

.ctx-divider {
  height: 1px;
  background: var(--color-border);
  margin: 4px 0;
}

/* 预览弹窗 */
.preview-backdrop {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(4px);
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.preview-modal {
  background: var(--color-bg-primary);
  border-radius: 8px;
  border: 1px solid var(--color-border);
  width: 100%;
  max-width: 800px;
  height: 80vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  overflow: hidden;
}

.preview-header {
  padding: 12px 16px;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-bg-secondary);
  flex-shrink: 0;
}

.preview-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.preview-file-icon {
  color: var(--color-text-secondary);
}

.preview-filename {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
}

.preview-size {
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.preview-editing-badge {
  font-size: 11px;
  color: var(--color-primary);
  background: var(--color-primary-alpha);
  padding: 2px 6px;
  border-radius: 4px;
}

.preview-path-row {
  margin-top: 4px;
  padding-left: 24px;
}

.preview-path {
  font-size: 11px;
  color: var(--color-text-tertiary);
  word-break: break-all;
}

.preview-toolbar {
  padding: 8px 16px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-bg-primary);
  flex-shrink: 0;
}

.preview-btn {
  padding: 4px 12px;
  border: 1px solid var(--color-border);
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.preview-btn:hover:not(:disabled) {
  background: var(--color-bg-hover);
}

.preview-btn.primary {
  background: var(--color-primary);
  color: #fff;
  border-color: var(--color-primary);
}

.preview-btn.primary:hover:not(:disabled) {
  opacity: 0.9;
}

.preview-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.preview-body {
  flex: 1;
  overflow: auto;
  position: relative;
  background: var(--color-bg-secondary);
}

.preview-content, .preview-editor {
  margin: 0;
  padding: 16px;
  width: 100%;
  height: 100%;
  font-family: monospace;
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-text-primary);
  white-space: pre-wrap;
  word-break: break-all;
}

.preview-editor {
  background: var(--color-bg-primary);
  border: none;
  outline: none;
  resize: none;
}

/* Skills 空状态卡片 */
.skills-empty-card {
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1.5px dashed var(--color-border);
  border-radius: 12px;
  padding: 48px 24px;
  margin-top: 8px;
}

.skills-empty-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.skills-empty-icon {
  color: var(--color-text-tertiary);
  opacity: 0.5;
  margin-bottom: 16px;
}

.skills-empty-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0 0 8px;
}

.skills-empty-hint {
  font-size: 13px;
  color: var(--color-text-tertiary);
  margin: 0 0 24px;
}

.skills-empty-actions {
  display: flex;
  gap: 12px;
}

.skills-add-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 24px;
  font-size: 14px;
  font-weight: 500;
  color: #fff;
  background: var(--color-primary);
  border: none;
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.2s;
}

.skills-add-btn:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

.skills-import-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 20px;
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-secondary);
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.2s;
}

.skills-import-btn:hover {
  color: var(--color-text-primary);
  border-color: var(--color-primary);
}

/* Skills Section */
.skills-section {
  display: flex;
  flex-direction: column;
}

.skills-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.skills-section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.skills-section-icon {
  color: var(--color-primary);
}

.skills-count {
  font-size: 13px;
  font-weight: 400;
  color: var(--color-text-tertiary);
}

.skills-header-actions {
  display: flex;
  gap: 8px;
}

/* 两列网格 */
.skills-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.skill-grid-card {
  display: flex;
  flex-direction: column;
  padding: 16px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s;
  min-height: 120px;
}

.skill-grid-card:hover {
  border-color: var(--color-primary);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
}

.skill-grid-card-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

.skill-grid-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.skill-grid-icon {
  color: var(--color-primary);
  flex-shrink: 0;
}

.skill-grid-desc {
  flex: 1;
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.skill-grid-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
}

/* Toggle 开关 */
.skill-toggle {
  position: relative;
  display: inline-block;
  width: 36px;
  height: 20px;
  cursor: pointer;
}

.skill-toggle input {
  opacity: 0;
  width: 0;
  height: 0;
}

.skill-toggle-slider {
  position: absolute;
  inset: 0;
  background: var(--color-border);
  border-radius: 20px;
  transition: all 0.25s;
}

.skill-toggle-slider::before {
  content: '';
  position: absolute;
  width: 16px;
  height: 16px;
  left: 2px;
  bottom: 2px;
  background: #fff;
  border-radius: 50%;
  transition: all 0.25s;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
}

.skill-toggle input:checked + .skill-toggle-slider {
  background: var(--color-primary);
}

.skill-toggle input:checked + .skill-toggle-slider::before {
  transform: translateX(16px);
}

/* 详情页操作按钮（仅详情页使用） */
.skill-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  font-size: 13px;
  font-weight: 500;
  border: 1px solid var(--color-border);
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all 0.2s;
}

.skill-action-btn:hover:not(:disabled) {
  background: var(--color-bg-hover);
}

.skill-action-btn.is-primary {
  background: var(--color-primary);
  color: #fff;
  border-color: var(--color-primary);
}

.skill-action-btn.is-primary:hover:not(:disabled) {
  opacity: 0.9;
}

.skill-action-btn.is-danger {
  color: var(--color-error);
  border-color: var(--color-error);
}

.skill-action-btn.is-danger:hover {
  background: rgba(var(--color-error-rgb, 239, 68, 68), 0.1);
}

/* Skill 详情头部 */
.skill-detail-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--color-border);
}

.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  font-size: 13px;
  color: var(--color-text-secondary);
  background: transparent;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all 0.2s;
}

.back-btn:hover {
  color: var(--color-text-primary);
  background: var(--color-bg-hover);
}

.skill-detail-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
  flex: 1;
}

.skill-detail-actions {
  display: flex;
  gap: 8px;
}

/* Skill 详情内容 */
.skill-detail-body {
  flex: 1;
  overflow: auto;
  height: calc(100% - 70px);
}

.skill-editor {
  width: 100%;
  height: 100%;
  min-height: 400px;
  padding: 16px;
  font-family: monospace;
  font-size: 13px;
  line-height: 1.6;
  color: var(--color-text-primary);
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  resize: none;
  outline: none;
}

.skill-editor:focus {
  border-color: var(--color-primary);
}

.skill-preview {
  margin: 0;
  padding: 16px;
  font-family: monospace;
  font-size: 13px;
  line-height: 1.6;
  color: var(--color-text-primary);
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  white-space: pre-wrap;
  word-break: break-all;
  overflow: auto;
  max-height: calc(100% - 20px);
}

/* 对话框 */
.dialog-backdrop {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(4px);
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.dialog-modal {
  background: var(--color-bg-primary);
  border-radius: 12px;
  border: 1px solid var(--color-border);
  width: 100%;
  max-width: 440px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  overflow: hidden;
}

.dialog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--color-border);
}

.dialog-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.dialog-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  color: var(--color-text-tertiary);
  border-radius: 6px;
  cursor: pointer;
}

.dialog-close:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.skill-dialog-body {
  padding: 20px;
}

.skill-dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 20px;
  border-top: 1px solid var(--color-border);
}

.skill-dialog-btn {
  padding: 6px 16px;
  font-size: 13px;
  font-weight: 500;
  border: 1px solid var(--color-border);
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.skill-dialog-btn:hover:not(:disabled) {
  background: var(--color-bg-hover);
}

.skill-dialog-btn.is-primary {
  background: var(--color-primary);
  color: #fff;
  border-color: var(--color-primary);
}

.skill-dialog-btn.is-primary:hover:not(:disabled) {
  opacity: 0.9;
}

.skill-dialog-btn.is-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.skill-form-group {
  margin-bottom: 16px;
}

.skill-form-group:last-child {
  margin-bottom: 0;
}

.skill-form-group label {
  display: block;
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-secondary);
  margin-bottom: 6px;
}

.skill-form-input {
  width: 100%;
  padding: 8px 12px;
  font-size: 14px;
  color: var(--color-text-primary);
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  outline: none;
  transition: border-color 0.2s;
  box-sizing: border-box;
}

.skill-form-input:focus {
  border-color: var(--color-primary);
}

.preview-error {
  padding: 24px;
  text-align: center;
  color: var(--color-error);
}
</style>

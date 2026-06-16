<script setup lang="ts">
import { ref, onMounted } from 'vue';
import {
  Sparkles,
  Upload,
  Trash2,
  FileText,
  CheckCircle2,
  AlertCircle,
  FolderOpen,
  Edit3,
  FolderInput,
  X,
  ChevronLeft,
  ExternalLink
} from 'lucide-vue-next';
import { ElMessage } from 'element-plus';
import { Command } from '@tauri-apps/plugin-shell';
import {
  getSkillsList,
  getSkillDetail,
  saveSkill,
  createSkill,
  deleteSkill as deleteSkillAPI,
  ensureAgentServerRunning,
  type Skill,
  type SkillDetail
} from '@/api/agent/agentApi';
import {
  parseSkillFrontmatter,
  extractDescriptionFromBody,
  type SkillFrontmatter
} from '@/core/utils/skillParser';

// 导入方式类型
type ImportMethod = 'create' | 'upload' | 'folder';

// 视图状态
type ViewState = 'list' | 'detail';

// 状态
const skills = ref<Skill[]>([]);
const currentSkill = ref<SkillDetail | null>(null);
const viewState = ref<ViewState>('list');
const isImporting = ref(false);
const isLoading = ref(false);
const isEditing = ref(false);
const fileInputRef = ref<HTMLInputElement | null>(null);
const showImportDialog = ref(false);

// 编辑表单
const editForm = ref({
  name: '',
  description: '',
  content: ''
});

// 初始化数据
onMounted(async () => {
  await loadSkills();
});

// 从后端加载 Skills
const loadSkills = async () => {
  try {
    isLoading.value = true;

    // 确保 Agent Server 运行
    await ensureAgentServerRunning();

    // 获取 Skills 列表
    const response = await getSkillsList();

    if (response.success && response.skills) {
      skills.value = response.skills;
    }
  } catch (error: any) {
    console.error('Failed to load skills:', error);
    ElMessage.error('加载技能列表失败：' + (error.message || error));
  } finally {
    isLoading.value = false;
  }
};

// 查看技能详情
const viewSkillDetail = async (skill: Skill) => {
  try {
    isLoading.value = true;
    const response = await getSkillDetail(skill.folderName);

    if (response.success && response.skill) {
      currentSkill.value = response.skill;
      editForm.value = {
        name: response.skill.name,
        description: response.skill.description,
        content: response.skill.content
      };
      viewState.value = 'detail';
    } else {
      throw new Error(response.error || '获取详情失败');
    }
  } catch (error: any) {
    console.error('Failed to load skill detail:', error);
    ElMessage.error('加载技能详情失败：' + (error.message || error));
  } finally {
    isLoading.value = false;
  }
};

// 返回列表
const backToList = () => {
  if (isEditing.value) {
    if (confirm('有未保存的更改，确定要离开吗？')) {
      viewState.value = 'list';
      isEditing.value = false;
      currentSkill.value = null;
    }
  } else {
    viewState.value = 'list';
    currentSkill.value = null;
  }
};

// 开始编辑
const startEditing = () => {
  isEditing.value = true;
};

// 保存编辑
const saveEditing = async () => {
  if (!currentSkill.value) return;

  try {
    isLoading.value = true;

    const response = await saveSkill({
      name: editForm.value.name,
      description: editForm.value.description,
      content: editForm.value.content,
      folderName: currentSkill.value.folderName
    });

    if (response.success) {
      ElMessage.success('保存成功');
      isEditing.value = false;
      // 重新加载详情
      await viewSkillDetail({ folderName: currentSkill.value.folderName } as Skill);
      // 重新加载列表
      await loadSkills();
    } else {
      throw new Error(response.error || '保存失败');
    }
  } catch (error: any) {
    console.error('Failed to save skill:', error);
    ElMessage.error('保存失败：' + (error.message || error));
  } finally {
    isLoading.value = false;
  }
};

// 取消编辑
const cancelEditing = () => {
  if (currentSkill.value) {
    editForm.value = {
      name: currentSkill.value.name,
      description: currentSkill.value.description,
      content: currentSkill.value.content
    };
  }
  isEditing.value = false;
};

// 打开导入对话框
const openImportDialog = () => {
  showImportDialog.value = true;
};

// 关闭导入对话框
const closeImportDialog = () => {
  showImportDialog.value = false;
};

// 创建新技能
const handleCreateNewSkill = async () => {
  const skillName = prompt('请输入技能名称：');
  if (!skillName || !skillName.trim()) return;

  try {
    isLoading.value = true;
    const response = await createSkill({
      name: skillName.trim(),
      description: ''
    });

    if (response.success && response.folderName) {
      ElMessage.success('技能创建成功');
      await loadSkills();
      // 进入详情编辑模式
      const detailRes = await getSkillDetail(response.folderName);
      if (detailRes.success && detailRes.skill) {
        currentSkill.value = detailRes.skill;
        editForm.value = {
          name: detailRes.skill.name,
          description: detailRes.skill.description,
          content: detailRes.skill.content
        };
        viewState.value = 'detail';
        isEditing.value = true;
      }
    } else {
      throw new Error(response.error || '创建失败');
    }
  } catch (error: any) {
    console.error('Failed to create skill:', error);
    ElMessage.error('创建技能失败：' + (error.message || error));
  } finally {
    isLoading.value = false;
  }
};

// 选择导入方式
const selectImportMethod = async (method: ImportMethod) => {
  closeImportDialog();

  switch (method) {
    case 'create':
      await handleCreateNewSkill();
      break;
    case 'upload':
      fileInputRef.value?.click();
      break;
    case 'folder':
      handleFolderChange();
      break;
  }
};

// 处理文件上传
const handleFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  // 验证文件类型
  if (!file.name.toLowerCase().endsWith('.md')) {
    ElMessage.error('仅支持 Markdown (.md) 格式的技能文件');
    return;
  }

  importSkill(file);

  // 清除 input 以为下一次选择做准备
  input.value = '';
};

// 处理文件夹选择
const handleFolderChange = async () => {
  try {
    isImporting.value = true;

    // 使用 Tauri dialog 选择文件夹
    const { open } = await import('@tauri-apps/plugin-dialog');
    const selected = await open({
      directory: true,
      multiple: false,
      title: '选择技能文件夹（需包含 SKILL.md）',
    });

    if (!selected || typeof selected !== 'string') {
      isImporting.value = false;
      return;
    }

    // 调用后端 API 导入文件夹
    const response = await fetch('http://127.0.0.1:31415/api/skill/import-folder', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        folderPath: selected,
      }),
    });

    const result = await response.json();

    if (result.success) {
      ElMessage.success(result.message || '文件夹导入成功');
      // 重新加载列表
      await loadSkills();
    } else {
      throw new Error(result.error || '导入失败');
    }
  } catch (error: any) {
    console.error('Failed to import folder:', error);
    ElMessage.error('导入失败：' + (error.message || error));
  } finally {
    isImporting.value = false;
  }
};

// 导入 Skill
const importSkill = async (file: File) => {
  isImporting.value = true;

  try {
    // 读取文件内容
    const content = await file.text();
    const fileName = file.name.replace('.md', '');

    // 尝试解析 frontmatter 获取真实名称
    const frontmatter = parseSkillFrontmatter(content);
    const skillName = frontmatter?.name || fileName;

    // 保存到后端
    const response = await saveSkill({
      id: fileName,
      name: skillName,
      content: content
    });

    if (response.success) {
      ElMessage.success(`技能 "${skillName}" 导入成功`);
      // 重新加载列表
      await loadSkills();
    } else {
      throw new Error(response.error || '导入失败');
    }
  } catch (error: any) {
    console.error('Failed to import skill:', error);
    ElMessage.error('导入失败：' + (error.message || error));
  } finally {
    isImporting.value = false;
  }
};

// 删除技能
const deleteSkillHandler = async (folderName: string) => {
  if (!confirm('确定要删除这个技能吗？')) {
    return;
  }

  try {
    const response = await deleteSkillAPI(folderName);

    if (response.success) {
      ElMessage.success('技能已删除');
      // 如果当前在详情页，返回列表
      if (viewState.value === 'detail') {
        viewState.value = 'list';
        currentSkill.value = null;
      }
      // 重新加载列表
      await loadSkills();
    } else {
      throw new Error(response.error || '删除失败');
    }
  } catch (error: any) {
    console.error('Failed to delete skill:', error);
    ElMessage.error('删除失败：' + (error.message || error));
  }
};

// 切换启用状态（暂时只在前端）
const toggleSkill = (skill: Skill) => {
  // TODO: 实现启用/禁用功能
  ElMessage.info('启用/禁用功能即将推出');
};

// 简单的 Markdown 渲染（仅用于预览）
const renderMarkdown = (content: string): string => {
  if (!content) return '';

  // 移除 frontmatter
  let text = content.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');

  // 转换标题
  text = text.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  text = text.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  text = text.replace(/^# (.*$)/gim, '<h1>$1</h1>');

  // 转换粗体和斜体
  text = text.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');

  // 转换列表
  text = text.replace(/^\* (.+)$/gim, '<li>$1</li>');
  text = text.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

  // 转换段落
  text = text.replace(/\n\n/g, '</p><p>');
  text = '<p>' + text + '</p>';

  return text;
};

// 打开文件夹
const openSkillFolder = async () => {
  if (!currentSkill.value) return;

  try {
    // 从 path 中提取文件夹路径
    const folderPath = currentSkill.value.path.replace('/SKILL.md', '');

    // 使用 shell 命令打开文件夹
    // macOS: open, Windows: explorer, Linux: xdg-open
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    const isWindows = navigator.platform.toUpperCase().indexOf('WIN') >= 0;

    if (isMac) {
      const command = Command.create('open', [folderPath]);
      await command.execute();
    } else if (isWindows) {
      const command = Command.create('explorer', [folderPath]);
      await command.execute();
    } else {
      const command = Command.create('xdg-open', [folderPath]);
      await command.execute();
    }

    ElMessage.success('已打开文件夹');
  } catch (error: any) {
    console.error('Failed to open folder:', error);
    ElMessage.error('打开文件夹失败：' + (error.message || error));
  }
};
</script>

<template>
  <div class="skills-config-panel">
    <!-- 头部 -->
    <div class="panel-header">
      <div class="header-left">
        <Sparkles :size="24" class="header-icon" />
        <h2>Skills 配置</h2>
      </div>
      <div class="header-actions">
        <button
          class="btn-import"
          @click="openImportDialog"
          :disabled="isImporting"
        >
          <Upload :size="18" />
          <span>{{ isImporting ? '导入中...' : '新建技能' }}</span>
        </button>
      </div>
    </div>

    <!-- 隐藏的文件输入 -->
    <input
      ref="fileInputRef"
      type="file"
      accept=".md"
      style="display: none"
      @change="handleFileChange"
    />

    <!-- 导入方式对话框 -->
    <Teleport to="body">
      <div v-if="showImportDialog" class="dialog-overlay" @click="closeImportDialog">
        <div class="dialog-content" @click.stop>
          <div class="dialog-header">
            <h3>新建技能</h3>
            <button class="btn-close" @click="closeImportDialog">
              <X :size="20" />
            </button>
          </div>

          <div class="import-methods">
            <!-- 直接编写 -->
            <button
              class="method-card"
              @click="selectImportMethod('create')"
            >
              <div class="method-icon">
                <Edit3 :size="24" />
              </div>
              <div class="method-info">
                <h4>直接编写技能</h4>
                <p>适合简单易描述的技能</p>
              </div>
            </button>

            <!-- 上传文件 -->
            <button
              class="method-card"
              @click="selectImportMethod('upload')"
            >
              <div class="method-icon">
                <Upload :size="24" />
              </div>
              <div class="method-info">
                <h4>上传技能</h4>
                <p>导入 .zip、.skill 或 .md 文件</p>
              </div>
            </button>

            <!-- 导入文件夹 -->
            <button
              class="method-card"
              @click="selectImportMethod('folder')"
            >
              <div class="method-icon">
                <FolderInput :size="24" />
              </div>
              <div class="method-info">
                <h4>导入文件夹</h4>
                <p>选择包含 SKILL.md 的技能文件夹</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- 加载状态 -->
    <div v-if="isLoading" class="loading-state">
      <div class="loading-spinner"></div>
      <p>加载中...</p>
    </div>

    <!-- 空状态 -->
    <div v-else-if="skills.length === 0" class="empty-state">
      <FolderOpen :size="64" class="empty-icon" />
      <h3>还没有技能</h3>
      <p>点击"新建技能"按钮来添加你的第一个技能</p>
      <button class="btn-primary" @click="openImportDialog">
        <Upload :size="18" />
        <span>新建技能</span>
      </button>
    </div>

    <!-- 技能列表 -->
    <div v-if="viewState === 'list' && !isLoading && skills.length > 0" class="skills-list">
      <div
        v-for="skill in skills"
        :key="skill.folderName"
        class="skill-card"
        @click="viewSkillDetail(skill)"
      >
        <div class="skill-header">
          <div class="skill-icon">
            <FileText :size="20" />
          </div>
          <div class="skill-info">
            <h3 class="skill-name">{{ skill.name }}</h3>
            <p class="skill-description">{{ skill.description }}</p>
          </div>
          <div class="skill-actions" @click.stop>
            <button
              class="btn-icon btn-danger"
              @click="deleteSkillHandler(skill.folderName)"
              title="删除"
            >
              <Trash2 :size="18" />
            </button>
          </div>
        </div>

        <!-- 技能元数据 -->
        <div class="skill-meta">
          <span v-if="skill.author" class="meta-tag">{{ skill.author }}</span>
          <span class="meta-tag">{{ skill.scope }}</span>
        </div>
      </div>
    </div>

    <!-- 技能详情 -->
    <div v-if="viewState === 'detail' && currentSkill" class="skill-detail">
      <!-- 详情头部 -->
      <div class="detail-header">
        <button class="btn-back" @click="backToList">
          <ChevronLeft :size="20" />
          <span>返回列表</span>
        </button>
        <div class="detail-actions">
          <button
            v-if="!isEditing"
            class="btn-edit"
            @click="startEditing"
          >
            <Edit3 :size="18" />
            <span>编辑</span>
          </button>
          <template v-else>
            <button class="btn-cancel" @click="cancelEditing">
              取消
            </button>
            <button class="btn-save" @click="saveEditing">
              保存
            </button>
          </template>
        </div>
      </div>

      <!-- 技能标题和路径 -->
      <div class="skill-title-section">
        <h2 class="skill-title">{{ currentSkill.name }}</h2>
        <button class="skill-path" @click="openSkillFolder" title="点击打开文件夹">
          <span class="path-text">{{ currentSkill.path }}</span>
          <ExternalLink :size="16" class="path-icon" />
        </button>
      </div>

      <!-- 详情内容 -->
      <div class="detail-content">
        <!-- 技能名称 -->
        <div class="detail-section">
          <label class="section-label">名称</label>
          <input
            v-if="isEditing"
            v-model="editForm.name"
            type="text"
            class="form-input"
            placeholder="技能名称"
          />
          <div v-else class="section-value">{{ currentSkill.name }}</div>
        </div>

        <!-- 技能描述 -->
        <div class="detail-section">
          <label class="section-label">描述</label>
          <textarea
            v-if="isEditing"
            v-model="editForm.description"
            class="form-textarea"
            placeholder="技能描述"
            rows="3"
          />
          <div v-else class="section-value">{{ currentSkill.description }}</div>
        </div>

        <!-- 技能内容 -->
        <div class="detail-section">
          <label class="section-label">技能内容 (Instructions)</label>
          <textarea
            v-if="isEditing"
            v-model="editForm.content"
            class="form-textarea form-content"
            placeholder="技能的完整内容（Markdown 格式）"
            rows="20"
          />
          <div v-else class="section-value content-preview" v-html="renderMarkdown(currentSkill.content)"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.skills-config-panel {
  padding: 24px;
  height: 100%;
  overflow-y: auto;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-icon {
  color: var(--color-warning);
}

.panel-header h2 {
  margin: 0;
  font-size: var(--font-size-2xl);
  font-weight: 600;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.btn-import,
.btn-primary {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: var(--color-info);
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: var(--font-size-sm);
  font-weight: 500;
  transition: all 0.2s;
}

.btn-import:hover:not(:disabled),
.btn-primary:hover {
  background: var(--color-lian-ji);
  transform: translateY(-1px);
}

.btn-import:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 对话框样式 */
.dialog-overlay {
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
  animation: fadeIn 0.2s ease-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.dialog-content {
  background: var(--color-bg-card);
  border-radius: 16px;
  padding: 32px;
  max-width: 600px;
  width: 90%;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: var(--shadow-lg);
  animation: slideUp 0.3s ease-out;
}

@keyframes slideUp {
  from {
    transform: translateY(20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.dialog-header h3 {
  margin: 0;
  font-size: var(--font-size-2xl);
  font-weight: 600;
  color: var(--color-text-primary);
}

.btn-close {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-text-secondary);
  transition: all 0.2s;
}

.btn-close:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.import-methods {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.method-card {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 20px;
  background: var(--color-bg-secondary);
  border: 2px solid transparent;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s;
  text-align: left;
  width: 100%;
}

.method-card:hover {
  background: var(--color-bg-hover);
  border-color: var(--color-info);
  transform: translateY(-2px);
  box-shadow: var(--shadow-sm);
}

.method-icon {
  flex-shrink: 0;
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg-card);
  border-radius: 12px;
  color: var(--color-text-secondary);
}

.method-card:hover .method-icon {
  color: var(--color-info);
}

.method-info {
  flex: 1;
}

.method-info h4 {
  margin: 0 0 4px 0;
  font-size: var(--font-size-md);
  font-weight: 600;
  color: var(--color-text-primary);
}

.method-info p {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.loading-state,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 64px 24px;
  text-align: center;
}

.loading-spinner {
  width: 48px;
  height: 48px;
  border: 4px solid var(--color-border);
  border-top-color: var(--color-info);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.empty-icon {
  color: var(--color-text-tertiary);
  margin-bottom: 16px;
}

.empty-state h3 {
  margin: 0 0 8px 0;
  font-size: var(--font-size-xl);
  font-weight: 600;
  color: var(--color-text-primary);
}

.empty-state p {
  margin: 0 0 24px 0;
  color: var(--color-text-secondary);
}

.skills-list {
  display: grid;
  gap: 16px;
}

.skill-card {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 20px;
  transition: all 0.2s;
  cursor: pointer;
}

.skill-card:hover {
  border-color: var(--color-info);
  box-shadow: var(--shadow-sm);
  transform: translateY(-2px);
}

.skill-card.disabled {
  opacity: 0.6;
}

.skill-header {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.skill-icon {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(var(--color-lian-ji-rgb), 0.12);
  border-radius: 8px;
  color: var(--color-info);
}

.skill-info {
  flex: 1;
  min-width: 0;
}

.skill-name {
  margin: 0 0 4px 0;
  font-size: var(--font-size-md);
  font-weight: 600;
  color: var(--color-text-primary);
}

.skill-description {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.5;
}

.skill-actions {
  display: flex;
  gap: 8px;
}

.btn-icon {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-text-secondary);
  transition: all 0.2s;
}

.btn-icon:hover {
  background: var(--color-bg-hover);
  border-color: var(--color-border);
}

.btn-icon.active {
  color: var(--color-success);
  border-color: var(--color-success);
  background: rgba(var(--color-lian-ti-rgb), 0.08);
}

.btn-icon.btn-danger:hover {
  color: var(--color-error);
  border-color: var(--color-error);
  background: rgba(255, 68, 87, 0.05);
}

.skill-meta {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  flex-wrap: wrap;
}

.meta-tag {
  padding: 4px 12px;
  background: var(--color-bg-hover);
  border-radius: 6px;
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  font-weight: 500;
}

/* 详情页面样式 */
.skill-detail {
  background: var(--color-bg-card);
  border-radius: 12px;
  padding: 24px;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--color-border);
}

.skill-title-section {
  margin-bottom: 24px;
}

.skill-title {
  margin: 0 0 8px 0;
  font-size: var(--font-size-2xl);
  font-weight: 700;
  color: var(--color-text-primary);
}

.skill-path {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: var(--color-bg-hover);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  font-family: 'Monaco', 'Menlo', 'Courier New', monospace;
}

.skill-path:hover {
  background: var(--color-bg-active);
  border-color: var(--color-border);
  color: var(--color-text-primary);
}

.path-text {
  max-width: 500px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.path-icon {
  flex-shrink: 0;
  opacity: 0.6;
}

.skill-path:hover .path-icon {
  opacity: 1;
}

.btn-back {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: transparent;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  transition: all 0.2s;
}

.btn-back:hover {
  background: var(--color-bg-hover);
  border-color: var(--color-border);
  color: var(--color-text-primary);
}

.detail-actions {
  display: flex;
  gap: 12px;
}

.btn-edit,
.btn-save,
.btn-cancel {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: var(--font-size-sm);
  font-weight: 500;
  transition: all 0.2s;
}

.btn-edit {
  background: var(--color-info);
  color: white;
}

.btn-edit:hover {
  background: var(--color-lian-ji);
}

.btn-save {
  background: var(--color-success);
  color: white;
}

.btn-save:hover {
  background: var(--color-success-dark, #059669);
}

.btn-cancel {
  background: var(--color-bg-hover);
  color: var(--color-text-secondary);
}

.btn-cancel:hover {
  background: var(--color-bg-active);
  color: var(--color-text-primary);
}

.detail-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.detail-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.section-label {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text-primary);
}

.section-value {
  padding: 12px;
  background: var(--color-bg-secondary);
  border-radius: 8px;
  color: var(--color-text-primary);
  line-height: 1.6;
}

.form-input,
.form-textarea {
  padding: 12px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  transition: all 0.2s;
  font-family: inherit;
}

.form-input:focus,
.form-textarea:focus {
  outline: none;
  border-color: var(--color-info);
  box-shadow: 0 0 0 3px rgba(var(--color-lian-ji-rgb), 0.1);
}

.form-textarea {
  resize: vertical;
  min-height: 100px;
}

.form-content {
  font-family: 'Monaco', 'Menlo', 'Courier New', monospace;
  font-size: var(--font-size-xs);
}

.content-preview {
  max-height: 600px;
  overflow-y: auto;
}

.content-preview h1 {
  font-size: var(--font-size-2xl);
  font-weight: 700;
  margin: 16px 0 8px 0;
  color: var(--color-text-primary);
}

.content-preview h2 {
  font-size: var(--font-size-xl);
  font-weight: 600;
  margin: 14px 0 6px 0;
  color: var(--color-text-primary);
}

.content-preview h3 {
  font-size: var(--font-size-md);
  font-weight: 600;
  margin: 12px 0 4px 0;
  color: var(--color-text-secondary);
}

.content-preview ul {
  margin: 8px 0;
  padding-left: 24px;
}

.content-preview li {
  margin: 4px 0;
  color: var(--color-text-secondary);
}

.content-preview p {
  margin: 8px 0;
  color: var(--color-text-secondary);
  line-height: 1.6;
}

.content-preview strong {
  font-weight: 600;
  color: var(--color-text-primary);
}
</style>

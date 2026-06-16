<template>
  <div class="prompt-apps-panel">
    <!-- Header -->
    <div class="panel-header">
      <div class="header-content">
        <h3 class="panel-title">Prompt 配置</h3>
        <p class="panel-desc">管理自定义 Prompt 模板，支持文本、图片、视频等多种类型</p>
      </div>
      <button class="pap-add-btn" @click="openEditModal()">
        <Plus :size="16" />
        <span>新建 Prompt</span>
      </button>
    </div>

    <!-- Content -->
    <div class="panel-content">
      <div v-if="loading" class="loading-state">
        <Loader2 class="spin" />
        <span>加载中...</span>
      </div>

      <div v-else-if="prompts.length === 0" class="empty-state">
        <FileText class="empty-icon" />
        <div class="empty-text">暂无 Prompt 配置</div>
        <div class="empty-subtext">点击上方按钮添加新的 Prompt</div>
      </div>

      <div v-else class="prompt-list">
        <div 
          v-for="prompt in prompts" 
          :key="prompt.id" 
          class="prompt-card"
          @dblclick="openEditModal(prompt)"
        >
          <div class="card-main">
            <div class="type-icon" :class="prompt.type">
              <Type v-if="prompt.type === 'text'" :size="20" />
              <Image v-if="prompt.type === 'image'" :size="20" />
              <Video v-if="prompt.type === 'video'" :size="20" />
            </div>
            <div class="card-info">
              <div class="info-header">
                <span class="prompt-name">{{ prompt.name }}</span>
                <span class="prompt-type">{{ typeLabel(prompt.type) }}</span>
              </div>
              <p class="prompt-desc">{{ prompt.description || '暂无描述' }}</p>
            </div>
          </div>
          <div class="card-actions">
            <!-- Edit Button -->
            <button class="pap-action-btn" @click.stop="openEditModal(prompt)" title="编辑">
              <Edit2 :size="16" />
            </button>
            <!-- Delete Button -->
            <button class="pap-action-btn delete" @click.stop="handleDelete(prompt.id)" title="删除">
              <Trash2 :size="16" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Edit Modal -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal-content">
        <div class="modal-header">
          <h3>{{ editingPrompt?.id ? '编辑 Prompt' : '新建 Prompt' }}</h3>
          <button class="pap-close-btn" @click="showModal = false">
            <X :size="20" />
          </button>
        </div>
        
        <div class="modal-body">
          <div class="modal-layout">
            <div class="modal-left">
              <div class="form-item">
                <label>类型 <span class="required">*</span></label>
                <div class="select-wrapper">
                  <select v-model="formData.type" class="form-select">
                    <option value="text">文本 (Text)</option>
                    <option value="image">图片 (Image)</option>
                    <option value="video">视频 (Video)</option>
                  </select>
                  <ChevronDown :size="16" class="select-arrow" />
                </div>
              </div>

              <div class="form-item">
                <label>名称 <span class="required">*</span></label>
                <input 
                  v-model="formData.name" 
                  type="text" 
                  class="form-input" 
                  placeholder="请输入 Prompt 名称"
                />
              </div>

              <div class="form-item">
                <label>描述</label>
                <textarea 
                  v-model="formData.description" 
                  class="form-textarea description-input" 
                  placeholder="简短的描述信息"
                  rows="4"
                ></textarea>
              </div>
            </div>

            <div class="modal-right">
              <div class="form-item full-height">
                <label>Prompt 内容 <span class="required">*</span></label>
                <textarea 
                  v-model="formData.content" 
                  class="form-textarea content-input" 
                  placeholder="输入具体的 Prompt 结构..."
                ></textarea>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button class="pap-btn secondary" @click="showModal = false">取消</button>
          <button class="pap-btn primary" @click="handleSave" :disabled="saving">
            {{ saving ? '保存中...' : '保存' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue'
import { 
  Plus, 
  FileText, 
  Type, 
  Image, 
  Video, 
  Edit2, 
  Trash2, 
  Loader2,
  X,
  ChevronDown
} from 'lucide-vue-next'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  promptConfigRepo, 
  type PromptConfig, 
  type PromptType 
} from '@/core/data/db/prompt-config-repository'

const loading = ref(false)
const saving = ref(false)
const prompts = ref<PromptConfig[]>([])
const showModal = ref(false)
const editingPrompt = ref<PromptConfig | null>(null)

const formData = reactive({
  type: 'text' as PromptType,
  name: '',
  description: '',
  content: ''
})

onMounted(() => {
  loadPrompts()
})

async function loadPrompts() {
  loading.value = true
  try {
    prompts.value = await promptConfigRepo.getAllPrompts()
  } catch (error) {
    ElMessage.error('加载 Prompt 列表失败')
  } finally {
    loading.value = false
  }
}

function typeLabel(type: PromptType) {
  const map: Record<string, string> = {
    text: '文本',
    image: '图片',
    video: '视频'
  }
  return map[type] || type
}

function openEditModal(prompt?: PromptConfig) {
  editingPrompt.value = prompt || null
  if (prompt) {
    formData.type = prompt.type
    formData.name = prompt.name
    formData.description = prompt.description
    formData.content = prompt.content
  } else {
    // Reset form
    formData.type = 'text'
    formData.name = ''
    formData.description = ''
    formData.content = ''
  }
  showModal.value = true
}

async function handleSave() {
  if (!formData.name.trim()) {
    ElMessage.warning('请输入名称')
    return
  }
  if (!formData.content.trim()) {
    ElMessage.warning('请输入 Prompt 内容')
    return
  }

  saving.value = true
  try {
    const promptId = editingPrompt.value?.id || crypto.randomUUID()
    const prompt: PromptConfig = {
      id: promptId,
      type: formData.type,
      name: formData.name,
      description: formData.description,
      content: formData.content,
      createTime: editingPrompt.value?.createTime || Date.now(),
      updateTime: Date.now()
    }

    await promptConfigRepo.savePrompt(prompt)
    ElMessage.success('保存成功')
    showModal.value = false
    loadPrompts()
  } catch (error) {
    ElMessage.error('保存失败')
  } finally {
    saving.value = false
  }
}

async function handleDelete(id: string) {
  try {
    await ElMessageBox.confirm('确定要删除这个 Prompt 吗？', '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
    
    await promptConfigRepo.deletePrompt(id)
    ElMessage.success('删除成功')
    loadPrompts()
  } catch (e) {
    // Cancelled or error
  }
}
</script>

<style scoped lang="less">
.prompt-apps-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 24px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;

  .panel-title {
    font-size: var(--font-size-xl);
    font-weight: 600;
    color: var(--color-text-primary);
    margin: 0 0 4px 0;
  }

  .panel-desc {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    margin: 0;
  }
}

/* Unique class for Add Button */
.pap-add-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background-color: var(--color-primary, #f08080);
  border: 1px solid var(--color-primary, #f08080);
  color: white;
  border-radius: var(--radius-sm);
  font-size: var(--font-size-sm);
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background-color: var(--color-primary-dark, #e07070);
  }
}

.panel-content {
  flex: 1;
  overflow-y: auto;
  min-height: 300px;
}

.loading-state, .empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px;
  color: var(--color-text-tertiary, #9ca3af);
  gap: 12px;
}

.empty-icon {
  width: 48px;
  height: 48px;
  opacity: 0.5;
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.prompt-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

.prompt-card {
  background-color: var(--color-bg-secondary, #f9fafb);
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 12px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  transition: all 0.2s;
  cursor: pointer; /* Interaction hint */
  
  &:hover {
    border-color: var(--color-primary, #f08080);
    box-shadow: var(--shadow-sm); /* Enhanced hover effect */
  }
}

.card-main {
  display: flex;
  gap: 12px;
  flex: 1;
}

.type-icon {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  
  &.text { background-color: rgba(var(--color-lian-ji-rgb), 0.1); color: var(--color-info); }
  &.image { background-color: rgba(var(--color-lian-ti-rgb), 0.1); color: var(--color-success); }
  &.video { background-color: rgba(249, 115, 22, 0.1); color: var(--color-warning); }
}

.card-info {
  flex: 1;
  min-width: 0;
  
  .info-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 4px;
    
    .prompt-name {
      font-weight: 600;
      color: var(--color-text-primary);
      font-size: var(--font-size-base);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    
    .prompt-type {
      font-size: var(--font-size-xs);
      padding: 2px 6px;
      border-radius: 4px;
      background-color: var(--color-bg-primary, #ffffff);
      color: var(--color-text-secondary, #6b7280);
      border: 1px solid var(--color-border, #e5e7eb);
    }
  }
  
  .prompt-desc {
    font-size: var(--font-size-xs);
    color: var(--color-text-secondary);
    line-height: 1.4;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
}

.card-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 12px;
  border-top: 1px solid var(--color-border, #e5e7eb);
}

/* Unique class for card buttons */
.pap-action-btn {
  padding: 6px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--color-text-secondary, #6b7280);
  cursor: pointer;
  
  &:hover {
    background-color: var(--color-bg-hover, #e5e7eb);
    color: var(--color-text-primary, #1f2937);
  }
  
  &.delete:hover {
    background-color: rgba(255, 68, 87, 0.05);
    color: var(--color-error);
  }
}

/* Modal Styles */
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
  z-index: 100;
  backdrop-filter: blur(2px);
}

.modal-content {
  background-color: var(--color-bg-primary, #ffffff);
  border-radius: 12px;
  width: 900px; /* Increased width */
  max-width: 95%;
  height: 600px; /* Fixed height */
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow-lg);
  border: 1px solid var(--color-border, #e5e7eb);
  
  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 24px;
    border-bottom: 1px solid var(--color-border, #e5e7eb);
    
    h3 {
      font-size: var(--font-size-lg);
      font-weight: 600;
      margin: 0;
      color: var(--color-text-primary, #1f2937);
    }
    
    .pap-close-btn {
      background: none;
      border: none;
      color: var(--color-text-secondary);
      cursor: pointer;
      padding: 4px;
      border-radius: 4px;
      
      &:hover {
        background-color: var(--color-bg-secondary);
      }
    }
  }
  
  .modal-body {
    padding: 24px;
    flex: 1;
    overflow: hidden; /* Prevent body scroll, use inner scroll */
    display: flex;
    flex-direction: column;
  }
  
  .modal-layout {
    display: flex;
    gap: 24px;
    height: 100%;
  }

  .modal-left {
    width: 280px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
    overflow-y: auto;
  }

  .modal-right {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .full-height {
    height: 100%;
    display: flex;
    flex-direction: column;
  }

  .content-input {
    flex: 1;
    resize: none;
    font-family: monospace;
    font-size: var(--font-size-sm);
  }
  
  .modal-footer {
    padding: 16px 24px;
    border-top: 1px solid var(--color-border, #e5e7eb);
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    flex-shrink: 0;
  }
}

.form-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  
  label {
    font-size: var(--font-size-sm);
    font-weight: 500;
    color: var(--color-text-secondary);
    
    .required { color: var(--color-error); }
  }
}

.form-input, .form-textarea, .form-select {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid var(--color-border, #e5e7eb);
  background-color: var(--color-bg-secondary);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  transition: all 0.2s;
  
  &:focus {
    border-color: var(--color-primary, #f08080);
    outline: none;
    box-shadow: 0 0 0 2px rgba(var(--color-primary-rgb), 0.1);
  }
}

.form-textarea {
  resize: vertical;
  font-family: inherit;
}

.select-wrapper {
  position: relative;
  
  .form-select {
    width: 100%;
    appearance: none;
    padding-right: 32px;
    cursor: pointer;
  }
  
  .select-arrow {
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
    pointer-events: none;
    color: var(--color-text-tertiary);
  }
}

/* Unique class for modal buttons */
.pap-btn {
  padding: 8px 16px;
  border-radius: var(--radius-sm);
  font-size: var(--font-size-sm);
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  
  &.primary {
    background-color: var(--color-primary, #f08080);
    color: white;
    border: 1px solid var(--color-primary, #f08080);
    
    &:hover:not(:disabled) {
      background-color: var(--color-primary-dark, #e07070);
    }
    
    &:disabled {
      opacity: 0.7;
      cursor: not-allowed;
    }
  }
  
  &.secondary {
    background-color: transparent;
    border: 1px solid var(--color-border, #d1d5db);
    color: var(--color-text-secondary, #374151);
    
    &:hover {
      background-color: var(--color-bg-secondary, #f3f4f6);
    }
  }
}
</style>

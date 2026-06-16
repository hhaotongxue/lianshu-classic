<template>
  <div class="model-config-form">
    <!-- 启用状态开关 (总开关) -->
    <div class="form-row enable-row">
      <div class="label-col">
        <div class="setting-label">启用厂商</div>
        <div class="setting-desc">开启后可在对话中使用此厂商的模型</div>
      </div>
      <div class="control-col">
        <label class="toggle-switch">
          <input type="checkbox" v-model="localConfig.enabled" @change="emitUpdate" />
          <span class="toggle-slider"></span>
        </label>
      </div>
    </div>

    <div class="form-divider"></div>

    <div class="form-grid">
      <!-- API Key -->
      <div class="form-item full-width">
        <div class="item-label">API Key <span class="required">*</span></div>
        <div class="input-wrapper">
          <Key :size="16" class="input-icon" />
          <input
            type="password"
            v-model="localConfig.apiKey"
            class="setting-input has-icon"
            placeholder="请输入 API Key"
            @input="emitUpdate"
          />
        </div>
      </div>

      <!-- Base URL -->
      <div class="form-item full-width">
        <div class="item-label">Base URL</div>
        <div class="input-wrapper">
          <Link :size="16" class="input-icon" />
          <input
            type="text"
            v-model="localConfig.baseURL"
            class="setting-input has-icon"
            placeholder="默认地址（可选）"
            @input="emitUpdate"
          />
        </div>
      </div>
    </div>

    <div class="form-divider"></div>

    <!-- 能力与模型配置区域 -->
    <div class="capabilities-section">
      <div class="section-title">模型能力配置</div>
      
      <!-- 遍历四种能力：Chat, Vision, Video, Embedding -->
      <div 
        class="capability-group" 
        v-for="capType in capabilityTypes" 
        :key="capType.key"
      >
        <div class="capability-header">
          <div class="cap-info">
            <component :is="capType.icon" :size="18" class="cap-icon" />
            <span class="cap-name">{{ capType.label }}</span>
          </div>
          <div class="cap-control">
            <!-- 能力开关 -->
            <label class="toggle-switch small">
              <input 
                type="checkbox" 
                v-model="localConfig.capabilities[capType.key]" 
                @change="emitUpdate" 
              />
              <span class="toggle-slider"></span>
            </label>
          </div>
        </div>

        <!-- 模型列表（仅当能力开启时显示） -->
        <div class="model-list-container" v-if="localConfig.capabilities[capType.key]">
          <div class="model-list">
            <div 
              v-for="(model, index) in localConfig.models[capType.key]" 
              :key="model.name" 
              class="model-item"
            >
              <div class="checkbox-wrapper">
                <!-- Checkbox Click Area -->
                <label class="checkbox-area">
                  <input 
                    type="checkbox" 
                    v-model="model.enabled" 
                    @change="emitUpdate"
                  />
                  <span class="checkmark"></span>
                </label>
                
                <!-- 编辑模式 -->
                <input 
                  v-if="editingModel?.type === capType.key && editingModel?.index === index"
                  v-model="editingModel.value"
                  class="model-id-input"
                  @blur="finishEdit"
                  @keydown.enter="finishEdit"
                  v-focus
                  @click.stop
                />
                
                <!-- 显示模式 -->
                <span 
                  v-else
                  class="model-label"
                  @dblclick.prevent="startEdit(capType.key, index, model.name)"
                  title="双击修改"
                >
                  {{ model.name }}
                </span>
                
              </div>
              
              <!-- 测试按钮 -->
               <button
                 class="test-btn"
                 :class="{ 'testing': testingModel === model.name, 'verified': model.verified }"
                 @click="$emit('test', model.name)"
                 :disabled="testingModel === model.name"
                 :title="model.verified ? '测试可用' : '测试模型可用性'"
               >
                 <Activity :size="14" :class="{ 'spin': testingModel === model.name }" />
               </button>

              <!-- 删除自定义模型的按钮 -->
              <button 
                v-if="model.isCustom" 
                class="delete-btn" 
                @click="removeModel(capType.key, index)"
                title="删除自定义模型"
              >
                <X :size="14" />
              </button>
            </div>
            <div v-if="localConfig.models[capType.key].length === 0" class="empty-tip">
              暂无模型配置
            </div>
          </div>

          <!-- 添加自定义模型 -->
          <div class="add-model-wrapper">
            <input 
              type="text" 
              v-model="newModels[capType.key]" 
              class="add-input" 
              placeholder="输入模型名称"
            />
            <button class="add-btn" @click="addModel(capType.key)" :disabled="!newModels[capType.key]">
              <Plus :size="14" />
              添加
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 操作按钮 -->
    <div class="form-actions">
      <button class="mcf-btn mcf-btn-primary" @click="$emit('save')">
        <Save :size="14" />
        保存配置
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, reactive, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Key, Link, Activity, Save, Image, Hash, Video, MessageSquare, X, Plus } from 'lucide-vue-next'
import type { AIModelConfig, AIProvider, AIModelLists } from '../config/ai-model-config'

const props = defineProps<{
  config: AIModelConfig
  provider: AIProvider
  testingModel?: string | null
}>()

const emit = defineEmits<{
  update: [config: Partial<AIModelConfig>]
  test: [modelId: string]
  save: []
}>()

// 本地状态副本
const localConfig = ref<AIModelConfig>(JSON.parse(JSON.stringify(props.config)))

// 新增模型输入框状态
const newModels = reactive<Record<keyof AIModelLists, string>>({
  chat: '',
  image: '',
  embedding: '',
  video: ''
})

// 能力类型定义
const capabilityTypes: { key: keyof AIModelLists; label: string; icon: any }[] = [
  { key: 'chat', label: '对话模型', icon: MessageSquare },
  { key: 'image', label: '图片模型', icon: Image },
  { key: 'video', label: '视频模型', icon: Video },
  { key: 'embedding', label: '向量模型', icon: Hash },
]

// 编辑状态
const editingModel = ref<{ type: keyof AIModelLists; index: number; value: string } | null>(null)

// 监听 props 变化
watch(
  () => props.config,
  (newConfig) => {
    // 深度拷贝以断开引用
    localConfig.value = JSON.parse(JSON.stringify(newConfig));
  },
  { deep: true, immediate: true }
)

function emitUpdate() {
  emit('update', localConfig.value)
}

function addModel(type: keyof AIModelLists) {
  const name = newModels[type].trim()
  if (!name) return

  // 检查重复
  const exists = localConfig.value.models[type].some(m => m.name === name)
  if (exists) {
    ElMessage.warning('模型名称已存在')
    return
  }

  // 添加新模型
  localConfig.value.models[type].push({
    name: name,
    enabled: true, // 默认启用
    isCustom: true
  })

  newModels[type] = '' // 清空输入
  emitUpdate()
}

function removeModel(type: keyof AIModelLists, index: number) {
  localConfig.value.models[type].splice(index, 1)
  emitUpdate()
}

function startEdit(type: keyof AIModelLists, index: number, currentId: string) {
  editingModel.value = { type, index, value: currentId }
}

function finishEdit() {
  if (!editingModel.value) return
  
  const { type, index, value } = editingModel.value
  const newValue = value.trim()
  
  if (newValue) {
    // Check for duplicates (excluding self)
    const isDuplicate = localConfig.value.models[type].some((m, i) => i !== index && m.name === newValue)
    
    if (!isDuplicate) {
      localConfig.value.models[type][index].name = newValue
      // 重命名后重置验证状态
      localConfig.value.models[type][index].verified = false
      emitUpdate()
    } else {
      ElMessage.warning('模型名称已存在')
    }
  }
  
  editingModel.value = null
}


const vFocus = {
  mounted: (el: HTMLElement) => el.focus()
}
</script>

<style scoped>
.model-config-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.form-row.enable-row {
  padding-bottom: 4px;
}

.label-col .setting-label {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary, #111827);
  margin-bottom: 2px;
}

.label-col .setting-desc {
  font-size: 13px;
  color: var(--color-text-tertiary, #6b7280);
}

.form-divider {
  height: 1px;
  background-color: var(--color-border, #e5e7eb);
  margin: 0;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

.form-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-item .item-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-secondary, #4b5563);
}

.form-item .item-label .required {
  color: var(--color-error, #ef4444);
  margin-left: 2px;
}

.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.input-wrapper .input-icon {
  position: absolute;
  left: 10px;
  color: var(--color-text-tertiary, #9ca3af);
  pointer-events: none;
  z-index: 10;
}

.setting-input {
  width: 100%;
  padding: 8px 12px;
  background-color: var(--color-bg-secondary, #f9fafb);
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 8px;
  font-size: 14px;
  color: var(--color-text-primary, #111827);
  transition: all 0.2s;
}

.setting-input.has-icon {
  padding-left: 34px;
}

.setting-input:focus {
  border-color: var(--color-primary, #3b82f6);
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.1);
  outline: none;
}

/* -------------------- */
/* Capability Section   */
/* -------------------- */

.capabilities-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: 4px;
}

/* Capability Section */

.capabilities-section {
  display: flex;
  flex-direction: column;
  gap: 0; /* 移除间距，更紧凑 */
}

.section-title {
  /* 隐藏标题，或者改小，因为用户说“最外面框框不要边框”，可能希望更像一组列表 */
  /* 这里保留但调整样式 */
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-secondary);
  margin-bottom: 8px;
  padding-left: 2px;
}

.capability-group {
  border: none;
  border-bottom: 1px solid var(--color-border);
  background-color: transparent;
  margin-bottom: 0;
  padding-bottom: 16px;
  margin-top: 16px;
}

.capability-group:first-child {
  margin-top: 0;
}

.capability-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  background-color: transparent;
  cursor: default;
}

/* 当展开时，稍微给一点区分？或者完全扁平 */
/* 保持完全扁平 */

.cap-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cap-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
}

.cap-icon {
  color: var(--color-text-secondary);
}

/* 模型列表容器 */
.model-list-container {
  padding: 12px 0;
  background-color: transparent;
}

.model-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 12px;
}

.model-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-radius: 8px;
  background-color: var(--color-bg-secondary, #f9fafb); /* 给每个模型项加个淡淡的背景 */
  border: 1px solid var(--color-border); /* 默认显示边框 */
  transition: all 0.2s;
  flex-wrap: nowrap;
}

.model-item:hover {
  background-color: var(--color-bg-hover, #f3f4f6);
  border-color: var(--color-border-hover, #d1d5db); /* hover 时边框加深 */
}

.checkbox-wrapper {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1; /* 占据剩余空间 */
  overflow: hidden;
}

.checkbox-area {
  display: flex;
  align-items: center;
  cursor: pointer;
  padding: 4px; /* 增加一点点击区域 */
  margin: -4px;
}

/* Custom Checkbox */
.checkbox-area input {
  display: none;
}

.checkmark {
  width: 16px;
  height: 16px;
  border: 1px solid var(--color-text-tertiary); /* 稍微深一点的边框 */
  border-radius: 4px;
  background-color: white;
  position: relative;
  transition: all 0.2s;
  flex-shrink: 0;
}

.checkbox-area input:checked + .checkmark {
  background-color: var(--color-primary, #ff6b4a);
  border-color: var(--color-primary, #ff6b4a);
}

.checkmark:after {
  content: "";
  position: absolute;
  display: none;
  left: 50%;
  top: 50%;
  width: 4px;
  height: 8px;
  border: solid white;
  border-width: 0 2px 2px 0;
  transform: translate(-50%, -60%) rotate(45deg);
}

.checkbox-area input:checked + .checkmark:after {
  display: block;
}

.model-label {
  font-size: 14px; /* 字体稍微加大 */
  color: var(--color-text-primary);
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  user-select: none; /* 防止双击选中文字影响编辑体验 */
}

.model-id-input {
  font-size: 14px;
  color: var(--color-text-primary);
  font-weight: 500;
  border: none;
  border-radius: 0;
  padding: 0;
  margin: 0;
  outline: none;
  background: transparent;
  width: 100%;
}

.model-level-selector {
  margin-left: 12px;
  margin-right: 4px;
}

.level-select {
  padding: 2px 6px;
  border-radius: 4px;
  border: 1px solid var(--color-border);
  font-size: 12px;
  color: var(--color-text-secondary);
  background-color: var(--color-bg-primary);
  cursor: pointer;
}

.delete-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: none;
  background: none;
  border-radius: 4px;
  color: var(--color-text-tertiary);
  cursor: pointer;
  transition: all 0.2s;
  opacity: 0; /* 默认隐藏 */
  margin-left: 4px; /* 增加一点间距 */
}

.model-item:hover .delete-btn {
  opacity: 1; /* hover时显示 */
}

.delete-btn:hover {
  background-color: #fee2e2;
  color: #ef4444;
}

.test-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: none;
  background: none;
  border-radius: 4px;
  color: var(--color-text-tertiary);
  cursor: pointer;
  transition: all 0.2s;
  margin-left: 8px; /* 增加间距 */
}

/* 验证通过状态：绿色 */
.test-btn.verified {
  color: #10b981; /* green-500 */
}

.test-btn:hover:not(:disabled) {
  background-color: var(--color-bg-hover);
  color: var(--color-primary);
}

.test-btn.verified:hover:not(:disabled) {
  color: #059669; /* green-600 */
}

.test-btn:disabled {
  opacity: 0.5;
  cursor: wait;
}

.empty-tip {
  font-size: 13px;
  color: var(--color-text-tertiary);
  text-align: center;
  padding: 8px 0;
}

.add-model-wrapper {
  display: flex;
  gap: 8px;
}

.add-input {
  flex: 1;
  padding: 6px 10px;
  font-size: 13px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background-color: var(--color-bg-primary);
  color: var(--color-text-primary);
}

.add-input:focus {
  outline: none;
  border-color: var(--color-primary);
}

.add-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  background-color: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  font-size: 13px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.add-btn:hover:not(:disabled) {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
  border-color: var(--color-border-hover);
}

.add-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* -------------------- */
/* Action Buttons       */
/* -------------------- */

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 8px;
}

.mcf-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid transparent;
}

.mcf-btn-secondary {
  background-color: white;
  border-color: var(--color-border);
  color: var(--color-text-secondary);
}

.mcf-btn-secondary:hover:not(:disabled) {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
  border-color: var(--color-border-hover);
}

.mcf-btn-secondary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.mcf-btn-primary {
  background-color: var(--color-primary, #ff6b4a);
  color: white;
}

.mcf-btn-primary:hover {
  opacity: 0.9;
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* Toggle Switch Styling */
.toggle-switch {
  position: relative;
  display: inline-block;
  width: 44px;
  height: 24px;
}

.toggle-switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.toggle-slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: var(--color-border);
  transition: .3s;
  border-radius: 24px;
}

.toggle-slider:before {
  position: absolute;
  content: "";
  height: 18px;
  width: 18px;
  left: 3px;
  bottom: 3px;
  background-color: white;
  transition: .3s;
  border-radius: 50%;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.toggle-switch input:checked + .toggle-slider {
  background-color: var(--color-primary);
}

.toggle-switch input:checked + .toggle-slider:before {
  transform: translateX(20px);
}

/* Small Toggle Switch */
.toggle-switch.small {
  width: 36px;
  height: 20px;
}

.toggle-switch.small .toggle-slider:before {
  height: 14px;
  width: 14px;
  left: 3px;
  bottom: 3px;
}

.toggle-switch.small input:checked + .toggle-slider:before {
  transform: translateX(16px);
}

</style>

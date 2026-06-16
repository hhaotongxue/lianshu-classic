<template>
  <div class="ai-model-config-panel">
    <div class="panel-header">
      <h3 class="content-title">模型配置</h3>
      <div class="content-description">配置 AI 模型参数和 API Key</div>
    </div>

    <!-- 顶级标签页 -->
    <div class="top-level-tabs">
      <button 
        class="top-tab-item" 
        :class="{ active: mainTab === 'default' }"
        @click="mainTab = 'default'"
      >
        默认模型
      </button>
      <button 
        class="top-tab-item" 
        :class="{ active: mainTab === 'settings' }"
        @click="mainTab = 'settings'"
      >
        模型设置
      </button>
    </div>

    <div class="panel-content">
      <!-- 标签页 1: 默认模型设置 -->
      <div v-show="mainTab === 'default'" class="tab-pane fade-in">
        
        <!-- 全局默认模型列表 -->
        <div class="group-container">
          <div class="group-header">
            <div class="group-title">全局模型设置</div>
            <div class="group-desc">为每种能力选择默认使用的模型</div>
          </div>

          <div class="model-preference-list">
            <div
              v-for="cap in capabilities"
              :key="cap.key"
              class="preference-row"
            >
              <div class="row-info">
                <component :is="cap.icon" class="row-icon" :size="20" />
                <div class="row-text">
                  <div class="row-label">{{ cap.label }}</div>
                </div>
              </div>

              <div class="row-control">
                <CustomSelect
                  :model-value="getGlobalModel(cap.key)"
                  @update:model-value="(val: string) => setGlobalModel(cap.key, val)"
                  :options="[
                    { label: '未设置', value: '' },
                    ...getAvailableModels(cap.key).map(m => ({
                      label: `${m.label} (${m.providerName})`,
                      value: m.uniqueValue
                    }))
                  ]"
                  placeholder="未设置"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- 全局路由模型 -->
        <div class="group-container router-section">
          <div class="group-header">
            <div class="group-title">全局路由模型</div>
            <div class="group-desc">选择一个快速的文本模型用于路由决策</div>
          </div>

          <div class="model-preference-list">
            <div class="preference-row">
              <div class="row-info">
                <component :is="routerIcon" class="row-icon" :size="20" />
                <div class="row-text">
                  <div class="row-label">路由模型</div>
                </div>
              </div>

              <div class="row-control">
                <CustomSelect
                  :model-value="getGlobalModel('router')"
                  @update:model-value="(val: string) => setGlobalModel('router', val)"
                  :options="[
                    { label: '未设置', value: '' },
                    ...getAvailableModels('chat').map(m => ({
                      label: `${m.label} (${m.providerName})`,
                      value: m.uniqueValue
                    }))
                  ]"
                  placeholder="未设置"
                />
              </div>
            </div>
          </div>
        </div>

      </div>

      <!-- 标签页 2: 模型参数设置 -->
      <div v-show="mainTab === 'settings'" class="tab-pane fade-in">
        <div class="config-section">
          <!-- 模型选择标签页 (二级) -->
          <div class="model-tabs-container">
            <div class="model-tabs">
              <button
                v-for="model in modelList"
                :key="model.value"
                class="model-tab"
                :class="{ active: activeTab === model.value }"
                @click="activeTab = model.value"
              >
                <component :is="model.icon" :size="16" class="tab-icon" />
                {{ model.label }}
              </button>
            </div>
          </div>

          <!-- 配置表单区域 -->
          <div class="config-form-container">
            <!-- DeepSeek 配置 -->
            <div v-show="activeTab === 'deepseek'" class="tab-content">
              <ModelConfigForm
                :config="config.configs.deepseek"
                provider="deepseek"
                :testing-model="testingModel"
                @update="updateModel('deepseek', $event)"
                @test="testConnection('deepseek', $event)"
                @save="saveConfig"
              />
            </div>

            <!-- Qwen 配置 -->
            <div v-show="activeTab === 'qwen'" class="tab-content">
              <ModelConfigForm
                :config="config.configs.qwen"
                provider="qwen"
                :testing-model="testingModel"
                @update="updateModel('qwen', $event)"
                @test="testConnection('qwen', $event)"
                @save="saveConfig"
              />
            </div>

            <!-- GLM 配置 -->
            <div v-show="activeTab === 'glm'" class="tab-content">
              <ModelConfigForm
                :config="config.configs.glm"
                provider="glm"
                :testing-model="testingModel"
                @update="updateModel('glm', $event)"
                @test="testConnection('glm', $event)"
                @save="saveConfig"
              />
            </div>

            <!-- OpenAI 配置 -->
            <div v-show="activeTab === 'openai'" class="tab-content">
              <ModelConfigForm
                :config="config.configs.openai"
                provider="openai"
                :testing-model="testingModel"
                @update="updateModel('openai', $event)"
                @test="testConnection('openai', $event)"
                @save="saveConfig"
              />
            </div>

            <!-- Gemini 配置 -->
            <div v-show="activeTab === 'gemini'" class="tab-content">
              <ModelConfigForm
                :config="config.configs.gemini"
                provider="gemini"
                :testing-model="testingModel"
                @update="updateModel('gemini', $event)"
                @test="testConnection('gemini', $event)"
                @save="saveConfig"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import {
  Brain,
  Zap,
  MessageSquare,
  Cpu,
  Sparkles,
  Image,
  Video,
  Hash,
  Route
} from 'lucide-vue-next'
import {
  loadAIConfigAsync,
  saveAIConfigAsync,
  DEFAULT_CONFIG,
  type AIConfigStore,
  type AIProvider,
  type AIModelConfig,
  type AIModelLists
} from '../config/ai-model-config'
import { testAIConnection } from '../services/ai-service'
import ModelConfigForm from './ModelConfigForm.vue'
import CustomSelect from './CustomSelect.vue'

const config = ref<AIConfigStore>(DEFAULT_CONFIG)
const activeTab = ref<AIProvider>('deepseek')
const testingModel = ref<string | null>(null) // 改为记录正在测试的模型ID
const mainTab = ref<'default' | 'settings'>('default') // 顶级标签页状态

const modelList = [
  { value: 'deepseek', label: 'DeepSeek', icon: Brain },
  { value: 'qwen', label: '通义千问', icon: Zap },
  { value: 'glm', label: '智谱 GLM', icon: MessageSquare },
  { value: 'openai', label: 'OpenAI', icon: Cpu },
  { value: 'gemini', label: 'Gemini', icon: Sparkles }
]

const capabilities: { key: keyof AIModelLists; label: string; icon: any }[] = [
  { key: 'chat', label: '对话模型', icon: MessageSquare },
  { key: 'image', label: '图片模型', icon: Image },
  { key: 'video', label: '视频模型', icon: Video },
  { key: 'embedding', label: '向量模型', icon: Hash },
]

// 路由模型图标
const routerIcon = Route

onMounted(async () => {
  config.value = await loadAIConfigAsync()
  activeTab.value = config.value.defaultProvider
  
  // 确保 globalConfig 初始化
  if (!config.value.globalConfig) {
    config.value.globalConfig = {
      chat: '',
      image: '',
      video: '',
      embedding: '',
      router: ''
    }
  }
})

function updateModel(provider: AIProvider, updates: Partial<AIModelConfig>) {
  config.value.configs[provider] = {
    ...config.value.configs[provider],
    ...updates
  }
}

async function saveConfig() {
  await saveAIConfigAsync(config.value)
  ElMessage.success('配置已保存')
}

// 获取全局模型配置值
function getGlobalModel(cap: keyof AIModelLists): string {
  // globalConfig[cap] 现在是 string
  return (config.value.globalConfig as any)?.[cap] || ''
}

// 设置全局模型配置值
function setGlobalModel(cap: keyof AIModelLists, value: string) {
  if (!config.value.globalConfig) return
  
  // 直接赋值字符串
  (config.value.globalConfig as any)[cap] = value
  saveConfig() // 自动保存
}

// 获取可用的模型列表（根据能力过滤）
// 返回格式: { uniqueValue: 'provider:modelValue', label: 'Model Label', providerName: 'Provider Name' }
function getAvailableModels(cap: keyof AIModelLists) {
  const result: { uniqueValue: string; label: string; providerName: string }[] = []
  
  // 遍历所有提供商
  for (const providerKey in config.value.configs) {
    const provider = providerKey as AIProvider
    const providerConfig = config.value.configs[provider]
    
    // 检查提供商是否启用，且该能力是否开启
    if (providerConfig.enabled && providerConfig.capabilities[cap]) {
      // 遍历该能力下的所有模型
      const models = providerConfig.models[cap] || []
      models.forEach(model => {
        // 检查模型是否启用
        if (model.enabled) {
          // 获取提供商显示名称
          const providerLabel = modelList.find(p => p.value === provider)?.label || provider
          
          result.push({
            uniqueValue: model.name,
            label: model.name, // 直接使用 Name 作为标签
            providerName: providerLabel
          })
        }
      })
    }
  }
  return result
}

async function testConnection(provider: AIProvider, modelId?: string) {
  const modelConfig = config.value.configs[provider]

  if (!modelConfig.apiKey) {
    ElMessage.warning('请先填写 API Key')
    return
  }

  testingModel.value = modelId || null

  try {
    const result = await testAIConnection(modelConfig, modelId)

    if (result.success) {
      ElMessage.success(result.message)

      // 测试成功，更新对应模型的 verified 状态
      if (modelId) {
        // 遍历所有能力，找到该模型并标记
        const capabilities: (keyof AIModelLists)[] = ['chat', 'image', 'video', 'embedding']

        for (const cap of capabilities) {
          const models = config.value.configs[provider].models[cap] || []
          const model = models.find(m => m.name === modelId)
          if (model) {
            model.verified = true
            // break // 不 break，因为同一个模型可能用于多种能力?
          }
        }
      }

    } else {
      let errorMsg = result.message
      if (result.suggestion) {
        errorMsg += `\n建议: ${result.suggestion}`
      }
      ElMessage({
        message: errorMsg,
        type: 'error',
        duration: 8000,
        showClose: true,
      })
      if (result.details) {
        console.error('API 测试失败详情:', result.details)
      }
    }
  } catch (error: any) {
    ElMessage.error(`测试失败：${error.message}`)
  } finally {
    testingModel.value = null
  }
}
</script>

<style scoped lang="less">

.ai-model-config-panel {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding-bottom: 40px;
}

.panel-header {
  margin-bottom: 0px;
  
  .content-title {
    font-size: var(--font-size-xl);
    font-weight: 600;
    color: var(--color-text-primary);
    margin-bottom: 8px;
  }

  .content-description {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }
}

/* 顶级标签页样式 */
.top-level-tabs {
  display: flex;
  gap: 24px;
  border-bottom: 1px solid var(--color-border);
  margin-bottom: 16px;
}

.top-tab-item {
  position: relative;
  padding: 12px 4px;
  font-size: var(--font-size-base);
  font-weight: 500;
  color: var(--color-text-secondary);
  background: none;
  border: none;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    color: var(--color-text-primary);
  }

  &.active {
    color: var(--color-primary);
    font-weight: 600;
    
    &::after {
      content: '';
      position: absolute;
      bottom: -1px; /* 放在边框上 */
      left: 0;
      width: 100%;
      height: 2px;
      background-color: var(--color-primary);
      border-radius: 2px 2px 0 0;
    }
  }
}

.panel-content {
  /* 移除独立滚动，让整个页面一起滚动 */
}

.fade-in {
  animation: fadeIn 0.3s ease-in-out;
}

/* Group Container (Replacing Matrix) */
.group-container {
  background: transparent;
  border: none;
  border-radius: 0;
  padding: 0;

  &.router-section {
    margin-top: 40px;
  }
}

.group-header {
  margin-bottom: 20px;
  .group-title {
    font-size: var(--font-size-md);
    font-weight: 600;
    color: var(--color-text-primary);
    margin-bottom: 6px;
  }
  .group-desc {
    font-size: var(--font-size-sm);
    color: var(--color-text-tertiary);
  }
}

.model-preference-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.preference-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background-color: var(--color-bg-primary);
  transition: all 0.2s;

  &:hover {
    border-color: var(--color-border-hover);
    box-shadow: var(--shadow-xs);
  }
}

.row-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.row-icon {
  color: var(--color-text-secondary);
}

.row-text {
  display: flex;
  flex-direction: column;
}

.row-label {
  font-size: var(--font-size-base);
  font-weight: 500;
  color: var(--color-text-primary);
}

.row-control {
  width: 280px; /* 固定宽度，确保对齐 */
}


/* Existing Styles */
.config-section {
  /* ... */
}

.model-tabs-container {
  margin-bottom: 20px;
  border-bottom: 1px solid var(--color-border);
}

.model-tabs {
  display: flex;
  gap: 2px;
}

.model-tab {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  cursor: pointer;
  font-size: var(--font-size-sm);
  font-weight: 500;
  color: var(--color-text-secondary);
  transition: all 0.2s;

  .tab-icon {
    opacity: 0.7;
  }
  
  &:hover {
    color: var(--color-text-primary);
    background-color: var(--color-bg-hover);
    border-radius: 6px 6px 0 0;
  }
  
  &.active {
    color: var(--color-primary);
    border-bottom-color: var(--color-primary);
    
    .tab-icon {
      opacity: 1;
    }
  }
}

.config-form-container {
  background: transparent;
  border: none;
  border-radius: 0;
  padding: 24px 0 0 0; /* Keep top padding for spacing from tabs, remove others */
  box-shadow: none;
}

.tab-content {
  /* animation handled by parent mostly, but can keep specialized internal anims if needed */
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>

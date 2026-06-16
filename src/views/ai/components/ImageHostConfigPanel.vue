<template>
  <div class="image-host-config-panel">
    <div class="panel-header">
      <h3 class="content-title">图床配置</h3>
      <div class="content-description">配置图片上传和存储服务</div>
    </div>

    <!-- 默认图床设置卡片 -->
    <div class="config-card default-host-card">
      <div class="card-header">
        <div class="setting-info">
          <div class="setting-label">默认图床</div>
          <div class="setting-desc">选择默认使用的图床服务</div>
        </div>
        <div class="setting-control">
          <div class="select-wrapper">
            <select class="setting-select" v-model="config.defaultProvider" @change="saveConfig">
              <option value="aliyun-oss">阿里云 OSS</option>
              <option value="qiniu">七牛云</option>
              <option value="tencent-cos">腾讯云 COS</option>
              <option value="custom">自定义图床</option>
            </select>
            <ChevronDown class="select-arrow" :size="16" />
          </div>
        </div>
      </div>
    </div>

    <!-- 素材存储路径设置 -->
    <div class="config-card default-host-card">
      <div class="card-header">
        <div class="setting-info">
          <div class="setting-label">素材存储路径</div>
          <div class="setting-desc">设置知识库素材的本地存储根目录，不设置则使用默认路径</div>
        </div>
      </div>
      <div class="materials-path-row">
        <div class="path-display">
          <FolderOpen :size="14" class="path-icon" />
          <span class="path-text">{{ materialsPath || defaultMaterialsPath }}</span>
          <span v-if="!materialsPath" class="path-default-tag">默认</span>
        </div>
        <div class="path-actions">
          <button class="path-btn" @click="chooseMaterialsPath">选择目录</button>
          <button v-if="materialsPath" class="path-btn path-btn-reset" @click="resetMaterialsPath">恢复默认</button>
        </div>
      </div>
    </div>

    <div class="config-section">
      <h4 class="section-title">图床参数设置</h4>

      <!-- 图床选择标签页 -->
      <div class="model-tabs-container">
        <div class="model-tabs">
          <button
            v-for="host in hostList"
            :key="host.value"
            class="model-tab"
            :class="{ active: activeTab === host.value }"
            @click="activeTab = host.value"
          >
            <component :is="host.icon" :size="16" class="tab-icon" />
            {{ host.label }}
          </button>
        </div>
      </div>

      <!-- 配置表单区域 -->
      <div class="config-form-container">
        <!-- 阿里云 OSS 配置 -->
        <div v-show="activeTab === 'aliyun-oss'" class="tab-content">
          <OSSConfigForm
            :config="config.configs['aliyun-oss']"
            @update="updateConfig('aliyun-oss', $event)"
            @save="saveConfig"
          />
        </div>

        <!-- 七牛云配置 -->
        <div v-show="activeTab === 'qiniu'" class="tab-content">
          <QiniuConfigForm
            :config="config.configs.qiniu"
            @update="updateConfig('qiniu', $event)"
            @save="saveConfig"
          />
        </div>

        <!-- 腾讯云 COS 配置 -->
        <div v-show="activeTab === 'tencent-cos'" class="tab-content">
          <COSConfigForm
            :config="config.configs['tencent-cos']"
            @update="updateConfig('tencent-cos', $event)"
            @save="saveConfig"
          />
        </div>

        <!-- 自定义图床配置 -->
        <div v-show="activeTab === 'custom'" class="tab-content">
          <CustomConfigForm
            :config="config.configs.custom"
            @update="updateConfig('custom', $event)"
            @save="saveConfig"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  ChevronDown,
  Cloud,
  Server,
  Database,
  Settings,
  FolderOpen
} from 'lucide-vue-next'
import Message from '@/core/utils/messageUtils.ts'
import {
  getUserImageHostConfig,
  saveImageHostConfig,
  initImageHostConfig,
  type ImageHostConfigStore,
  type ImageHostProvider,
  type ImageHostConfig
} from '../config/image-host-config'
import { notifyConfigChanged } from '@/core/services/image-sign-service'
import OSSConfigForm from './OSSConfigForm.vue'
import QiniuConfigForm from './QiniuConfigForm.vue'
import COSConfigForm from './COSConfigForm.vue'
import CustomConfigForm from './CustomConfigForm.vue'
import { open } from '@tauri-apps/plugin-dialog'
import { getMaterialsRootPath, setMaterialsRootPath } from '@/core/workspace/materials-storage'

// Avoid undefined config initially
const config = ref<ImageHostConfigStore>({
  configs: {} as Record<ImageHostProvider, ImageHostConfig>,
  defaultProvider: 'aliyun-oss'
})
const activeTab = ref<ImageHostProvider>('aliyun-oss')

const hostList = [
  { value: 'aliyun-oss', label: '阿里云 OSS', icon: Cloud },
  { value: 'qiniu', label: '七牛云', icon: Server },
  { value: 'tencent-cos', label: '腾讯云 COS', icon: Database },
  { value: 'custom', label: '自定义图床', icon: Settings }
]

// 素材路径设置
const materialsPath = ref(getMaterialsRootPath())
const isDev = import.meta.env.DEV
const defaultMaterialsPath = ref(isDev ? '~/.lianshu/dev-materials/' : '~/.lianshu/materials/')

async function chooseMaterialsPath() {
  try {
    const selected = await open({ directory: true, title: '选择素材存储目录' })
    if (!selected) return
    const path = typeof selected === 'string' ? selected : selected[0]
    if (path) {
      await setMaterialsRootPath(path)
      materialsPath.value = path
      Message.success('素材路径已更新')
    }
  } catch (e) {
    console.error('选择目录失败:', e)
  }
}

function resetMaterialsPath() {
  setMaterialsRootPath('')
  materialsPath.value = ''
  Message.success('已恢复默认路径')
}

onMounted(async () => {
  await initImageHostConfig()
  config.value = await getUserImageHostConfig()
  // Ensure defaultProvider is valid
  if (config.value.defaultProvider) {
    activeTab.value = config.value.defaultProvider
  }
})

function updateConfig(provider: ImageHostProvider, updates: Partial<ImageHostConfig>) {
  if (config.value && config.value.configs) {
    config.value.configs[provider] = {
      ...config.value.configs[provider],
      ...updates
    }
  }
}

async function saveConfig() {
  await saveImageHostConfig(config.value)
  // 同步配置到 Service Worker，使签名服务生效
  await notifyConfigChanged()
  Message.success('配置已保存')
}
</script>

<style scoped lang="less">

.image-host-config-panel {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding-bottom: 40px;
}

.panel-header {
  margin-bottom: 8px;
  
  .content-title {
    font-size: 20px;
    font-weight: 600;
    color: var(--color-text-primary);
    margin-bottom: 8px;
  }
  
  .content-description {
    font-size: 14px;
    color: var(--color-text-secondary);
  }
}

.config-card {
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 20px;
  transition: all 0.2s;
  
  &:hover {
    border-color: var(--color-border-hover);
  }
}

.default-host-card {
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .setting-info {
    .setting-label {
      font-weight: 500;
      color: var(--color-text-primary);
      margin-bottom: 4px;
    }

    .setting-desc {
      font-size: 13px;
      color: var(--color-text-tertiary);
    }
  }
}

.materials-path-row {
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.path-display {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;

  .path-icon {
    color: var(--color-text-tertiary);
    flex-shrink: 0;
  }

  .path-text {
    font-size: 13px;
    color: var(--color-text-secondary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 1;
  }

  .path-default-tag {
    font-size: 11px;
    color: var(--color-text-tertiary);
    background: var(--color-bg-secondary);
    padding: 2px 6px;
    border-radius: 4px;
    flex-shrink: 0;
  }
}

.path-actions {
  display: flex;
  gap: 8px;
}

.path-btn {
  padding: 6px 14px;
  font-size: 13px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    border-color: var(--color-primary);
    color: var(--color-primary);
  }
}

.path-btn-reset {
  color: var(--color-text-tertiary);

  &:hover {
    border-color: var(--color-text-tertiary);
    color: var(--color-text-secondary);
  }
}

.select-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  
  .setting-select {
    appearance: none;
    background-color: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: 8px;
    padding: 8px 36px 8px 12px;
    font-size: 14px;
    color: var(--color-text-primary);
    min-width: 180px;
    cursor: pointer;
    transition: all 0.2s;
    outline: none;
    
    &:hover {
      border-color: var(--color-primary);
    }
    
    &:focus {
      border-color: var(--color-primary);
      box-shadow: 0 0 0 2px rgba(var(--color-primary-rgb), 0.1);
    }
  }
  
  .select-arrow {
    position: absolute;
    right: 10px;
    color: var(--color-text-tertiary);
    pointer-events: none;
  }
}

.config-section {
  .section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--color-text-primary);
    margin-bottom: 16px;
  }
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
  font-size: 14px;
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
  background: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.tab-content {
  animation: fadeIn 0.3s ease-in-out;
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

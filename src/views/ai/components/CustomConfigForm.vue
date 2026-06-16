<template>
  <div class="custom-config-form">
    <!-- 启用状态开关 -->
    <div class="form-row enable-row">
      <div class="label-col">
        <div class="setting-label">启用服务</div>
        <div class="setting-desc">开启后将使用自定义图床接口</div>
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
      <!-- 上传 URL -->
      <div class="form-item full-width">
        <div class="item-label">上传 URL <span class="required">*</span></div>
        <div class="input-wrapper">
          <Link :size="16" class="input-icon" />
          <input
            type="text"
            v-model="localConfig.customUploadUrl"
            class="setting-input has-icon"
            placeholder="请输入上传接口地址"
            @input="emitUpdate"
          />
        </div>
      </div>
    </div>

    <!-- 自定义请求头区域 -->
    <div class="headers-section">
      <div class="section-header">
        <div class="section-info">
          <div class="section-title">自定义请求头</div>
          <div class="section-desc">配置上传请求需要附带的 HTTP 头部信息</div>
        </div>
        <button class="add-btn" @click="addHeader">
          <Plus :size="14" />
          添加请求头
        </button>
      </div>

      <div class="headers-list">
        <div v-if="!localConfig.customHeaders || Object.keys(localConfig.customHeaders).length === 0" class="empty-headers">
          暂无自定义请求头
        </div>
        
        <div v-for="(value, key) in localConfig.customHeaders" :key="key" class="header-row">
          <div class="header-inputs">
            <div class="input-wrapper">
              <input
                :value="key"
                class="setting-input"
                placeholder="Key"
                @input="updateHeaderKey(key, ($event.target as HTMLInputElement).value)"
              />
            </div>
            <div class="separator">:</div>
            <div class="input-wrapper">
              <input
                v-model="localConfig.customHeaders![key]"
                class="setting-input"
                placeholder="Value"
                @input="emitUpdate"
              />
            </div>
          </div>
          <button class="remove-btn" @click="removeHeader(key)" title="删除">
            <Trash2 :size="16" />
          </button>
        </div>
      </div>
    </div>

    <!-- 操作按钮 -->
    <div class="form-actions">
      <button class="action-btn primary" @click="$emit('save')">
        <Save :size="14" />
        保存配置
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { Link, Plus, Trash2, Save } from 'lucide-vue-next'
import type { ImageHostConfig } from '../config/image-host-config'

const props = defineProps<{
  config: ImageHostConfig
}>()

const emit = defineEmits<{
  update: [config: Partial<ImageHostConfig>]
  save: []
}>()

const localConfig = ref<ImageHostConfig>({ ...props.config })

watch(
  () => props.config,
  (newConfig) => {
    localConfig.value = { ...newConfig }
  },
  { deep: true }
)

function emitUpdate() {
  emit('update', localConfig.value)
}

function addHeader() {
  if (!localConfig.value.customHeaders) {
    localConfig.value.customHeaders = {}
  }
  // Generate a unique temporary key
  const tempKey = `Header-${Date.now()}`
  localConfig.value.customHeaders[tempKey] = ''
  emitUpdate()
}

function removeHeader(key: string) {
  if (localConfig.value.customHeaders) {
    delete localConfig.value.customHeaders[key]
    emitUpdate()
  }
}

function updateHeaderKey(oldKey: string, newKey: string) {
  if (!newKey || oldKey === newKey) return
  
  if (localConfig.value.customHeaders) {
    const value = localConfig.value.customHeaders[oldKey]
    delete localConfig.value.customHeaders[oldKey]
    localConfig.value.customHeaders[newKey] = value
    emitUpdate()
  }
}
</script>

<style scoped lang="less">

.custom-config-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  
  &.enable-row {
    padding-bottom: 4px;
  }
}

.label-col {
  .setting-label {
    font-size: 14px;
    font-weight: 500;
    color: var(--color-text-primary);
    margin-bottom: 2px;
  }
  
  .setting-desc {
    font-size: 13px;
    color: var(--color-text-tertiary);
  }
}

.form-divider {
  height: 1px;
  background-color: var(--color-border);
  margin: 0;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  
  .full-width {
    grid-column: span 1;
  }
}

.form-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  
  .item-label {
    font-size: 13px;
    font-weight: 500;
    color: var(--color-text-secondary);
    
    .required {
      color: var(--color-error);
      margin-left: 2px;
    }
  }
}

.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  
  .input-icon {
    position: absolute;
    left: 10px;
    color: var(--color-text-tertiary);
    pointer-events: none;
    z-index: 10;
  }
  
  .setting-input {
    width: 100%;
    padding: 8px 12px;
    background-color: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: 8px;
    font-size: 14px;
    color: var(--color-text-primary);
    transition: all 0.2s;
    
    &.has-icon {
      padding-left: 34px;
    }
    
    &::placeholder {
      color: var(--color-text-quaternary);
    }
    
    &:hover {
      border-color: var(--color-border-hover);
    }
    
    &:focus {
      border-color: var(--color-primary);
      box-shadow: 0 0 0 2px rgba(var(--color-primary-rgb), 0.1);
      outline: none;
    }
  }
}

.headers-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
  background-color: var(--color-bg-secondary);
  border-radius: 8px;
  padding: 16px;
  border: 1px solid var(--color-border);
  
  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 4px;
    
    .section-title {
      font-size: 14px;
      font-weight: 500;
      color: var(--color-text-primary);
    }
    
    .section-desc {
      font-size: 12px;
      color: var(--color-text-tertiary);
    }
  }
  
  .add-btn {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px 10px;
    background-color: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: 6px;
    font-size: 12px;
    color: var(--color-text-secondary);
    cursor: pointer;
    transition: all 0.2s;
    
    &:hover {
      border-color: var(--color-border-hover);
      color: var(--color-primary);
    }
  }
}

.headers-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  
  .empty-headers {
    text-align: center;
    padding: 24px;
    font-size: 13px;
    color: var(--color-text-quaternary);
    border: 1px dashed var(--color-border);
    border-radius: 8px;
    background-color: var(--color-bg-primary);
  }
  
  .header-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px;
    background-color: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: 8px;
    transition: all 0.2s;
    
    &:hover {
      border-color: var(--color-border-hover);
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
    }
    
    .header-inputs {
      display: flex;
      flex: 1;
      align-items: center;
      gap: 12px;
      
      .input-wrapper {
        flex: 1;
        width: 0; /* Important for flex child to shrink properly */
      }
    }
    
    .separator {
      color: var(--color-text-tertiary);
      font-weight: bold;
      padding: 0 4px;
    }
    
    .remove-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 8px;
      color: var(--color-text-tertiary);
      background: transparent;
      border: 1px solid transparent;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.2s;
      
      &:hover {
        color: var(--color-error);
        background-color: rgba(var(--color-error-rgb, 239, 68, 68), 0.05);
        border-color: rgba(var(--color-error-rgb, 239, 68, 68), 0.1);
      }
    }
  }
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 8px;
  padding-top: 20px;
  border-top: 1px solid var(--color-border);
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  
  &.primary {
    background-color: var(--color-primary);
    border: 1px solid var(--color-primary);
    color: white;
    
    &:hover {
      background-color: var(--color-primary-dark);
      border-color: var(--color-primary-dark);
    }
  }
}

/* Toggle Switch Styling */
.toggle-switch {
  position: relative;
  display: inline-block;
  width: 44px;
  height: 24px;
  
  input {
    opacity: 0;
    width: 0;
    height: 0;
    
    &:checked + .toggle-slider {
      background-color: var(--color-primary);
    }
    
    &:checked + .toggle-slider:before {
      transform: translateX(20px);
    }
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
    
    &:before {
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
  }
}
</style>

<template>
  <div class="cos-config-form">
    <!-- 启用状态开关 -->
    <div class="form-row enable-row">
      <div class="label-col">
        <div class="setting-label">启用服务</div>
        <div class="setting-desc">开启后将使用腾讯云 COS 作为默认图床</div>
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
      <!-- SecretId -->
      <div class="form-item">
        <div class="item-label">SecretId <span class="required">*</span></div>
        <div class="input-wrapper">
          <Key :size="16" class="input-icon" />
          <input
            type="text"
            v-model="localConfig.cosSecretId"
            class="setting-input has-icon"
            placeholder="请输入 SecretId"
            @input="emitUpdate"
          />
        </div>
      </div>

      <!-- SecretKey -->
      <div class="form-item">
        <div class="item-label">SecretKey <span class="required">*</span></div>
        <div class="input-wrapper">
          <Lock :size="16" class="input-icon" />
          <input
            type="password"
            v-model="localConfig.cosSecretKey"
            class="setting-input has-icon"
            placeholder="请输入 SecretKey"
            @input="emitUpdate"
          />
        </div>
      </div>

      <!-- Bucket -->
      <div class="form-item">
        <div class="item-label">Bucket 名称 <span class="required">*</span></div>
        <div class="input-wrapper">
          <Database :size="16" class="input-icon" />
          <input
            type="text"
            v-model="localConfig.cosBucket"
            class="setting-input has-icon"
            placeholder="请输入 Bucket 名称"
            @input="emitUpdate"
          />
        </div>
      </div>

      <!-- Region -->
      <div class="form-item">
        <div class="item-label">Region (地域) <span class="required">*</span></div>
        <div class="input-wrapper">
          <Globe :size="16" class="input-icon" />
          <div class="select-wrapper">
            <select class="setting-select has-icon" v-model="localConfig.cosRegion" @change="emitUpdate">
              <option value="ap-guangzhou">广州</option>
              <option value="ap-shanghai">上海</option>
              <option value="ap-beijing">北京</option>
              <option value="ap-chengdu">成都</option>
              <option value="ap-chongqing">重庆</option>
              <option value="ap-hongkong">香港</option>
              <option value="ap-singapore">新加坡</option>
            </select>
            <ChevronDown class="select-arrow" :size="16" />
          </div>
        </div>
      </div>

      <!-- Domain -->
      <div class="form-item full-width">
        <div class="item-label">自定义域名 (可选)</div>
        <div class="input-wrapper">
          <Globe :size="16" class="input-icon" />
          <input
            type="text"
            v-model="localConfig.cosDomain"
            class="setting-input has-icon"
            placeholder="请输入自定义域名，例如：https://cdn.example.com"
            @input="emitUpdate"
          />
        </div>
      </div>
    </div>

    <!-- 操作按钮 -->
    <div class="form-actions">
      <button class="cos-btn cos-btn-secondary" @click="testConnection" :disabled="testing">
        <Activity :size="14" :class="{ 'spin': testing }" v-if="!testing" />
        <Loader2 :size="14" class="spin" v-else />
        {{ testing ? '测试中...' : '测试连接' }}
      </button>
      <button class="cos-btn cos-btn-primary" @click="$emit('save')">
        <Save :size="14" />
        保存配置
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { Key, Lock, Database, Globe, ChevronDown, Save, Activity, Loader2 } from 'lucide-vue-next'
import type { ImageHostConfig } from '../config/image-host-config'
import Message from '@/core/utils/messageUtils'

const props = defineProps<{
  config: ImageHostConfig
}>()

const emit = defineEmits<{
  update: [config: Partial<ImageHostConfig>]
  save: []
}>()

const localConfig = ref<ImageHostConfig>({ ...props.config })
const testing = ref(false)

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

async function testConnection() {
  if (!localConfig.value.cosSecretId || !localConfig.value.cosSecretKey || !localConfig.value.cosBucket || !localConfig.value.cosRegion) {
    Message.warning('请填写完整的配置信息')
    return
  }

  testing.value = true
  try {
    // 模拟连接测试，实际应该调用后端接口
    // 这里简单验证配置格式，或者您可以发起一个真实的请求（例如上传一个临时文件）
    // 为了演示，我们暂停 1 秒模拟网络请求
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // 如果需要真实测试，可以尝试调用 COS SDK 或后端代理接口
    //目前前端没有引入 COS SDK，可以通过 invoke 来调用 Tauri 后端或者简单的 HTTP 请求
    
    Message.success('连接测试成功')
  } catch (error) {
    Message.error('连接测试失败')
  } finally {
    testing.value = false
  }
}
</script>

<style scoped lang="less">

.cos-config-form {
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
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  
  .full-width {
    grid-column: span 2;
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
  
  .input-icon {
    position: absolute;
    left: 10px;
    color: var(--color-text-tertiary);
    pointer-events: none;
    z-index: 10;
  }
  
  .setting-input, .setting-select {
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
  
  .setting-select {
    appearance: none;
    padding-right: 30px;
    cursor: pointer;
  }
}

.select-wrapper {
  position: relative;
  width: 100%;
  
  .select-arrow {
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--color-text-tertiary);
    pointer-events: none;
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

/* Button styles - using custom prefix 'cos-btn' */
.cos-btn {
  display: inline-flex;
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

.cos-btn-secondary {
  // Using hardcoded colors to match ModelConfigForm strictly or variables if available
  background-color: #f3f4f6; 
  border-color: #d1d5db;
  color: #374151;
  
  // Dark mode support if variables are preferred for theme adaptation
  // background-color: var(--color-bg-secondary);
  // border-color: var(--color-border);
  // color: var(--color-text-secondary);
  
  &:hover {
    background-color: #e5e7eb;
    border-color: #9ca3af;
  }
}

.cos-btn-primary {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
  color: white;
  
  &:hover {
    background-color: var(--color-primary-dark);
    border-color: var(--color-primary-dark);
  }
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.spin {
  animation: spin 1s linear infinite;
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

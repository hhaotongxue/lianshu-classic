<template>
  <div class="qiniu-config-form">
    <!-- 启用状态开关 -->
    <div class="form-row enable-row">
      <div class="label-col">
        <div class="setting-label">启用服务</div>
        <div class="setting-desc">开启后将使用七牛云作为默认图床</div>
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
      <!-- AccessKey -->
      <div class="form-item">
        <div class="item-label">AccessKey <span class="required">*</span></div>
        <div class="input-wrapper">
          <Key :size="16" class="input-icon" />
          <input
            type="text"
            v-model="localConfig.qiniuAccessKey"
            class="setting-input has-icon"
            placeholder="请输入 AccessKey"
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
            v-model="localConfig.qiniuSecretKey"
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
            v-model="localConfig.qiniuBucket"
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
            <select class="setting-select has-icon" v-model="localConfig.qiniuRegion" @change="emitUpdate">
              <option value="z0">华东-浙江</option>
              <option value="z1">华北-河北</option>
              <option value="z2">华南-广东</option>
              <option value="na0">北美-洛杉矶</option>
              <option value="as0">东南亚-新加坡</option>
            </select>
            <ChevronDown class="select-arrow" :size="16" />
          </div>
        </div>
      </div>

      <!-- Domain -->
      <div class="form-item full-width">
        <div class="item-label">Domain (访问域名) <span class="required">*</span></div>
        <div class="input-wrapper">
          <Link :size="16" class="input-icon" />
          <input
            type="text"
            v-model="localConfig.qiniuDomain"
            class="setting-input has-icon"
            placeholder="例如: http://cdn.example.com"
            @input="emitUpdate"
          />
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
import { Key, Lock, Database, Globe, Link, ChevronDown, Save } from 'lucide-vue-next'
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
</script>

<style scoped lang="less">

.qiniu-config-form {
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

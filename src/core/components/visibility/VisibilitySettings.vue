<template>
  <div class="visibility-settings">
    <!-- 可见性选项 -->
    <div class="visibility-options">
      <!-- 快捷选项 -->
      <div class="quick-options">
        <label class="radio-item" :class="{ active: currentVisibility === 'PRIVATE' }">
          <input type="radio" name="visibility" :checked="currentVisibility === 'PRIVATE'" @change="selectPrivate" />
          <Lock class="option-icon" :size="16" />
          <span class="option-label">私密</span>
          <span class="option-desc">只有自己可见</span>
        </label>

        <label class="radio-item" :class="{ active: currentVisibility === 'PUBLIC' }">
          <input type="radio" name="visibility" :checked="currentVisibility === 'PUBLIC'" @change="selectPublic" />
          <Globe class="option-icon" :size="16" />
          <span class="option-label">公开</span>
          <span class="option-desc">所有人可见</span>
        </label>

        <label class="radio-item" :class="{ active: currentVisibility === 'AUDIENCE' }">
          <input type="radio" name="visibility" :checked="currentVisibility === 'AUDIENCE'" @change="selectAudience" />
          <Users class="option-icon" :size="16" />
          <span class="option-label">部分可见</span>
          <span class="option-desc">部分可见</span>
        </label>
      </div>

      <!-- 推荐设置（仅公开时显示） -->
      <div v-if="currentVisibility === 'PUBLIC' && showRecommendOption" class="recommend-section">
        <div class="recommend-header">
          <Star class="recommend-icon" :size="16" />
          <span class="recommend-title">主页推荐</span>
        </div>
        <div class="recommend-control">
          <label class="checkbox-item">
            <input type="checkbox" v-model="enableRecommend" @change="handleRecommendChange" />
            <span class="checkbox-mark"></span>
            <span class="checkbox-label">在主页推荐此内容</span>
          </label>
          <div v-if="enableRecommend" class="priority-input-group">
            <label class="priority-label">推荐优先级：</label>
            <input
              type="number"
              v-model.number="recommendPriority"
              @change="handleRecommendChange"
              min="1"
              max="9999"
              class="priority-input"
              placeholder="数值越大越靠前"
            />
            <span class="priority-hint">数值越大，在主页展示时越靠前</span>
          </div>
        </div>
      </div>

      <!-- 保存按钮（可选，默认自动保存） -->
      <div v-if="showSaveButton" class="save-section">
        <button class="save-btn" @click="saveVisibility" :disabled="saving">
          <Loader2 v-if="saving" class="spin-icon" :size="14" />
          <Save v-else :size="14" />
          {{ saving ? '保存中...' : '保存设置' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { Lock, Globe, Users, Save, Loader2, Star } from 'lucide-vue-next';
import {
  getVisibilityLocalAPI as getVisibilityAPI,
  setVisibilityLocalAPI as setVisibilityAPI,
  setDocumentVisibilityLocalAPI as setDocumentVisibilityAPI,
  setRecommendPriorityLocalAPI as setRecommendationPriorityAPI,
  AudienceGroupType,
  VisibilityStatus,
  AudienceGroupParam
} from '@/api/trajectory/visibility/visibilityApi.ts';
import { successMessage, errorMessage } from '@/core/utils/messageUtils';

// Props
const props = defineProps<{
  resourceType: string;
  resourceId: string;
  showSaveButton?: boolean;     // 是否显示保存按钮
  showRecommendOption?: boolean; // 是否显示推荐选项
  initialRecommend?: number;     // 初始推荐值
}>();

// Emits
const emit = defineEmits<{
  (e: 'change', visibility: VisibilityStatus, audiences: AudienceGroupParam[]): void;
  (e: 'saved'): void;
  (e: 'recommendChanged', priority: number): void;
}>();

// State
const loading = ref(false);
const saving = ref(false);
const currentVisibility = ref<VisibilityStatus>('PRIVATE');

// 推荐相关状态
const enableRecommend = ref(false);
const recommendPriority = ref(100);

// 加载当前可见性设置
const loadVisibility = async () => {
  if (!props.resourceId) return;

  loading.value = true;
  try {
    const res = await getVisibilityAPI(props.resourceType, props.resourceId);
    if (res.code === 200 && res.data) {
      currentVisibility.value = res.data.visibility;
    }
  } catch (err) {
    console.error('加载可见性设置失败:', err);
  } finally {
    loading.value = false;
  }
};

// 构建受众组列表
const buildAudiences = (): AudienceGroupParam[] => {
  const audiences: AudienceGroupParam[] = [];

  if (currentVisibility.value === 'PUBLIC') {
    audiences.push({ groupType: AudienceGroupType.PUBLIC });
  } else if (currentVisibility.value === 'AUDIENCE') {
    audiences.push({ groupType: AudienceGroupType.AUDIENCE });
  }
  // 私有状态不添加任何受众组

  return audiences;
};

// 选择私密
const selectPrivate = async () => {
  currentVisibility.value = 'PRIVATE';
  await saveVisibility();
};

// 选择公开
const selectPublic = async () => {
  currentVisibility.value = 'PUBLIC';
  await saveVisibility();
};

// 选择部分可见
const selectAudience = async () => {
  currentVisibility.value = 'AUDIENCE';
  await saveVisibility();
};

// 处理推荐变化
const handleRecommendChange = () => {
  const priority = enableRecommend.value ? recommendPriority.value : 0;
  emit('recommendChanged', priority);
};

// 保存可见性设置
const saveVisibility = async () => {
  if (!props.resourceId) return;

  saving.value = true;
  try {
    const audiences = buildAudiences();

    // 统一使用 setVisibilityAPI，它会处理级联更新
    await setVisibilityAPI({
      resourceType: props.resourceType,
      resourceId: props.resourceId,
      audiences
    });

    // 如果显示推荐选项且是公开状态，保存推荐设置
    if (props.showRecommendOption && currentVisibility.value === 'PUBLIC') {
      const priority = enableRecommend.value ? recommendPriority.value : 0;
      await setRecommendationPriorityAPI(props.resourceType, props.resourceId, priority);
    }

    // 显示成功提示
    successMessage('权限设置已保存');
    emit('saved');
  } catch (err) {
    console.error('保存可见性设置失败:', err);
    errorMessage('保存失败，请重试');
  } finally {
    saving.value = false;
  }
};

// 监听资源变化
watch(() => props.resourceId, (newId) => {
  if (newId) {
    loadVisibility();
  }
}, { immediate: true });

// 监听初始推荐值变化
watch(() => props.initialRecommend, (value) => {
  if (value !== undefined) {
    enableRecommend.value = value > 0;
    recommendPriority.value = value > 0 ? value : 100;
  }
}, { immediate: true });

// 暴露方法给父组件
defineExpose({
  save: saveVisibility,
  getVisibility: () => currentVisibility.value,
  getAudiences: buildAudiences,
  getRecommendPriority: () => enableRecommend.value ? recommendPriority.value : 0
});
</script>

<style scoped>
.visibility-settings {
  width: 100%;
}

/* 继承选项 */
.inherit-section {
  margin-bottom: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--color-border);
}

.inherit-hint {
  margin: 0.5rem 0 0 1.75rem;
  font-size: 0.8rem;
  color: var(--color-text-tertiary);
}

/* 快捷选项 */
.quick-options {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.radio-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;
  border: 1.5px solid var(--color-border);
  background: var(--color-bg-primary);
}

.radio-item:hover {
  background: var(--color-bg-secondary);
  border-color: var(--color-primary);
}

.radio-item.active {
  border-color: var(--color-primary);
  background: color-mix(in srgb, var(--color-primary) 8%, var(--color-bg-primary));
}

.radio-item input[type="radio"] {
  display: none;
}

.option-icon {
  color: var(--color-text-secondary);
  flex-shrink: 0;
}

.radio-item.active .option-icon {
  color: var(--color-primary);
}

.option-label {
  font-weight: 500;
  color: var(--color-text-primary);
}

.radio-item.active .option-label {
  color: var(--color-primary);
}

.option-desc {
  margin-left: auto;
  font-size: 0.8rem;
  color: var(--color-text-tertiary);
}

/* 受众组面板 */
.audience-panel {
  margin-top: 1rem;
  padding: 1rem;
  background: var(--color-bg-secondary);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

/* 推荐设置 */
.recommend-section {
  margin-top: 1rem;
  padding: 1rem;
  background: var(--color-bg-secondary);
  border-radius: 8px;
  border: 1px solid var(--color-border);
}

.recommend-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--color-border);
}

.recommend-icon {
  color: var(--color-lian-ti);
}

.recommend-title {
  font-weight: 600;
  color: var(--color-text-primary);
  font-size: 0.9rem;
}

.recommend-control {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.priority-input-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-left: 1.75rem;
  padding: 0.75rem;
  background: var(--color-bg-primary);
  border-radius: 6px;
}

.priority-label {
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--color-text-secondary);
}

.priority-input {
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  font-size: 0.9rem;
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
  transition: all 0.15s;
}

.priority-input:focus {
  outline: none;
  border-color: var(--color-lian-ti);
  box-shadow: 0 0 0 3px rgba(240, 128, 128, 0.1);
}

.priority-hint {
  font-size: 0.75rem;
  color: var(--color-text-tertiary);
  font-style: italic;
}

.audience-item {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

/* 复选框样式 */
.checkbox-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
}

.checkbox-item input[type="checkbox"] {
  display: none;
}

.checkbox-mark {
  width: 18px;
  height: 18px;
  border: 2px solid var(--color-border);
  border-radius: 4px;
  position: relative;
  transition: all 0.15s;
  flex-shrink: 0;
}

.checkbox-item input:checked + .checkbox-mark {
  background: var(--color-lian-ti);
  border-color: var(--color-lian-ti);
}

.checkbox-item input:checked + .checkbox-mark::after {
  content: '';
  position: absolute;
  left: 5px;
  top: 1px;
  width: 4px;
  height: 9px;
  border: solid white;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}

.checkbox-label {
  font-size: 0.9rem;
  color: var(--color-text-primary);
}

/* 世界选择器 */
.world-select {
  margin-left: 1.75rem;
  padding: 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-bg-primary);
  font-size: 0.85rem;
  color: var(--color-text-primary);
}

/* 保存按钮 */
.save-section {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--color-border);
}

.save-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.6rem 1rem;
  background: var(--color-lian-ti);
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 0.9rem;
  cursor: pointer;
  transition: opacity 0.15s;
}

.save-btn:hover:not(:disabled) {
  opacity: 0.9;
}

.save-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.spin-icon {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>

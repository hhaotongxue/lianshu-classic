<script setup lang="ts">
import { ref, computed } from 'vue';
import { X, Plus, Check } from 'lucide-vue-next';
import { insertSelfMediaAsset, type PlatformPublishStatus } from '@/core/data/db/self-media-asset-repository';
import { getAllSelfMediaPlatforms } from '@/core/enums';
import { generateUUIDv7 } from '@/core/utils/uuid';
import { successMessage, errorMessage } from '@/core/utils/messageUtils';

const props = defineProps<{ visible: boolean }>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'created'): void;
}>();

const title = ref('');
const selectedPlatforms = ref<string[]>([]);
const saving = ref(false);

const platformOptions = computed(() => getAllSelfMediaPlatforms());

const togglePlatform = (value: string) => {
  const idx = selectedPlatforms.value.indexOf(value);
  if (idx >= 0) {
    selectedPlatforms.value.splice(idx, 1);
  } else {
    selectedPlatforms.value.push(value);
  }
};

const canSubmit = computed(() => title.value.trim() && selectedPlatforms.value.length > 0);

const handleCreate = async () => {
  if (!canSubmit.value || saving.value) return;
  saving.value = true;
  try {
    const platforms: PlatformPublishStatus[] = selectedPlatforms.value.map(p => ({
      platform: p,
      published: false,
    }));
    await insertSelfMediaAsset({
      id: generateUUIDv7(),
      platforms,
      title_at_platform: title.value.trim(),
    });
    successMessage('创建成功');
    emit('created');
    handleClose();
  } catch (e) {
    console.error('创建自媒体失败:', e);
    errorMessage('创建失败');
  } finally {
    saving.value = false;
  }
};

const handleClose = () => {
  title.value = '';
  selectedPlatforms.value = [];
  emit('update:visible', false);
};
</script>

<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div v-if="visible" class="create-overlay" @click.self="handleClose">
        <Transition name="modal-scale">
          <div v-if="visible" class="create-modal">
            <div class="modal-header">
              <h3>新建自媒体</h3>
              <button class="close-btn" @click="handleClose">
                <X :size="18" />
              </button>
            </div>

            <div class="modal-body">
              <!-- 标题 -->
              <div class="form-group">
                <label>标题</label>
                <input
                  v-model="title"
                  type="text"
                  placeholder="输入自媒体标题..."
                  class="title-input"
                  @keydown.enter="handleCreate"
                />
              </div>

              <!-- 平台选择 -->
              <div class="form-group">
                <label>发布平台</label>
                <div class="platform-grid">
                  <button
                    v-for="platform in platformOptions"
                    :key="platform.value"
                    class="platform-chip"
                    :class="{ active: selectedPlatforms.includes(platform.value) }"
                    @click="togglePlatform(platform.value)"
                  >
                    <Check v-if="selectedPlatforms.includes(platform.value)" class="chip-check" />
                    <Plus v-else class="chip-plus" />
                    <span>{{ platform.name }}</span>
                  </button>
                </div>
              </div>
            </div>

            <div class="modal-footer">
              <button class="btn-cancel" @click="handleClose">取消</button>
              <button class="btn-create" :disabled="!canSubmit || saving" @click="handleCreate">
                <Plus :size="16" />
                {{ saving ? '创建中...' : '创建' }}
              </button>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="less">
.create-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.create-modal {
  background: var(--color-bg-primary);
  border-radius: 16px;
  width: 480px;
  max-width: 90vw;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.15);
  overflow: hidden;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid var(--color-border);

  h3 {
    font-size: 18px;
    font-weight: 600;
    color: var(--color-text-primary);
    margin: 0;
  }
}

.close-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-text-tertiary);
  transition: all 0.2s;

  &:hover {
    background: var(--color-bg-hover);
    color: var(--color-text-primary);
  }
}

.modal-body {
  padding: 24px;
}

.form-group {
  margin-bottom: 20px;

  &:last-child {
    margin-bottom: 0;
  }

  label {
    display: block;
    font-size: 13px;
    font-weight: 600;
    color: var(--color-text-secondary);
    margin-bottom: 10px;
  }
}

.title-input {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  font-size: 15px;
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  outline: none;
  transition: all 0.2s;

  &:focus {
    border-color: var(--color-primary);
    box-shadow: 0 0 0 3px rgba(240, 128, 128, 0.1);
  }

  &::placeholder {
    color: var(--color-text-tertiary);
  }
}

.platform-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.platform-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 1px solid var(--color-border);
  border-radius: 20px;
  background: var(--color-bg-secondary);
  font-size: 13px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s;

  .chip-plus, .chip-check {
    width: 14px;
    height: 14px;
  }

  &:hover {
    border-color: var(--color-text-tertiary);
    color: var(--color-text-primary);
  }

  &.active {
    border-color: #10b981;
    background: rgba(16, 185, 129, 0.08);
    color: #10b981;
  }
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 16px 24px;
  border-top: 1px solid var(--color-border);
}

.btn-cancel {
  padding: 10px 20px;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  background: transparent;
  font-size: 14px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: var(--color-bg-hover);
    color: var(--color-text-primary);
  }
}

.btn-create {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 20px;
  border: none;
  border-radius: 10px;
  background: var(--color-primary);
  font-size: 14px;
  font-weight: 500;
  color: white;
  cursor: pointer;
  transition: all 0.2s;

  &:hover:not(:disabled) {
    opacity: 0.9;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

// 动画
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.25s ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-scale-enter-active,
.modal-scale-leave-active {
  transition: all 0.25s ease;
}
.modal-scale-enter-from,
.modal-scale-leave-to {
  opacity: 0;
  transform: scale(0.95);
}
</style>

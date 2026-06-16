<template>
  <div v-if="visible" class="modal-overlay" @click="handleClose">
    <div class="create-book-modal" @click.stop>
      <!-- 模态框头部 -->
      <div class="modal-header">
        <div class="header-content">
          <div class="header-icon">
            <BookOpen class="icon" />
          </div>
          <div class="header-text">
            <h3 class="modal-title">创建新知识库</h3>
            <p class="modal-subtitle">开始您的知识创作之旅</p>
          </div>
        </div>
        <button class="close-btn" @click="handleClose">
          <X class="close-icon" />
        </button>
      </div>

      <!-- 模态框主体 - 单列布局 -->
      <div class="modal-body">
        <div class="form-container">
          <!-- 基本信息 -->
          <div class="info-section">
            <div class="form-group">
              <label class="form-label">
                <span class="label-text">知识库名</span>
                <span class="required">*</span>
              </label>
              <div class="input-wrapper">
                <input
                  v-model="knowledgeBaseData.name"
                  type="text"
                  class="form-input"
                  placeholder="请输入知识库名"
                  :class="{ error: !knowledgeBaseData.name && showValidation }"
                />
                <div v-if="!knowledgeBaseData.name && showValidation" class="error-message">
                  <AlertCircle class="error-icon" />
                  <span>请输入知识库名</span>
                </div>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">
                <span class="label-text">描述</span>
                <span class="optional">(选填)</span>
              </label>
              <textarea
                v-model="knowledgeBaseData.description"
                class="form-textarea"
                placeholder="简要描述这本知识库的内容和目标..."
                rows="5"
              ></textarea>
            </div>
          </div>

          <!-- 修炼类别 -->
          <div class="category-section">
            <label class="form-label">修炼类别</label>
            <div class="category-grid">
              <div
                v-for="category in cultivateCategories"
                :key="category.value"
                class="category-card"
                :class="{ active: knowledgeBaseData.cultivateType === category.value }"
                @click="knowledgeBaseData.cultivateType = category.value"
              >
                <component :is="category.icon" class="category-icon" />
                <span class="category-name">{{ category.label }}</span>
                <span class="category-desc">{{ category.description }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 模态框底部 -->
      <div class="modal-footer">
        <button class="btn btn-cancel" @click="handleClose">
          <span>取消</span>
        </button>
        <button class="btn btn-create" @click="handleCreate" :disabled="!knowledgeBaseData.name">
          <span>创建</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from 'vue';
import {
  BookOpen,
  X,
  AlertCircle,
  Dumbbell,
  Zap,
  Brain
} from 'lucide-vue-next';

interface KnowledgeBaseData {
  name: string;
  description: string;
  cultivateType: string;
}

const props = defineProps<{
  visible: boolean;
}>();

const emit = defineEmits<{
  close: [];
  create: [knowledgeBaseData: KnowledgeBaseData];
}>();

const showValidation = ref(false);

const knowledgeBaseData = reactive<KnowledgeBaseData>({
  name: '',
  description: '',
  cultivateType: 'PHYSICAL'
});

// 修炼类别选项
const cultivateCategories = [
  {
    value: 'PHYSICAL',
    label: '炼体',
    description: '强身健体，修炼体魄',
    icon: Dumbbell
  },
  {
    value: 'SKILL',
    label: '炼技',
    description: '技能修炼，提升能力',
    icon: Zap
  },
  {
    value: 'SPIRITUAL',
    label: '炼神',
    description: '心智修炼，精神成长',
    icon: Brain
  }
];

// 监听弹窗显示状态，重置表单
watch(() => props.visible, (newVal) => {
  if (newVal) {
    resetForm();
  }
});

const resetForm = () => {
  showValidation.value = false;
  Object.assign(knowledgeBaseData, {
    name: '',
    description: '',
    cultivateType: 'PHYSICAL'
  });
};

const handleClose = () => {
  emit('close');
};

const handleCreate = () => {
  showValidation.value = true;

  if (!knowledgeBaseData.name.trim()) {
    return;
  }

  emit('create', { ...knowledgeBaseData });
};
</script>

<style scoped lang="less">
/* 模态框遮罩层 */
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
  z-index: 9999;
  backdrop-filter: blur(4px);
}

/* 创建新知识库弹窗 - 单列布局 */
.create-book-modal {
  background-color: var(--color-bg-primary);
  border-radius: 16px;
  width: 90%;
  max-width: 500px; /* 减小宽度 */
  height: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
  animation: modalSlideIn 0.3s ease-out;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

@keyframes modalSlideIn {
  from {
    opacity: 0;
    transform: translateY(-20px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 24px 24px 16px 24px;
  border-bottom: 1px solid var(--color-divider);
}

.header-content {
  display: flex;
  align-items: center;
  gap: 16px;
}

.header-icon {
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary));
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  box-shadow: 0 4px 12px rgba(240, 128, 128, 0.3);
}

.header-icon .icon {
  width: 24px;
  height: 24px;
}

.header-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.modal-title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.modal-subtitle {
  margin: 0;
  font-size: 14px;
  color: var(--color-text-secondary);
}

.close-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--color-text-tertiary);
  padding: 8px;
  border-radius: 8px;
  transition: all 0.2s ease;
}

.close-btn:hover {
  background-color: var(--color-bg-secondary);
  color: var(--color-text-secondary);
}

.close-icon {
  width: 20px;
  height: 20px;
}

.modal-body {
  padding: 24px;
  overflow-y: auto;
  max-height: 70vh;
}

/* 表单容器 */
.form-container {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-label {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-secondary);
  margin-bottom: 4px;
}

.label-text {
  color: var(--color-text-primary);
}

.required {
  color: #ef4444;
  font-weight: 600;
}

.optional {
  color: var(--color-text-tertiary);
  font-size: 12px;
}

/* 基本信息区域 */
.info-section {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.input-wrapper {
  position: relative;
}

.form-input, .form-textarea {
  width: 100%;
  padding: 12px 16px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.2s ease;
  background-color: var(--color-bg-primary);
  color: var(--color-text-primary);
}

.form-input:focus, .form-textarea:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(240, 128, 128, 0.1);
}

.form-input.error {
  border-color: #ef4444;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1);
}

.form-textarea {
  resize: vertical;
  min-height: 100px;
  font-family: inherit;
  line-height: 1.5;
}

.error-message {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #ef4444;
  font-size: 12px;
  margin-top: 4px;
}

.error-icon {
  width: 14px;
  height: 14px;
}

/* 修炼类别网格 */
.category-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.category-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.category-card {
  padding: 12px 8px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  background: var(--color-bg-primary);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 6px;
}

.category-card:hover {
  border-color: var(--color-primary);
  background: rgba(240, 128, 128, 0.05);
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.category-card.active {
  border-color: var(--color-primary);
  background: rgba(240, 128, 128, 0.1);
  box-shadow: 0 0 0 2px rgba(240, 128, 128, 0.2);
}

.category-icon {
  width: 24px;
  height: 24px;
  color: var(--color-primary);
  margin-bottom: 2px;
}

.category-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.category-desc {
  font-size: 11px;
  color: var(--color-text-secondary);
  line-height: 1.2;
}

/* 模态框底部 */
.modal-footer {
  padding: 16px 24px 24px 24px;
  border-top: 1px solid var(--color-divider);
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  background-color: var(--color-bg-primary); /* Ensure background handles scrolling if overlay happens */
}

.btn {
  padding: 10px 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-cancel {
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  color: var(--color-text-primary);
}

.btn-cancel:hover {
  background: var(--color-bg-hover);
  border-color: var(--color-text-tertiary);
}

.btn-create {
  background: var(--color-primary);
  border: 1px solid var(--color-primary);
  color: white;
  box-shadow: 0 2px 4px rgba(240, 128, 128, 0.3);
}

.btn-create:hover {
  filter: brightness(1.05); // slight brighten on hover
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(240, 128, 128, 0.4);
}

.btn-create:active {
  transform: translateY(0);
}

.btn-create:disabled {
  background: var(--color-disabled); // You might need to define this or use a grey
  border-color: transparent;
  color: rgba(255, 255, 255, 0.7);
  cursor: not-allowed;
  box-shadow: none;
  transform: none;
  filter: grayscale(0.5);
}

.btn-icon {
  width: 18px;
  height: 18px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .create-book-modal {
    width: 95%;
    margin: 20px;
  }
  
  .cover-upload {
    height: 120px;
  }
  
  .modal-body {
    padding: 20px;
  }
}
</style>
<template>
  <Teleport to="body">
    <div class="modal-overlay" @click.self="$emit('close')">
      <div class="modal-container" :class="{ 'dark-theme': isDarkTheme }">
        <div class="modal-header">
          <div class="header-info">
            <h2 class="modal-title">
              <Calendar class="title-icon" />
              {{ formattedDate }}
            </h2>
            <span class="task-count">{{ tasks.length }} 项任务</span>
          </div>
          <button class="close-btn" @click="$emit('close')">
            <X />
          </button>
        </div>
        
        <div class="modal-content">
          <!-- 操作按钮区域 -->
          <div class="action-buttons" v-if="canAddTodo">
            <button class="add-todo-btn" @click="showAddForm = true">
              <Plus class="btn-icon" />
              添加待办
            </button>
            <router-link to="/cultivation/dashboard" class="goto-checkin-btn">
              <Layers class="btn-icon" />
              前往打卡仪表盘
            </router-link>
          </div>
          
          <!-- 添加待办表单 -->
          <div v-if="showAddForm" class="add-form">
            <div class="form-group">
              <input
                type="text"
                v-model="newTodoTitle"
                placeholder="输入待办标题..."
                class="form-input"
                @keyup.enter="addTodo"
              />
            </div>
            <div class="form-group">
              <input
                type="text"
                v-model="newTodoDesc"
                placeholder="描述（可选）"
                class="form-input"
              />
            </div>
            <div class="form-group">
              <label class="importance-label">重要度</label>
              <div class="importance-selector">
                <button
                  v-for="i in 5"
                  :key="i"
                  class="importance-btn"
                  :class="{ active: newTodoImportance >= i }"
                  @click="newTodoImportance = i"
                >
                  <Star class="star-icon" :class="{ filled: newTodoImportance >= i }" />
                </button>
              </div>
            </div>
            <div class="form-actions">
              <button class="cancel-btn" @click="cancelAddForm">取消</button>
              <button class="submit-btn" @click="addTodo" :disabled="!newTodoTitle.trim()">
                添加
              </button>
            </div>
          </div>
          
          <div v-if="tasks.length === 0 && !showAddForm" class="empty-state">
            <CalendarOff class="empty-icon" />
            <p>今天没有任务安排</p>
            <button v-if="canAddTodo" class="empty-add-btn" @click="showAddForm = true">
              <Plus class="btn-icon" />
              添加待办
            </button>
          </div>
          
          <div v-else-if="tasks.length > 0" class="task-list">
            <div
              v-for="task in sortedTasks"
              :key="task.id"
              class="task-item"
              :class="{ 'completed': task.completed }"
            >
              <div class="task-left">
                <!-- 使用 checkbox 样式 -->
                <div
                  class="task-checkbox"
                  :class="{ checked: task.completed, [task.type]: true }"
                  @click="$emit('toggleTask', task.id)"
                >
                  <Check v-if="task.completed" class="check-icon" />
                </div>
                <div class="task-info">
                  <span class="task-title">{{ task.title }}</span>
                  <span class="task-desc" v-if="task.description">{{ task.description }}</span>
                  <TaskBadge :type="task.type" :showTitle="true" class="task-type-tag" />
                </div>
              </div>
              <div class="task-right">
                <span class="importance-dots">
                  <span
                    v-for="i in 5"
                    :key="i"
                    class="dot"
                    :class="{ 'filled': i <= task.importance }"
                  ></span>
                </span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 底部提示 -->
        <div class="modal-footer" v-if="!canAddTodo">
          <div class="footer-hint">
            <Info class="hint-icon" />
            <span>过去的日期无法添加新任务</span>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, inject, Ref, ref } from 'vue';
import { Calendar, X, CalendarOff, Check, Plus, Layers, Star, Info } from 'lucide-vue-next';
import TaskBadge from './TaskBadge.vue';

interface CalendarTask {
  id: number;
  title: string;
  description: string;
  type: 'lian-ti' | 'lian-shu' | 'lian-shen' | 'todo';
  date: Date;
  completed: boolean;
  importance: number;
}

const props = defineProps<{
  date: Date;
  tasks: CalendarTask[];
}>();

const emit = defineEmits<{
  close: [];
  addTodo: [todo: { title: string; description: string; importance: number; date: Date }];
  toggleTask: [id: number];
}>();

const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));

// 添加待办表单状态
const showAddForm = ref(false);
const newTodoTitle = ref('');
const newTodoDesc = ref('');
const newTodoImportance = ref(3);

const formattedDate = computed(() => {
  const d = props.date;
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
});

// 判断是否可以添加待办（今天及之后的日期）
const canAddTodo = computed(() => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const selectedDate = new Date(props.date);
  selectedDate.setHours(0, 0, 0, 0);
  return selectedDate >= today;
});

// 按重要性和完成状态排序：未完成的在前，高重要性在前
const sortedTasks = computed(() => {
  return [...props.tasks].sort((a, b) => {
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }
    return b.importance - a.importance;
  });
});

const addTodo = () => {
  if (!newTodoTitle.value.trim()) return;
  
  emit('addTodo', {
    title: newTodoTitle.value.trim(),
    description: newTodoDesc.value.trim(),
    importance: newTodoImportance.value,
    date: props.date
  });
  
  // 重置表单
  newTodoTitle.value = '';
  newTodoDesc.value = '';
  newTodoImportance.value = 3;
  showAddForm.value = false;
};

const cancelAddForm = () => {
  showAddForm.value = false;
  newTodoTitle.value = '';
  newTodoDesc.value = '';
  newTodoImportance.value = 3;
};
</script>

<style scoped>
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
  z-index: var(--z-modal);
  animation: fadeIn 0.2s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.modal-container {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xl);
  width: 90%;
  max-width: 520px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  animation: slideUp 0.3s ease;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 20px 24px;
  border-bottom: 1px solid var(--color-divider);
}

.header-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.modal-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin: 0;
}

.title-icon {
  width: 20px;
  height: 20px;
  color: var(--color-primary);
}

.task-count {
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
}

.close-btn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 8px;
  color: var(--color-text-tertiary);
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
}

.close-btn:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.close-btn svg {
  width: 20px;
  height: 20px;
}

.modal-content {
  padding: 16px 24px 24px;
  overflow-y: auto;
  flex: 1;
}

/* 操作按钮区域 */
.action-buttons {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}

.add-todo-btn,
.goto-checkin-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
  transition: all var(--transition-fast);
  text-decoration: none;
}

.add-todo-btn {
  background-color: var(--color-primary);
  color: white;
  border: none;
}

.add-todo-btn:hover {
  background-color: var(--color-primary-dark);
}

.goto-checkin-btn {
  background-color: var(--color-bg-secondary);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border);
}

.goto-checkin-btn:hover {
  background-color: var(--color-bg-tertiary);
  color: var(--color-text-primary);
}

.btn-icon {
  width: 16px;
  height: 16px;
}

/* 添加待办表单 */
.add-form {
  background-color: var(--color-bg-secondary);
  border-radius: var(--radius-md);
  padding: 16px;
  margin-bottom: 16px;
}

.form-group {
  margin-bottom: 12px;
}

.form-group:last-of-type {
  margin-bottom: 16px;
}

.form-input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  background-color: var(--color-bg-card);
  transition: all var(--transition-fast);
}

.form-input:focus {
  outline: none;
  border-color: var(--color-primary);
}

.form-input::placeholder {
  color: var(--color-text-tertiary);
}

.importance-label {
  display: block;
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  margin-bottom: 8px;
}

.importance-selector {
  display: flex;
  gap: 4px;
}

.importance-btn {
  background: none;
  border: none;
  padding: 4px;
  cursor: pointer;
}

.star-icon {
  width: 20px;
  height: 20px;
  color: var(--color-border);
  transition: color var(--transition-fast);
}

.star-icon.filled {
  color: var(--color-warning);
  fill: var(--color-warning);
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.cancel-btn,
.submit-btn {
  padding: 8px 16px;
  border-radius: var(--radius-sm);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.cancel-btn {
  background: none;
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
}

.cancel-btn:hover {
  background-color: var(--color-bg-hover);
}

.submit-btn {
  background-color: var(--color-primary);
  border: none;
  color: white;
}

.submit-btn:hover:not(:disabled) {
  background-color: var(--color-primary-dark);
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px 24px;
  color: var(--color-text-tertiary);
}

.empty-icon {
  width: 48px;
  height: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-add-btn {
  margin-top: 16px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background-color: var(--color-primary);
  color: white;
  border: none;
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.empty-add-btn:hover {
  background-color: var(--color-primary-dark);
}

/* 任务列表 */
.task-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.task-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 12px 16px;
  background-color: var(--color-bg-secondary);
  border-radius: var(--radius-md);
  transition: all var(--transition-fast);
}

.task-item:hover {
  background-color: var(--color-bg-tertiary);
}

.task-left {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  flex: 1;
  min-width: 0;
}

/* Checkbox 样式 */
.task-checkbox {
  width: 20px;
  height: 20px;
  border-radius: 4px;
  border: 2px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  margin-top: 2px;
  transition: all var(--transition-fast);
}

.task-checkbox:hover {
  border-color: var(--color-text-tertiary);
}

.task-checkbox.checked {
  border-color: var(--color-success);
  background-color: var(--color-success);
}

.task-checkbox.checked.lian-ti {
  border-color: var(--color-lian-ti);
  background-color: var(--color-lian-ti);
}

.task-checkbox.checked.lian-shu {
  border-color: var(--color-lian-ji);
  background-color: var(--color-lian-ji);
}

.task-checkbox.checked.lian-shen {
  border-color: var(--color-lian-shen);
  background-color: var(--color-lian-shen);
}

.task-checkbox.checked.todo {
  border-color: var(--color-primary);
  background-color: var(--color-primary);
}

.check-icon {
  width: 14px;
  height: 14px;
  color: white;
}

.task-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.task-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
}

.task-item.completed .task-title {
  color: var(--color-text-tertiary);
}

.task-desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.task-type-tag {
  margin-top: 4px;
}

.task-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.importance-dots {
  display: flex;
  gap: 3px;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--color-border);
}

.dot.filled {
  background-color: var(--color-warning);
}

/* 底部提示 */
.modal-footer {
  padding: 12px 24px;
  border-top: 1px solid var(--color-divider);
}

.footer-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.hint-icon {
  width: 14px;
  height: 14px;
}

/* Dark theme */
:global(.dark-theme) .modal-container {
  background-color: var(--color-bg-secondary);
}

:global(.dark-theme) .task-item,
:global(.dark-theme) .add-form {
  background-color: var(--color-bg-tertiary);
}

:global(.dark-theme) .task-item:hover {
  background-color: var(--color-bg-primary);
}

:global(.dark-theme) .form-input {
  background-color: var(--color-bg-secondary);
}
</style>

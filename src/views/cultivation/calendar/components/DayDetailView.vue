<template>
  <div class="day-detail-view" :class="{ 'dark-theme': isDarkTheme }">
    <div class="view-header">
      <button class="back-btn" @click="$emit('back')">
        <ArrowLeft class="back-icon" />
        返回
      </button>
      <div class="header-info">
        <h2 class="view-title">
          <Calendar class="title-icon" />
          {{ formattedDate }}
        </h2>
        <span class="task-count">{{ tasks.length }} 项任务</span>
      </div>
    </div>
    
    <div class="view-content">
      <!-- 左右分栏布局 -->
      <div class="two-column-layout">
        <!-- 左侧：输入框 + 待办区域 -->
        <div class="left-column">
          <!-- 快速输入区 -->
          <div class="quick-input-section" v-if="canAddTodo">
            <h3 class="section-title">快速记录</h3>
            <textarea
              v-model="quickFlashInput"
              placeholder="记录闪念... (Cmd/Ctrl + Enter 快速添加)"
              class="quick-input"
              rows="4"
              @keydown.meta.enter="addQuickFlash"
              @keydown.ctrl.enter="addQuickFlash"
            />
            <button
              class="quick-add-btn"
              @click="addQuickFlash"
              :disabled="!quickFlashInput.trim()"
            >
              <Plus class="btn-icon" />
              添加闪念
            </button>
          </div>

          <!-- 待办区域 -->
          <div class="todo-section">
            <div class="section-header">
              <h3>待办</h3>
              <span class="count-badge">{{ todoTasks.length }}</span>
              <button
                v-if="canAddTodo"
                class="add-btn-small"
                @click="showFlashModal = true"
                title="新增待办"
              >
                <Plus class="btn-icon" />
              </button>
            </div>

            <!-- 待办列表 -->
            <div class="todo-list">
            <div
              v-for="task in sortedTodoTasks"
              :key="task.id"
              class="todo-item"
              :class="{ 'completed': task.completed }"
            >
              <div
                class="todo-checkbox"
                :class="{ checked: task.completed }"
                @click="$emit('toggleTask', task.id)"
              >
                <Check v-if="task.completed" class="check-icon" />
              </div>

              <div class="todo-main" @click="openEditFlash(task)">
                <div class="todo-content">{{ task.description }}</div>
                <div class="todo-meta">
                  <span class="todo-time">
                    <Clock class="time-icon" />
                    {{ formatTime(task.createdAt) }}
                  </span>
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

              <button
                class="delete-todo-btn"
                @click.stop="confirmDeleteTask(task)"
                title="删除"
              >
                <Trash2 class="delete-icon" />
              </button>
            </div>
            <div v-if="todoTasks.length === 0" class="empty-hint">
              暂无待办
            </div>
          </div>
          </div>
        </div>

        <!-- 右侧：闪念列表 -->
        <div class="right-column flash-column">
          <div class="section-header">
            <h3>闪念</h3>
            <span class="count-badge">{{ flashTasks.length }}</span>
          </div>

          <!-- 闪念列表 -->
          <div class="flash-list">
            <div
              v-for="task in sortedFlashTasks"
              :key="task.id"
              class="flash-card"
              @click="openEditFlash(task)"
            >
              <div class="flash-content">{{ task.description }}</div>
              <div class="flash-footer">
                <span class="flash-time">
                  <Clock class="time-icon" />
                  {{ formatTime(task.createdAt) }}
                </span>
                <button
                  class="delete-flash-btn"
                  @click.stop="confirmDeleteTask(task)"
                  title="删除"
                >
                  <Trash2 class="delete-icon" />
                </button>
              </div>
            </div>
            <div v-if="flashTasks.length === 0" class="empty-hint">
              暂无闪念
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 删除确认弹窗 -->
    <div v-if="showDeleteConfirm" class="confirm-overlay" @click.self="showDeleteConfirm = false">
      <div class="confirm-dialog">
        <p>确定要删除这条备忘吗？</p>
        <div class="confirm-actions">
          <button class="confirm-cancel-btn" @click="showDeleteConfirm = false">取消</button>
          <button class="confirm-delete-btn" @click="handleDeleteTask">删除</button>
        </div>
      </div>
    </div>

    <!-- 底部提示 -->
    <div class="view-footer" v-if="!canAddTodo">
      <div class="footer-hint">
        <Info class="hint-icon" />
        <span>过去的日期无法添加新任务</span>
      </div>
    </div>

    <!-- 闪念弹窗 -->
    <FlashModal
      v-if="showFlashModal"
      :date="date"
      :flash="editingFlash"
      @close="closeFlashModal"
      @submit="handleFlashSubmit"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, inject, Ref, ref, watch } from 'vue';
import { Calendar, CalendarOff, Check, Plus, Layers, Star, Info, ArrowLeft, Clock, List, LayoutGrid, Archive, Trash2, Pencil, X } from 'lucide-vue-next';
import TaskBadge from './TaskBadge.vue';
import FlashModal from './FlashModal.vue';

interface CalendarTask {
  id: string;
  title: string;
  description: string;
  type: 'lian-ti' | 'lian-shu' | 'lian-shen' | 'todo' | 'flash';
  date: Date;
  completed: boolean;
  importance: number;
  createdAt?: Date;
  flashType?: number; // 1=闪念, 2=待办
}

const props = defineProps<{
  date: Date;
  tasks: CalendarTask[];
}>();

const emit = defineEmits<{
  back: [];
  addFlash: [flash: { content: string; isTodo: boolean; todoDate?: string; todoImportance?: number; todoUrgency?: number }];
  updateFlash: [flash: { id: string; content: string; isTodo: boolean; todoDate?: string; todoImportance?: number; todoUrgency?: number }];
  toggleTask: [id: string];
  updateTask: [task: CalendarTask];
  deleteTask: [id: string];
}>();

const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));

// 格式化日期为 input[type=date] 格式
const formatDateForInput = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// 状态
const showFlashModal = ref(false);
const quickFlashInput = ref('');
const sortBy = ref<'importance' | 'time'>('importance');
const viewType = ref<'list' | 'card'>('list');

// 区分闪念和待办
const flashTasks = computed(() => props.tasks.filter(t => t.type === 'flash'));
const todoTasks = computed(() => props.tasks.filter(t => t.type === 'todo'));

// 删除确认相关
const showDeleteConfirm = ref(false);
const pendingDeleteTask = ref<CalendarTask | null>(null);

const confirmDeleteTask = (task: CalendarTask) => {
  pendingDeleteTask.value = task;
  showDeleteConfirm.value = true;
};

const handleDeleteTask = () => {
  if (pendingDeleteTask.value) {
    emit('deleteTask', pendingDeleteTask.value.id);
  }
  showDeleteConfirm.value = false;
  pendingDeleteTask.value = null;
};

// 编辑闪念相关
const editingFlash = ref<any>(null);

const openEditFlash = (task: CalendarTask) => {
  editingFlash.value = {
    id: task.id,
    content: task.description,
    isTodo: task.type === 'todo',
    todoDate: task.date.toISOString().split('T')[0],
    todoImportance: task.importance,
    todoUrgency: task.importance // 使用 importance 作为 urgency 的默认值
  };
  showFlashModal.value = true;
};

const closeFlashModal = () => {
  showFlashModal.value = false;
  editingFlash.value = null;
};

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

// 格式化时间
const formatTime = (date: Date) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  const hours = d.getHours().toString().padStart(2, '0');
  const minutes = d.getMinutes().toString().padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}`;
};

// 排序逻辑 - 闪念列表（按时间倒序）
const sortedFlashTasks = computed(() => {
  return [...flashTasks.value].sort((a, b) => {
    const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return timeB - timeA;
  });
});

// 排序逻辑 - 待办列表
const sortedTodoTasks = computed(() => {
  return [...todoTasks.value].sort((a, b) => {
    // 始终将已完成的放在最后
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }

    if (sortBy.value === 'importance') {
      // 重要性从高到低
      return b.importance - a.importance;
    } else {
      // 时间从新到旧
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    }
  });
});

// 快速添加闪念
const addQuickFlash = () => {
  if (!quickFlashInput.value.trim()) return;

  emit('addFlash', {
    content: quickFlashInput.value.trim(),
    isTodo: false // 快速添加的都是闪念
  });

  quickFlashInput.value = '';
};

const handleFlashSubmit = (flashData: { id?: string; content: string; isTodo: boolean; todoDate?: string; todoImportance?: number; todoUrgency?: number }) => {
  if (flashData.id) {
    // 编辑模式
    emit('updateFlash', flashData as any);
  } else {
    // 新增模式
    emit('addFlash', flashData);
  }
  closeFlashModal();
};

const updateTaskImportance = (task: CalendarTask, newImportance: number) => {
    emit('updateTask', { ...task, importance: newImportance });
};
</script>

<style scoped>
.day-detail-view {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: var(--color-bg-page);
  animation: fadeIn 0.3s ease;
  padding-top: 24px; /* Fix top spacing */
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.view-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
  flex-shrink: 0;
  padding: 0 24px;
}

.back-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: none;
  cursor: pointer;
  padding: 8px 12px;
  color: var(--color-text-secondary);
  border-radius: var(--radius-md);
  transition: all var(--transition-fast);
  font-size: var(--font-size-base);
}

.back-btn:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.back-icon {
  width: 20px;
  height: 20px;
}

.header-info {
  display: flex;
  align-items: center;
  gap: 16px;
}

.view-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  margin: 0;
}

.title-icon {
  width: 28px;
  height: 28px;
  color: var(--color-primary);
}

.task-count {
  font-size: var(--font-size-base);
  color: var(--color-text-tertiary);
  background-color: var(--color-bg-secondary);
  padding: 4px 12px;
  border-radius: var(--radius-full);
}

.view-content {
  flex: 1;
  overflow-y: auto;
  max-width: 1000px;
  margin: 0 auto;
  width: 100%;
  padding: 0 24px 24px;
}

/* 工具栏区域 */
.toolbar-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  flex-wrap: wrap;
  gap: 16px;
}

.action-buttons {
  display: flex;
  gap: 12px;
}

.add-todo-btn,
.goto-checkin-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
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
  width: 18px;
  height: 18px;
}

/* 视图控制器 */
.view-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  background-color: var(--color-bg-card);
  padding: 4px 8px;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
}

.control-group {
  display: flex;
  align-items: center;
  gap: 4px;
}

.control-label {
    font-size: var(--font-size-sm);
    color: var(--color-text-tertiary);
    margin-right: 4px;
}

.control-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: none;
  border: none;
  cursor: pointer;
  color: var(--color-text-tertiary);
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
}

.control-btn:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.control-btn.active {
  background-color: var(--color-bg-hover);
  color: var(--color-primary);
}

.control-icon {
  width: 16px;
  height: 16px;
}

.divider-vertical {
  width: 1px;
  height: 16px;
  background-color: var(--color-divider);
  margin: 0 4px;
}

/* 添加待办表单 */
.add-form {
  background-color: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: 24px;
  margin-bottom: 24px;
  box-shadow: var(--shadow-md);
}

.form-group {
  margin-bottom: 16px;
}

.form-group:last-of-type {
  margin-bottom: 24px;
}

.form-input {
  width: 100%;
  padding: 12px 16px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  background-color: var(--color-bg-page);
  transition: all var(--transition-fast);
}

.form-input:focus {
  outline: none;
  border-color: var(--color-primary);
}

.form-input::placeholder {
  color: var(--color-text-tertiary);
}

.form-label {
  display: block;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: 10px;
}

.memo-type-selector {
  display: flex;
  gap: 12px;
}

.type-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  background-color: var(--color-bg-page);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.type-btn:hover {
  border-color: var(--color-primary-light);
  color: var(--color-text-primary);
}

.type-btn.active {
  background-color: var(--color-primary-light);
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.type-icon {
  width: 16px;
  height: 16px;
}

.date-input {
  max-width: 200px;
}

.importance-label {
  display: block;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: 10px;
}

.importance-selector {
  display: flex;
  gap: 8px;
}

.importance-btn {
  background: none;
  border: none;
  padding: 4px;
  cursor: pointer;
  border-radius: var(--radius-sm);
  transition: background-color var(--transition-fast);
}

.importance-btn:hover {
  background-color: var(--color-bg-hover);
}

.star-icon {
  width: 24px;
  height: 24px;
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
  gap: 12px;
}

.cancel-btn,
.submit-btn {
  padding: 10px 20px;
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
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
  padding: 64px 24px;
  color: var(--color-text-tertiary);
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px dashed var(--color-border);
  min-height: 400px;
}

.empty-icon {
  width: 64px;
  height: 64px;
  margin-bottom: 24px;
  opacity: 0.5;
}

.empty-add-btn {
  margin-top: 24px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background-color: var(--color-primary);
  color: white;
  border: none;
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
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
  gap: 12px;
}

/* 卡片视图网格 */
.task-list.card {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

.task-item {
  background-color: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  transition: all var(--transition-fast);
  position: relative;
  overflow: hidden;
}

.task-item:hover {
  border-color: var(--color-primary-light);
  transform: translateY(-2px);
  box-shadow: var(--shadow-sm);
}

.task-content-wrapper {
    padding: 16px 20px;
    display: flex;
    flex-direction: column;
    height: 100%;
    gap: 12px;
}

/* 头部: Checkbox + Title + Badge */
.task-header {
    display: flex;
    align-items: flex-start;
    gap: 12px;
}

.task-main-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
}

/* 删除按钮 */
.delete-task-btn,
.edit-task-btn {
  background: none;
  border: none;
  padding: 6px;
  cursor: pointer;
  color: var(--color-text-tertiary);
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
  opacity: 0;
  flex-shrink: 0;
}

.task-item:hover .delete-task-btn,
.task-item:hover .edit-task-btn {
  opacity: 1;
}

.edit-task-btn:hover {
  background-color: var(--color-primary-light);
  color: var(--color-primary);
}

.delete-task-btn:hover {
  background-color: var(--color-danger-light);
  color: var(--color-danger);
}

.delete-icon,
.edit-icon {
  width: 16px;
  height: 16px;
}

/* 描述 */
.task-body {
    padding-left: 36px; /* Align with text, skipping checkbox width */
}

/* 底部: Time + Dots */
.task-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: auto;
    padding-top: 12px;
    border-top: 1px solid var(--color-border);
}

/* 卡片模式重置样式 */
.task-list.card .task-body {
    padding-left: 0;
}

/* Checkbox 样式 */
.task-checkbox {
  width: 24px;
  height: 24px;
  border-radius: 6px;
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
  border-color: var(--color-primary);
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
  width: 16px;
  height: 16px;
  color: white;
}

.task-title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  line-height: 1.4;
}

.task-item.completed .task-title {
  color: var(--color-text-tertiary);
  text-decoration: line-through;
}

.task-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.5;
}

.task-type-tag {
  align-self: flex-start;
}

.task-time {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: var(--font-size-xs);
    color: var(--color-text-tertiary);
}

.time-icon {
    width: 14px;
    height: 14px;
}

.importance-dots {
  display: flex;
  gap: 4px;
}

.dot-btn {
    background: none;
    border: none;
    padding: 4px;
    cursor: pointer;
    display: flex;
    align-items: center;
    border-radius: 50%;
}

.dot-btn:hover .dot {
    transform: scale(1.2);
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: var(--color-border);
  transition: all var(--transition-fast);
}

.dot.filled {
  background-color: var(--color-warning);
}

/* 底部提示 */
.view-footer {
  margin-top: 24px;
  display: flex;
  justify-content: center;
}

.footer-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
  padding: 8px 16px;
  background-color: var(--color-bg-secondary);
  border-radius: var(--radius-full);
}

.hint-icon {
  width: 16px;
  height: 16px;
}

/* 确认弹窗 */
.confirm-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.confirm-dialog {
  background-color: var(--color-bg-card);
  padding: 24px;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xl);
  text-align: center;
  min-width: 280px;
}

.confirm-dialog p {
  margin: 0 0 20px;
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
}

.confirm-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
}

.confirm-cancel-btn,
.confirm-delete-btn {
  padding: 8px 20px;
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.confirm-cancel-btn {
  background: none;
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
}

.confirm-cancel-btn:hover {
  background-color: var(--color-bg-hover);
}

.confirm-delete-btn {
  background-color: #ef4444;
  border: none;
  color: white;
}

.confirm-delete-btn:hover {
  background-color: #dc2626;
}

/* 编辑弹窗 */
.edit-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.edit-dialog {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-xl);
  width: 90%;
  max-width: 480px;
  overflow: hidden;
}

.edit-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid var(--color-border);
}

.edit-header h3 {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.close-edit-btn {
  background: none;
  border: none;
  padding: 6px;
  cursor: pointer;
  color: var(--color-text-tertiary);
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
}

.close-edit-btn:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.close-icon {
  width: 20px;
  height: 20px;
}

.edit-body {
  padding: 20px;
}

.form-textarea {
  resize: vertical;
  min-height: 80px;
}

.edit-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid var(--color-border);
  background-color: var(--color-bg-secondary);
}

.save-edit-btn {
  padding: 8px 20px;
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
  background-color: var(--color-primary);
  border: none;
  color: white;
}

.save-edit-btn:hover:not(:disabled) {
  background-color: var(--color-primary-dark);
}

.save-edit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.task-main-info {
  cursor: pointer;
}

.task-main-info:hover .task-title {
  color: var(--color-primary);
}

/* ============================================ */
/* 两栏布局样式 */
/* ============================================ */

.two-column-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  height: 100%;
}

/* 左栏 */
.left-column {
  display: flex;
  flex-direction: column;
  gap: 24px;
  overflow-y: auto;
}

/* 右栏 */
.right-column {
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

/* 快速输入区 */
.quick-input-section {
  background-color: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: 20px;
  box-shadow: var(--shadow-sm);
}

.section-title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin: 0 0 16px 0;
}

.quick-input {
  width: 100%;
  padding: 12px 16px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  background-color: var(--color-bg-page);
  resize: vertical;
  min-height: 100px;
  font-family: inherit;
  line-height: 1.5;
  transition: all var(--transition-fast);
  margin-bottom: 12px;
}

.quick-input:focus {
  outline: none;
  border-color: var(--color-primary);
}

.quick-input::placeholder {
  color: var(--color-text-tertiary);
}

.quick-add-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 20px;
  background-color: var(--color-primary);
  color: white;
  border: none;
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.quick-add-btn:hover:not(:disabled) {
  background-color: var(--color-primary-dark);
}

.quick-add-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 待办区域 */
.todo-section {
  background-color: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: 20px;
  box-shadow: var(--shadow-sm);
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

/* 区域头部 */
.section-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.section-header h3 {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin: 0;
}

.count-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 24px;
  padding: 0 8px;
  background-color: var(--color-primary-light);
  color: var(--color-primary);
  border-radius: var(--radius-full);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
}

.add-btn-small {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background-color: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-fast);
  color: var(--color-text-secondary);
  margin-left: auto;
}

.add-btn-small:hover {
  background-color: var(--color-primary-light);
  border-color: var(--color-primary);
  color: var(--color-primary);
}

/* 待办列表 */
.todo-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
  flex: 1;
  min-height: 0;
}

.todo-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  background-color: var(--color-bg-page);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  transition: all var(--transition-fast);
}

.todo-item:hover {
  border-color: var(--color-primary-light);
  box-shadow: var(--shadow-sm);
}

.todo-item.completed {
  opacity: 0.6;
}

.todo-item.completed .todo-content {
  text-decoration: line-through;
  color: var(--color-text-tertiary);
}

.todo-checkbox {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: 2px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  margin-top: 2px;
  transition: all var(--transition-fast);
}

.todo-checkbox:hover {
  border-color: var(--color-primary);
}

.todo-checkbox.checked {
  border-color: var(--color-primary);
  background-color: var(--color-primary);
}

.todo-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  cursor: pointer;
  min-width: 0;
}

.todo-content {
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  line-height: 1.5;
  word-wrap: break-word;
}

.todo-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.todo-time {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.delete-todo-btn {
  background: none;
  border: none;
  padding: 6px;
  cursor: pointer;
  color: var(--color-text-tertiary);
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
  opacity: 0;
  flex-shrink: 0;
}

.todo-item:hover .delete-todo-btn {
  opacity: 1;
}

.delete-todo-btn:hover {
  background-color: var(--color-danger-light);
  color: var(--color-danger);
}

/* 闪念列表 */
.flash-column {
  background-color: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: 20px;
  box-shadow: var(--shadow-sm);
}

.flash-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
}

.flash-card {
  padding: 16px;
  background-color: var(--color-bg-page);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.flash-card:hover {
  border-color: var(--color-warning);
  box-shadow: var(--shadow-sm);
  transform: translateY(-1px);
}

.flash-content {
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  line-height: 1.6;
  margin-bottom: 12px;
  word-wrap: break-word;
}

.flash-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.flash-time {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.delete-flash-btn {
  background: none;
  border: none;
  padding: 6px;
  cursor: pointer;
  color: var(--color-text-tertiary);
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
  opacity: 0;
}

.flash-card:hover .delete-flash-btn {
  opacity: 1;
}

.delete-flash-btn:hover {
  background-color: var(--color-danger-light);
  color: var(--color-danger);
}

/* 空状态提示 */
.empty-hint {
  text-align: center;
  padding: 40px 20px;
  color: var(--color-text-tertiary);
  font-size: var(--font-size-sm);
}

/* 响应式布局 */
@media (max-width: 768px) {
  .two-column-layout {
    grid-template-columns: 1fr;
  }

  .left-column {
    order: 2;
  }

  .right-column {
    order: 1;
  }
}

/* 暗色主题适配 */
:global(.dark-theme) .quick-input-section,
:global(.dark-theme) .todo-section,
:global(.dark-theme) .flash-column {
  background-color: var(--color-bg-card);
}

:global(.dark-theme) .todo-item,
:global(.dark-theme) .flash-card {
  background-color: var(--color-bg-secondary);
}
</style>

<template>
  <div class="day-detail">
    <!-- 1200px 居中容器 -->
    <div class="container">
      <!-- 顶部导航 -->
      <header class="detail-header">
        <router-link to="/cultivation/flash/full" class="back-btn">
          <ArrowLeft :size="18" />
          返回
        </router-link>
        <h2 class="date-title">{{ formatDate(selectedDate) }}</h2>
        <div class="header-placeholder"></div>
      </header>

      <!-- 新增闪念输入框 -->
      <div class="quick-input-section">
        <textarea
          v-model="newContent"
          placeholder="记录今天的闪念..."
          @keydown.ctrl.enter.prevent="handleAddFlash"
          @keydown.meta.enter.prevent="handleAddFlash"
        ></textarea>
        <button class="submit-btn" @click="handleAddFlash" :disabled="!newContent.trim()">
          <Send :size="16" />
          添加闪念
        </button>
      </div>

      <!-- 闪念列表 -->
      <section class="content-section">
        <h3 class="section-title">
          <Zap :size="20" />
          闪念
        </h3>
        <div v-if="dayFlashes.length > 0" class="items-list">
          <div
            v-for="flash in dayFlashes"
            :key="flash.id"
            class="item-card flash-card"
            :class="{ 
              completed: flash.done,
              pinned: flash.pinned 
            }"
          >
            <button class="checkbox" @click="toggleDone(flash)">
              <Check v-if="flash.done" :size="16" />
            </button>
            <span class="item-text">{{ flash.content }}</span>
            <div class="item-meta">
              <span v-if="flash.pinned" class="pin-badge">📌</span>
              <span class="item-time">{{ formatTime(flash.createTime) }}</span>
            </div>
          </div>
        </div>
        <div v-else class="empty-hint">
          当天暂无闪念
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { ArrowLeft, Zap, Check, Send } from 'lucide-vue-next';
import type { Flash } from '@/api/trajectory/flash/flashData';
import { successMessage, errorMessage } from '@/core/utils/messageUtils';
import {
  getFlashListAPI,
  saveFlashAPI,
  saveFlashDoneAPI
} from '@/api/trajectory/flash/flashApi';

const route = useRoute();

// 选中的日期
const selectedDate = ref(new Date(route.params.date as string));

// 数据
const allFlashes = ref<Flash[]>([]);
const newContent = ref('');

// 检查日期是否相同
const isSameDay = (date1: Date, date2: Date): boolean => {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
};

// 当天的数据（所有闪念统一处理）
const dayFlashes = computed(() => {
  return allFlashes.value
    .filter(f => {
      if (f.createTime) {
        return isSameDay(new Date(f.createTime), selectedDate.value);
      }
      return false;
    })
    .sort((a, b) => {
      // 置顶优先
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      // 优先级
      const priorityA = a.priority || 2;
      const priorityB = b.priority || 2;
      if (priorityA !== priorityB) return priorityB - priorityA;
      // 时间倒序
      const timeA = a.createTime ? new Date(a.createTime).getTime() : 0;
      const timeB = b.createTime ? new Date(b.createTime).getTime() : 0;
      return timeB - timeA;
    });
});

// 加载数据
const loadFlashes = async () => {
  try {
    const res = await getFlashListAPI({});
    if (res.code === 200) {
      allFlashes.value = res.data || [];
    }
  } catch (error) {
    console.error('加载失败:', error);
  }
};

// 添加闪念
const handleAddFlash = async () => {
  if (!newContent.value.trim()) return;

  try {
    // 不传 ID，由后端自动生成 (UUIDv7)
    const res = await saveFlashAPI({
      // id: undefined, 
      content: newContent.value.trim(),
      done: false,
      priority: 2, // 默认中优先级
    });

    if (res.code === 200) {
      console.log('[DayDetail] ✅ 闪念已添加');
      successMessage('闪念已添加');
      newContent.value = '';
      await loadFlashes();
    } else {
      console.error('[DayDetail] ❌ 添加失败:', res.msg);
      errorMessage('添加失败: ' + res.msg);
    }
  } catch (error) {
    console.error('[DayDetail] ❌ 添加失败:', error);
    errorMessage('添加失败');
  }
};

// 切换完成状态
const toggleDone = async (flash: Flash) => {
  try {
    await saveFlashDoneAPI({
      id: flash.id,
      done: !flash.done,
    });
    await loadFlashes();
  } catch (error) {
    console.error('更新失败:', error);
  }
};

// 格式化日期
const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
  const weekday = weekdays[date.getDay()];
  
  return `${year}年${month}月${day}日 星期${weekday}`;
};

// 格式化时间
const formatTime = (timeStr: string | Date | undefined): string => {
  if (!timeStr) return '';
  const date = new Date(timeStr);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

onMounted(() => {
  loadFlashes();
});
</script>

<style scoped>
.day-detail {
  min-height: 100vh;
  background: #f8f9fa;
  padding: 24px 0;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
}

/* 顶部导航 */
.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
}

.back-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  color: #666;
  text-decoration: none;
  transition: all 0.2s;
}

.back-btn:hover {
  background: #f5f5f5;
  border-color: #ccc;
  color: #333;
}

.date-title {
  font-size: 24px;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0;
}

.header-placeholder {
  width: 80px;
}

/* 快速输入 */
.quick-input-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.quick-input-section textarea {
  width: 100%;
  min-height: 100px;
  padding: 14px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  color: #333;
  resize: vertical;
  margin-bottom: 12px;
}

.quick-input-section textarea:focus {
  outline: none;
  border-color: #FF9800;
}

.quick-input-section textarea::placeholder {
  color: #aaa;
}

.submit-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 20px;
  background: #FF9800;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  margin-left: auto;
}

.submit-btn:hover:not(:disabled) {
  background: #F57C00;
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 内容区域 */
.content-section {
  background: white;
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 18px;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0 0 16px 0;
}

.items-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.item-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  background: #f8f8f8;
  border-radius: 8px;
  transition: all 0.2s;
}

.item-card:hover {
  background: #f0f0f0;
}

.item-card.completed {
  opacity: 0.6;
}

.item-card.completed .item-text {
  text-decoration: line-through;
}

.item-card.pinned {
  border-left: 3px solid #FF9800;
}

.checkbox {
  width: 20px;
  height: 20px;
  border: 2px solid #ddd;
  border-radius: 4px;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.2s;
  color: transparent;
}

.checkbox:hover {
  border-color: #FF9800;
}

.flash-card .checkbox {
  color: white;
}

.flash-card.completed .checkbox {
  background: #FF9800;
  border-color: #FF9800;
}

.item-text {
  flex: 1;
  font-size: 14px;
  color: #333;
}

.item-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pin-badge {
  font-size: 12px;
}

.item-time {
  font-size: 12px;
  color: #999;
  flex-shrink: 0;
}

.empty-hint {
  text-align: center;
  padding: 40px 20px;
  color: #999;
  font-size: 14px;
}

/* 响应式 */
@media (max-width: 1200px) {
  .container {
    max-width: 100%;
  }
}

@media (max-width: 768px) {
  .detail-header {
    flex-direction: column;
    gap: 16px;
    align-items: flex-start;
  }

  .header-placeholder {
    display: none;
  }

  .date-title {
    font-size: 20px;
  }
}
</style>

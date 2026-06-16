<script setup lang="ts">
import { ref, defineExpose, onUnmounted } from 'vue';
import { Bell, ThumbsUp, Users, MessageSquare, Share2 } from 'lucide-vue-next';

// 控制通知面板的显示状态
const isVisible = ref(false);

// 显示通知面板
const showNotification = () => {
  isVisible.value = true;
  // 添加点击外部关闭的事件监听
  setTimeout(() => {
    document.addEventListener('click', handleOutsideClick);
  }, 0);
};

// 隐藏通知面板
const hideNotification = () => {
  isVisible.value = false;
  document.removeEventListener('click', handleOutsideClick);
};

// 切换通知面板显示状态
const toggleNotification = () => {
  if (isVisible.value) {
    hideNotification();
  } else {
    showNotification();
  }
};

// 处理点击外部关闭
const handleOutsideClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement;
  const notificationPanel = document.querySelector('.notification-panel');
  const notificationTrigger = document.querySelector('.notification-trigger');

  if (notificationPanel &&
      !notificationPanel.contains(target) &&
      notificationTrigger &&
      !notificationTrigger.contains(target)) {
    hideNotification();
  }
};

// 组件卸载时移除事件监听
onUnmounted(() => {
  document.removeEventListener('click', handleOutsideClick);
});

// 暴露方法给父组件
defineExpose({
  showNotification,
  hideNotification,
  toggleNotification,
  isVisible
});
</script>

<template>
  <div class="notification-wrapper">
    <!-- 通知图标按钮 -->
    <div class="notification-trigger" @click.stop="toggleNotification">
      <Bell class="header-icon" />
    </div>

    <!-- 通知面板 - 仅在isVisible为true时显示 -->
    <div v-if="isVisible" class="notification-panel" @click.stop>
      <div class="notification-content">
        <div class="notification-row">
          <div class="notification-item">
            <div class="icon-bg like">
              <ThumbsUp class="notification-icon" />
            </div>
            <span class="notification-text">赞</span>
          </div>

          <div class="notification-item">
            <div class="icon-bg follow">
              <Users class="notification-icon" />
            </div>
            <span class="notification-text">关注</span>
          </div>

          <div class="notification-item">
            <div class="icon-bg comment">
              <MessageSquare class="notification-icon" />
            </div>
            <span class="notification-text">评论</span>
          </div>

          <div class="notification-item">
            <div class="icon-bg collab">
              <Share2 class="notification-icon" />
            </div>
            <span class="notification-text">协作</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.notification-wrapper {
  position: relative;
}

.notification-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  transition: background-color 0.2s;
}

.notification-trigger:hover {
  background-color: var(--hover-bg, rgba(0, 0, 0, 0.05));
}

.header-icon {
  width: 20px;
  height: 20px;
  color: var(--color-text-secondary);
}

.notification-panel {
  position: absolute;
  top: 45px;
  right: -10px;
  width: 240px;
  background-color: var(--color-bg-primary);
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  z-index: 100;
  animation: fadeIn 0.2s ease;
  overflow: hidden;
  max-height: 90vh;
  max-width: 90vw;
  padding: 4px 0;
}

.notification-panel::before {
  content: '';
  position: absolute;
  top: -10px;
  right: 20px;
  width: 0;
  height: 0;
  border-left: 10px solid transparent;
  border-right: 10px solid transparent;
  border-bottom: 10px solid var(--color-bg-primary);
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.notification-content {
  padding: 16px;
}

.notification-row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.notification-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}

.notification-item:hover .icon-bg {
  transform: translateY(-2px);
}

.icon-bg {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s;
}

.like {
  background-color: rgba(249, 115, 115, 0.1);
  color: #f97373;
}

.follow {
  background-color: rgba(96, 165, 250, 0.1);
  color: #60a5fa;
}

.comment {
  background-color: rgba(139, 92, 246, 0.1);
  color: #8b5cf6;
}

.collab {
  background-color: rgba(52, 211, 153, 0.1);
  color: #34d399;
}

.notification-icon {
  width: 16px;
  height: 16px;
}

.notification-text {
  font-size: 10px;
  color: var(--color-text-primary);
  white-space: nowrap;
}

/* 暗黑模式样式 */
@media (prefers-color-scheme: dark) {
  .notification-panel {
    background-color: var(--color-bg-primary);
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
  }

  .notification-text {
    color: var(--color-text-primary);
  }

  .notification-trigger:hover {
    background-color: var(--hover-bg-dark, rgba(255, 255, 255, 0.05));
  }

  .notification-panel::before {
    border-bottom-color: var(--color-bg-primary);
  }
}
</style>
<template>
  <div class="document-interaction-bar">
    <!-- 文档元信息 -->
    <div class="doc-meta">
      <div class="author-info">
        <img 
          v-if="authorAvatar" 
          :src="authorAvatar" 
          :alt="authorName" 
          class="author-avatar"
        />
        <div v-else class="author-avatar-placeholder">
          <User class="avatar-icon" />
        </div>
        <span class="author-name">{{ authorName || '匿名' }}</span>
      </div>
      <div class="meta-divider">·</div>
      <div class="publish-time">
        <Clock class="meta-icon" />
        <span>{{ formatTime }}</span>
      </div>
      <div class="meta-divider">·</div>
      <div class="view-count">
        <Eye class="meta-icon" />
        <span>{{ viewCount }}</span>
      </div>
    </div>

    <!-- 互动按钮 -->
    <div class="interaction-buttons">
      <!-- 点赞 -->
      <button 
        class="interaction-btn like-btn"
        :class="{ active: isLiked }"
        @click="handleLike"
      >
        <ThumbsUp class="btn-icon" />
        <span class="btn-count" v-if="likeCount > 0">{{ likeCount }}</span>
      </button>

      <!-- 收藏 -->
      <button 
        class="interaction-btn favorite-btn"
        :class="{ active: isFavorited }"
        @click="handleFavorite"
      >
        <Star class="btn-icon" />
      </button>

      <!-- 分享 -->
      <button class="interaction-btn share-btn" @click="handleShare">
        <Share2 class="btn-icon" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { User, Clock, Eye, ThumbsUp, Star, Share2 } from 'lucide-vue-next';

interface Props {
  documentId?: string;
  authorName?: string;
  authorAvatar?: string;
  publishTime?: string | Date;
  viewCount?: number;
  initialLikeCount?: number;
  initialLiked?: boolean;
  initialFavorited?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  authorName: '',
  viewCount: 0,
  initialLikeCount: 0,
  initialLiked: false,
  initialFavorited: false
});

const emit = defineEmits<{
  (e: 'like', liked: boolean): void;
  (e: 'favorite', favorited: boolean): void;
  (e: 'share'): void;
}>();

// 状态
const isLiked = ref(props.initialLiked);
const isFavorited = ref(props.initialFavorited);
const likeCount = ref(props.initialLikeCount);

// 格式化时间
const formatTime = computed(() => {
  if (!props.publishTime) return '未知';
  const date = new Date(props.publishTime);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 7) return `${days}天前`;
  return date.toLocaleDateString('zh-CN');
});

// 处理点赞
const handleLike = () => {
  isLiked.value = !isLiked.value;
  likeCount.value += isLiked.value ? 1 : -1;
  emit('like', isLiked.value);
};

// 处理收藏
const handleFavorite = () => {
  isFavorited.value = !isFavorited.value;
  emit('favorite', isFavorited.value);
};

// 处理分享
const handleShare = () => {
  emit('share');
};
</script>

<style scoped>
.document-interaction-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 0;
  border-top: 1px solid var(--color-border);
  margin-top: 40px;
}

/* 文档元信息 */
.doc-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--color-text-tertiary);
  font-size: 14px;
}

.author-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.author-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  object-fit: cover;
}

.author-avatar-placeholder {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--color-bg-tertiary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-icon {
  width: 16px;
  height: 16px;
  color: var(--color-text-tertiary);
}

.author-name {
  color: var(--color-text-secondary);
  font-weight: 500;
}

.meta-divider {
  color: var(--color-text-quaternary);
}

.publish-time,
.view-count {
  display: flex;
  align-items: center;
  gap: 4px;
}

.meta-icon {
  width: 14px;
  height: 14px;
}

/* 互动按钮 */
.interaction-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
}

.interaction-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border: 1px solid var(--color-border);
  border-radius: 20px;
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 14px;
}

.interaction-btn:hover {
  background: var(--color-bg-secondary);
  border-color: var(--color-text-tertiary);
}

.interaction-btn.active {
  color: var(--color-primary);
  border-color: var(--color-primary);
  background: rgba(var(--color-primary-rgb), 0.1);
}

.like-btn.active .btn-icon {
  fill: currentColor;
}

.favorite-btn.active .btn-icon {
  fill: currentColor;
}

.btn-icon {
  width: 16px;
  height: 16px;
}

.btn-count {
  font-weight: 500;
}
</style>

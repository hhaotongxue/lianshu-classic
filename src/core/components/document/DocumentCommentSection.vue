<template>
  <div class="document-comment-section" ref="commentSectionRef">
    <!-- 点赞区域 -->
    <div class="like-area">
      <button 
        class="like-button"
        :class="{ liked: isLiked }"
        @click="handleLike"
      >
        <ThumbsUp class="like-icon" />
      </button>
      <div class="like-count" v-if="likeCount > 0">{{ likeCount }} 人点赞</div>
      <div class="liker-avatars" v-if="likerAvatars.length > 0">
        <img 
          v-for="(avatar, index) in likerAvatars.slice(0, 5)" 
          :key="index"
          :src="avatar"
          class="liker-avatar"
        />
      </div>
    </div>

    <!-- 评论输入区 -->
    <div class="comment-input-area">
      <div class="user-avatar">
        <img v-if="currentUserAvatar" :src="currentUserAvatar" class="avatar-img" />
        <div v-else class="avatar-placeholder">
          <User class="avatar-icon" />
        </div>
      </div>
      <div class="comment-editor-wrapper">
        <div 
          class="comment-editor"
          contenteditable="true"
          :placeholder="placeholder"
          ref="editorRef"
          @input="handleInput"
          @keydown="handleKeydown"
        ></div>
        <div class="editor-toolbar">
          <div class="toolbar-left">
            <button class="toolbar-btn" title="正文" @click="insertParagraph">
              <Plus class="toolbar-icon" />
              <span>正文</span>
              <ChevronDown class="dropdown-icon" />
            </button>
            <button class="toolbar-btn" title="加粗" @click="toggleBold">
              <Bold class="toolbar-icon" />
            </button>
            <button class="toolbar-btn" title="有序列表" @click="insertOrderedList">
              <ListOrdered class="toolbar-icon" />
              <ChevronDown class="dropdown-icon" />
            </button>
            <button class="toolbar-btn" title="无序列表" @click="insertUnorderedList">
              <List class="toolbar-icon" />
            </button>
            <button class="toolbar-btn" title="链接" @click="insertLink">
              <Link class="toolbar-icon" />
            </button>
            <button class="toolbar-btn" title="表情" @click="toggleEmoji">
              <Smile class="toolbar-icon" />
            </button>
          </div>
          <div class="toolbar-right">
            <span class="submit-hint">⌘ + Enter 提交</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 提交按钮 -->
    <button 
      class="submit-btn"
      :disabled="!hasContent"
      @click="submitComment"
    >
      回复
    </button>

    <!-- 评论列表 -->
    <div class="comments-list" v-if="comments.length > 0">
      <div class="comments-header">
        <span class="comments-count">{{ comments.length }} 条评论</span>
      </div>
      <div 
        v-for="comment in comments" 
        :key="comment.id"
        class="comment-item"
      >
        <div class="comment-avatar">
          <img v-if="comment.authorAvatar" :src="comment.authorAvatar" class="avatar-img" />
          <div v-else class="avatar-placeholder">
            <User class="avatar-icon" />
          </div>
        </div>
        <div class="comment-content">
          <div class="comment-header">
            <span class="comment-author">{{ comment.authorName }}</span>
            <span class="comment-time">{{ formatCommentTime(comment.createdAt) }}</span>
          </div>
          <div class="comment-text" v-html="comment.content"></div>
          <div class="comment-actions">
            <button class="action-btn" @click="replyComment(comment)">
              <MessageSquare class="action-icon" />
              回复
            </button>
            <button 
              class="action-btn"
              :class="{ active: comment.isLiked }"
              @click="likeComment(comment)"
            >
              <ThumbsUp class="action-icon" />
              {{ comment.likeCount > 0 ? comment.likeCount : '' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { 
  User, ThumbsUp, Plus, ChevronDown, Bold, 
  ListOrdered, List, Link, Smile, MessageSquare 
} from 'lucide-vue-next';

interface Comment {
  id: string;
  authorName: string;
  authorAvatar?: string;
  content: string;
  createdAt: string | Date;
  likeCount: number;
  isLiked: boolean;
}

interface Props {
  documentId?: string;
  currentUserAvatar?: string;
  placeholder?: string;
  initialLiked?: boolean;
  initialLikeCount?: number;
  likerAvatars?: string[];
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '写下你的评论...',
  initialLiked: false,
  initialLikeCount: 0,
  likerAvatars: () => []
});

const emit = defineEmits<{
  (e: 'submit', content: string): void;
  (e: 'like', liked: boolean): void;
}>();

// Refs
const commentSectionRef = ref<HTMLElement | null>(null);
const editorRef = ref<HTMLElement | null>(null);

// 状态
const isLiked = ref(props.initialLiked);
const likeCount = ref(props.initialLikeCount);
const commentContent = ref('');
const comments = ref<Comment[]>([]);

// 计算属性
const hasContent = computed(() => commentContent.value.trim().length > 0);

// 方法
const handleInput = (e: Event) => {
  const target = e.target as HTMLElement;
  commentContent.value = target.innerHTML;
};

const handleKeydown = (e: KeyboardEvent) => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
    e.preventDefault();
    submitComment();
  }
};

const handleLike = () => {
  isLiked.value = !isLiked.value;
  likeCount.value += isLiked.value ? 1 : -1;
  emit('like', isLiked.value);
};

const submitComment = () => {
  if (!hasContent.value) return;
  emit('submit', commentContent.value);
  
  // 模拟添加评论
  comments.value.unshift({
    id: Date.now().toString(),
    authorName: '当前用户',
    content: commentContent.value,
    createdAt: new Date(),
    likeCount: 0,
    isLiked: false
  });
  
  // 清空输入
  if (editorRef.value) {
    editorRef.value.innerHTML = '';
  }
  commentContent.value = '';
};

const formatCommentTime = (time: string | Date) => {
  const date = new Date(time);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}小时前`;
  return date.toLocaleDateString('zh-CN');
};

// 工具栏功能（简化实现）
const insertParagraph = () => {};
const toggleBold = () => {
  document.execCommand('bold', false);
};
const insertOrderedList = () => {
  document.execCommand('insertOrderedList', false);
};
const insertUnorderedList = () => {
  document.execCommand('insertUnorderedList', false);
};
const insertLink = () => {
  const url = prompt('请输入链接地址:');
  if (url) {
    document.execCommand('createLink', false, url);
  }
};
const toggleEmoji = () => {
  // TODO: 表情选择器
};
const replyComment = (comment: Comment) => {
  if (editorRef.value) {
    editorRef.value.focus();
    editorRef.value.innerHTML = `@${comment.authorName} `;
    commentContent.value = editorRef.value.innerHTML;
  }
};
const likeComment = (comment: Comment) => {
  comment.isLiked = !comment.isLiked;
  comment.likeCount += comment.isLiked ? 1 : -1;
};

// 暴露方法供外部调用
defineExpose({
  scrollIntoView: () => {
    commentSectionRef.value?.scrollIntoView({ behavior: 'smooth' });
  }
});
</script>

<style scoped>
.document-comment-section {
  padding: 40px 0;
}

/* 点赞区域 */
.like-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 0;
  gap: 12px;
}

.like-button {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  border: 2px solid var(--color-border);
  background: transparent;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.like-button:hover {
  border-color: var(--color-primary);
  background: rgba(var(--color-primary-rgb), 0.05);
}

.like-button.liked {
  border-color: var(--color-primary);
  background: rgba(var(--color-primary-rgb), 0.1);
  color: var(--color-primary);
}

.like-button.liked .like-icon {
  fill: currentColor;
}

.like-icon {
  width: 28px;
  height: 28px;
  color: var(--color-text-tertiary);
}

.like-button.liked .like-icon {
  color: var(--color-primary);
}

.like-count {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.liker-avatars {
  display: flex;
  margin-top: 8px;
}

.liker-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid var(--color-bg-primary);
  margin-left: -8px;
}

.liker-avatar:first-child {
  margin-left: 0;
}

/* 评论输入区 */
.comment-input-area {
  display: flex;
  gap: 12px;
  padding: 20px;
  background: var(--color-bg-secondary);
  border-radius: 12px;
  margin-bottom: 16px;
}

.user-avatar {
  flex-shrink: 0;
}

.avatar-img {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
}

.avatar-placeholder {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--color-bg-tertiary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-icon {
  width: 20px;
  height: 20px;
  color: var(--color-text-tertiary);
}

.comment-editor-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.comment-editor {
  min-height: 80px;
  padding: 12px;
  background: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  outline: none;
  font-size: 14px;
  line-height: 1.6;
  color: var(--color-text-primary);
  resize: none;
}

.comment-editor:empty::before {
  content: attr(placeholder);
  color: var(--color-text-tertiary);
}

.comment-editor:focus {
  border-color: var(--color-primary);
}

.editor-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0;
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: 4px;
}

.toolbar-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.2s;
}

.toolbar-btn:hover {
  background: var(--color-bg-tertiary);
  color: var(--color-text-primary);
}

.toolbar-icon {
  width: 16px;
  height: 16px;
}

.dropdown-icon {
  width: 12px;
  height: 12px;
}

.toolbar-right {
  color: var(--color-text-quaternary);
  font-size: 12px;
}

/* 提交按钮 */
.submit-btn {
  padding: 10px 24px;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.submit-btn:hover:not(:disabled) {
  opacity: 0.9;
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 评论列表 */
.comments-list {
  margin-top: 32px;
}

.comments-header {
  padding-bottom: 16px;
  border-bottom: 1px solid var(--color-border);
  margin-bottom: 16px;
}

.comments-count {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.comment-item {
  display: flex;
  gap: 12px;
  padding: 16px 0;
  border-bottom: 1px solid var(--color-border);
}

.comment-avatar .avatar-img {
  width: 36px;
  height: 36px;
}

.comment-avatar .avatar-placeholder {
  width: 36px;
  height: 36px;
}

.comment-content {
  flex: 1;
}

.comment-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.comment-author {
  font-weight: 500;
  color: var(--color-text-primary);
  font-size: 14px;
}

.comment-time {
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.comment-text {
  font-size: 14px;
  line-height: 1.6;
  color: var(--color-text-secondary);
}

.comment-actions {
  display: flex;
  gap: 16px;
  margin-top: 12px;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border: none;
  background: transparent;
  color: var(--color-text-tertiary);
  font-size: 13px;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
}

.action-btn:hover {
  background: var(--color-bg-secondary);
  color: var(--color-text-secondary);
}

.action-btn.active {
  color: var(--color-primary);
}

.action-icon {
  width: 14px;
  height: 14px;
}
</style>

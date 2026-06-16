<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div v-if="isOpen" class="modal-overlay" @click="close" :class="{ 'dark-theme': isDarkTheme }">

      <!-- Navigation Button: Previous -->
      <button
        class="nav-btn prev-btn"
        @click.stop="prev"
        :disabled="isFirst"
        v-if="!isMobile"
      >
        <ChevronLeft class="nav-icon" />
      </button>

      <!-- Modal Content -->
      <div class="modal-container" @click.stop>

        <!-- Header -->
        <div class="modal-header">
           <div class="header-info">
               <span class="book-category">{{ currentBook?.category }}</span>
               <span class="book-rating">⭐ {{ currentBook?.rating }}</span>
           </div>
           <button class="close-btn" @click="close">
             <X class="close-icon" />
           </button>
        </div>

        <!-- Body -->
        <div class="modal-body">
            <!-- Book Cover -->
            <div class="book-cover" v-if="currentBook?.coverImage">
                <img :src="currentBook.coverImage" :alt="currentBook.title" />
            </div>

            <!-- Book Info -->
            <div class="book-info-section">
              <h2 class="book-title">{{ currentBook?.title }}</h2>
              <p class="book-author">作者：{{ currentBook?.author }}</p>
            </div>

            <!-- Book Description -->
            <div class="book-description">
                <h3>内容简介</h3>
                <p>这是一本深入浅出的技术知识库，适合所有对该领域感兴趣的读者。本书从基础概念入手，逐步深入到高级话题，配合大量实例和案例分析，帮助读者快速掌握核心知识。</p>
                <p>作者结合多年的实战经验，将复杂的理论知识转化为易于理解的内容，让读者能够在实践中不断提升自己的技能水平。无论你是初学者还是有经验的专业人士，都能从本书中获得启发。</p>

                <h3>适合人群</h3>
                <ul>
                  <li>对该领域感兴趣的初学者</li>
                  <li>希望提升专业技能的从业者</li>
                  <li>需要系统学习的技术人员</li>
                  <li>寻求突破的高级工程师</li>
                </ul>

                <h3>核心特色</h3>
                <ul>
                  <li>系统完整的知识体系</li>
                  <li>丰富的实战案例</li>
                  <li>清晰的讲解方式</li>
                  <li>配套的练习题目</li>
                </ul>
            </div>

            <!-- Stats Bar -->
            <div class="interaction-stats">
              <div class="stat-item" title="想读">
                <Heart class="stat-icon" />
                <span>3.2k</span>
              </div>
              <div class="stat-item" title="在读">
                <BookOpen class="stat-icon" />
                <span>1.5k</span>
              </div>
              <div class="stat-item" title="已读">
                <BookMarked class="stat-icon" />
                <span>8.6k</span>
              </div>
              <div class="stat-item" title="笔记">
                <FileText class="stat-icon" />
                <span>428</span>
              </div>
            </div>

            <div class="divider"></div>

            <!-- Reader Comment -->
            <div class="comment-section">
              <div class="top-comment-label">热门书评</div>
              <div class="top-comment">
                 <div class="comment-avatar">R</div>
                 <div class="comment-content">
                    <div class="comment-user">Reader2024</div>
                    <div class="comment-text">本知识库写得非常好！内容深入浅出，从基础到进阶都讲解得很清楚。特别喜欢里面的实战案例，帮助我在项目中解决了很多实际问题。强烈推荐给想要提升的朋友们！</div>
                 </div>
              </div>
            </div>

            <!-- Footer Actions -->
            <div class="action-footer">
               <button class="btn-action btn-primary" @click="handleAddToReading">
                  <Plus class="icon-sm" />
                  <span>加入书架</span>
               </button>
               <button class="btn-action btn-secondary" @click="handleViewDetails">
                  <ExternalLink class="icon-sm" />
                  <span>查看详情</span>
               </button>
            </div>
        </div>
      </div>

      <!-- Navigation Button: Next -->
      <button
        class="nav-btn next-btn"
        @click.stop="next"
        :disabled="isLast"
        v-if="!isMobile"
      >
        <ChevronRight class="nav-icon" />
      </button>

    </div>
  </Transition>
</Teleport>
</template>

<script setup lang="ts">
import { ref, computed, inject, Ref } from 'vue';
import { X, ChevronLeft, ChevronRight, ExternalLink, Heart, BookOpen, BookMarked, FileText, Plus } from 'lucide-vue-next';

// Interfaces
interface BookItem {
  id: number;
  title: string;
  author: string;
  coverImage: string;
  rating: number;
  category: string;
}

// Props
const props = defineProps<{
  isOpen: boolean;
  books: BookItem[];
  currentIndex: number;
}>();

// Emits
const emit = defineEmits(['close', 'update:currentIndex']);

// State
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));
const isMobile = ref(window.innerWidth <= 768);

// Computed
const currentBook = computed(() => {
    if (props.currentIndex >= 0 && props.currentIndex < props.books.length) {
        return props.books[props.currentIndex];
    }
    return null;
});

const isFirst = computed(() => props.currentIndex <= 0);
const isLast = computed(() => props.currentIndex >= props.books.length - 1);

// Methods
const close = () => {
    emit('close');
};

const prev = () => {
    if (!isFirst.value) {
        emit('update:currentIndex', props.currentIndex - 1);
    }
};

const next = () => {
    if (!isLast.value) {
        emit('update:currentIndex', props.currentIndex + 1);
    }
};

const handleAddToReading = () => {
    console.log('加入书架:', currentBook.value?.title);
    // TODO: 实现加入书架功能
};

const handleViewDetails = () => {
    console.log('查看详情:', currentBook.value?.title);
    // TODO: 跳转到知识库详情页
};

// Handle window resize
window.addEventListener('resize', () => {
    isMobile.value = window.innerWidth <= 768;
});

</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background-color: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
}

.modal-container {
  width: 900px;
  max-width: 95%;
  max-height: 85vh;
  background: var(--color-bg-card);
  border-radius: 16px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  border: 1px solid var(--color-border);
}

/* Header */
.modal-header {
    padding: 1.5rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid var(--color-border);
}

.header-info {
    display: flex;
    align-items: center;
    gap: 12px;
}

.book-category {
    padding: 4px 10px;
    border-radius: 4px;
    font-size: 0.75rem;
    font-weight: 600;
    background-color: var(--color-bg-secondary);
    color: var(--color-text-primary);
}

.book-rating {
    color: var(--color-text-secondary);
    font-size: 0.85rem;
    font-weight: 500;
}

.close-btn {
    background: none;
    border: none;
    cursor: pointer;
    color: var(--color-text-secondary);
    padding: 4px;
    border-radius: 50%;
    transition: background 0.2s;
    display: flex;
    align-items: center;
    justify-content: center;
}

.close-btn:hover {
    background-color: var(--color-bg-secondary);
    color: var(--color-text-primary);
}

.close-icon {
    width: 20px;
    height: 20px;
}

/* Body */
.modal-body {
    flex: 1;
    overflow-y: auto;
    padding: 0;
    display: flex;
    flex-direction: column;
}

.book-cover {
    width: 100%;
    height: 300px;
    overflow: hidden;
    flex-shrink: 0;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    display: flex;
    align-items: center;
    justify-content: center;
}

.book-cover img {
    height: 100%;
    width: auto;
    object-fit: cover;
}

.book-info-section {
    padding: 1.5rem 2rem 1rem;
}

.book-title {
    font-size: 1.75rem;
    font-weight: 700;
    color: var(--color-text-primary);
    line-height: 1.3;
    margin: 0 0 0.5rem 0;
}

.book-author {
    font-size: 1rem;
    color: var(--color-text-secondary);
    margin: 0;
}

.book-description {
    padding: 1rem 2rem;
    color: var(--color-text-primary);
    line-height: 1.8;
    font-size: 1rem;
}

.book-description h3 {
    margin: 1.5rem 0 0.75rem;
    font-size: 1.1rem;
    color: var(--color-text-primary);
    font-weight: 600;
}

.book-description p {
    margin-bottom: 1rem;
    color: var(--color-text-secondary);
}

.book-description ul {
    margin: 0.5rem 0 1rem 1.5rem;
    padding: 0;
}

.book-description li {
    margin-bottom: 0.5rem;
    color: var(--color-text-secondary);
}

/* Stats */
.interaction-stats {
  padding: 0 2rem 1.5rem;
  display: flex;
  gap: 24px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--color-text-secondary);
  font-size: 0.9rem;
  cursor: pointer;
  transition: color 0.2s;
}

.stat-item:hover {
  color: var(--color-text-primary);
}

.stat-icon {
  width: 18px;
  height: 18px;
}

.divider {
  height: 1px;
  background-color: var(--color-border);
  margin: 0 2rem 1.5rem;
}

/* Comment */
.comment-section {
  padding: 0 2rem 1rem;
}

.top-comment-label {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--color-text-primary);
    margin-bottom: 12px;
}

.top-comment {
    display: flex;
    gap: 12px;
    background-color: var(--color-bg-secondary);
    padding: 12px;
    border-radius: 8px;
}

.comment-avatar {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background-color: var(--color-bg-tertiary);
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 600;
    color: var(--color-text-secondary);
    flex-shrink: 0;
}

.comment-content {
    flex: 1;
}

.comment-user {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--color-text-primary);
    margin-bottom: 4px;
}

.comment-text {
    font-size: 0.9rem;
    color: var(--color-text-secondary);
    line-height: 1.5;
}

/* Action Footer */
.action-footer {
    padding: 1.5rem 2rem 2rem;
    display: flex;
    gap: 12px;
    justify-content: center;
}

.btn-action {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 24px;
    border-radius: 20px;
    font-size: 0.9rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
    border: none;
}

.btn-primary {
    background-color: var(--color-primary);
    color: white;
}

.btn-primary:hover {
    opacity: 0.9;
    transform: translateY(-1px);
}

.btn-secondary {
    background-color: var(--color-bg-secondary);
    color: var(--color-text-primary);
    border: 1px solid var(--color-border);
}

.btn-secondary:hover {
    background-color: var(--color-bg-tertiary);
}

.icon-sm {
    width: 16px;
    height: 16px;
}

/* Navigation Buttons */
.nav-btn {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background-color: var(--color-bg-card);
    border: 1px solid var(--color-border);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: var(--color-text-primary);
    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
    transition: all 0.2s;
}

.nav-btn:hover:not(:disabled) {
    transform: scale(1.1);
    border-color: var(--color-primary);
}

.nav-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.nav-icon {
    width: 24px;
    height: 24px;
}

/* Transitions */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.3s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-fade-enter-active .modal-container,
.modal-fade-leave-active .modal-container {
    transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.modal-fade-enter-from .modal-container {
    transform: scale(0.95) translateY(10px);
}
.modal-fade-leave-to .modal-container {
    transform: scale(0.95) translateY(10px);
}

/* Responsive */
@media (max-width: 768px) {
  .modal-container {
    width: 100%;
    max-height: 90vh;
  }

  .book-cover {
    height: 240px;
  }

  .book-info-section,
  .book-description,
  .interaction-stats,
  .comment-section,
  .action-footer {
    padding-left: 1.5rem;
    padding-right: 1.5rem;
  }

  .action-footer {
    flex-direction: column;
  }

  .btn-action {
    width: 100%;
    justify-content: center;
  }
}
</style>

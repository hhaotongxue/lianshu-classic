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
           <div class="header-tags">
               <span class="category-tag" :class="`tag-${currentRecommendation?.category}`">
                 {{ currentRecommendation?.worldName }}
               </span>
               <span class="time-tag">{{ currentRecommendation?.timeAgo }}</span>
           </div>
           <button class="close-btn" @click="close">
             <X class="close-icon" />
           </button>
        </div>

        <!-- Body -->
        <div class="modal-body">
            <!-- Hero Image -->
            <div class="hero-image" v-if="currentRecommendation?.coverImage">
                <img :src="currentRecommendation.coverImage" :alt="currentRecommendation.title" />
            </div>

            <!-- Title -->
            <h2 class="article-title">{{ currentRecommendation?.title }}</h2>

            <!-- Content (Full Article) -->
            <div class="article-content">
                <p><strong>(此处为模拟的完整文章内容)</strong></p>
                <p>随着人工智能技术的飞速发展，多模态大模型（Multimodal Large Language Models, MLLMs）正成为科技界的新宠。它们不仅能理解文本，还能处理图像、音频甚至视频数据，展现出惊人的认知能力。</p>
                <h3>技术突破</h3>
                <p>最新的研究表明，通过引入更先进的对齐技术和海量的高质量多模态数据集，模型的理解准确率提升了整整50%。这意味着AI不再是一个“盲人”或“聋子”，它开始真正地“看”世界、“听”世界。</p>
                <p>例如，在医疗诊断领域，新一代模型可以结合医学影像（CT/MRI）和病历文本，给出更精准的辅助诊断建议。在教育领域，它可以根据学生的作业图片和语音提问，提供个性化的辅导。</p>
                <h3>应用前景</h3>
                <p>想象一下，未来的智能助手不再仅仅是手机里的一个图标。它可能是一个能够通过摄像头看懂你冰箱里有什么食材，并为你推荐食谱的厨房帮手；也可能是一个能听懂你演奏的乐曲，并指出节奏问题的音乐老师。</p>
                <p>当然，机遇与挑战并存。数据隐私、算法偏见以及算力消耗等问题依然需要我们去解决。但毫无疑问，我们正站在一个新时代的门槛上。</p>
                <p>这一突破不仅仅是数字的提升，更是机器智能向人类感知方式靠近的一大步。未来，我们将看到更多跨越感知边界的应用诞生。</p>
            </div>

            <!-- Stats Bar -->
            <div class="interaction-stats">
              <div class="stat-item" title="点赞">
                <Heart class="stat-icon" />
                <span>1.2k</span>
              </div>
              <div class="stat-item" title="收藏">
                <Star class="stat-icon" />
                <span>856</span>
              </div>
              <div class="stat-item" title="转发">
                <Share2 class="stat-icon" />
                <span>342</span>
              </div>
               <div class="stat-item" title="评论">
                <MessageSquare class="stat-icon" />
                <span>128</span>
              </div>
            </div>

             <div class="divider"></div>

            <!-- Top Comment Section -->
            <div class="comment-section">
              <div class="top-comment-label">热门评论</div>
              <div class="top-comment">
                 <div class="comment-avatar">U</div>
                 <div class="comment-content">
                    <div class="comment-user">User9527</div>
                    <div class="comment-text">这确实是一个巨大的进步！不过我更关心的是，这种模型在端侧设备上的运行效率如何？如果能离线运行就更完美了。希望看到的后续报道。</div>
                 </div>
              </div>
            </div>
            
            <!-- Foggy Overlay & View Original Button -->
            <div class="foggy-footer">
               <div class="fog-overlay"></div>
               <button class="btn-view-original" @click="viewOriginal">
                  <span>查看原文，查看全部精彩评论</span>
                  <ChevronRight class="icon-sm" />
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
import { X, ChevronLeft, ChevronRight, ExternalLink, Heart, Star, Share2, MessageSquare } from 'lucide-vue-next';

// Interfaces
interface Recommendation {
  id: number;
  worldName: string;
  category: string;
  coverImage: string;
  title: string;
  timeAgo: string;
}

// Props
const props = defineProps<{
  isOpen: boolean;
  recommendations: Recommendation[];
  currentIndex: number;
}>();

// Emits
const emit = defineEmits(['close', 'update:currentIndex']);

// State
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));
const isMobile = ref(window.innerWidth <= 768);

// Computed
const currentRecommendation = computed(() => {
    if (props.currentIndex >= 0 && props.currentIndex < props.recommendations.length) {
        return props.recommendations[props.currentIndex];
    }
    return null;
});

const isFirst = computed(() => props.currentIndex <= 0);
const isLast = computed(() => props.currentIndex >= props.recommendations.length - 1);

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

const viewOriginal = () => {
    // Mock logic for viewing original
    console.log('Viewing original for:', currentRecommendation.value?.title);
    // window.open('...', '_blank');
};

// Handle window resize for specific mobile logic if needed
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
  background-color: rgba(0, 0, 0, 0.5); /* Semi-transparent backdrop */
  backdrop-filter: blur(4px);
  z-index: 2000; /* High z-index */
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
}

.modal-container {
  width: 900px; /* Wider as requested */
  max-width: 95%;
  max-height: 85vh;
  background: var(--color-bg-card); /* Use theme variable */
  border-radius: 16px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
   border: 1px solid var(--color-border); /* Consistent border */
}

/* Footer */
.modal-footer {
    padding: 1rem 1.5rem;
    border-top: 1px solid var(--color-border);
    display: flex;
    justify-content: flex-end;
    background-color: var(--color-bg-card); /* Match card bg */
}

/* Header */
.modal-header {
    padding: 1.5rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid var(--color-border);
}

.header-tags {
    display: flex;
    align-items: center;
    gap: 12px;
}

.category-tag {
    padding: 4px 10px;
    border-radius: 4px;
    font-size: 0.75rem;
    font-weight: 600;
    color: white;
}

/* Reuse tag colors from list */
.tag-ai { background-color: rgba(99, 102, 241, 0.9); }
.tag-tech { background-color: rgba(59, 130, 246, 0.9); }
.tag-health { background-color: rgba(34, 197, 94, 0.9); }
.tag-blockchain { background-color: rgba(168, 85, 247, 0.9); }
.tag-design { background-color: rgba(236, 72, 153, 0.9); }

.time-tag {
    color: #999;
    font-size: 0.85rem;
}

.close-btn {
    background: none;
    border: none;
    cursor: pointer;
    color: #999;
    padding: 4px;
    border-radius: 50%;
    transition: background 0.2s;
    display: flex;
    align-items: center;
    justify-content: center;
}

.close-btn:hover {
    background-color: #f5f5f5;
    color: #333;
}

.close-icon {
    width: 20px;
    height: 20px;
}

/* Body */
.modal-body {
    flex: 1;
    overflow-y: auto; /* Internal scroll */
    padding: 0;
    display: flex;
    flex-direction: column;
}

.hero-image {
    width: 100%;
    height: 240px;
    overflow: hidden;
    flex-shrink: 0;
}

.hero-image img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.article-title {
    padding: 1.5rem 2rem 0.5rem;
    font-size: 1.5rem;
    font-weight: 700;
    color: #333;
    line-height: 1.3;
    margin: 0;
}

.article-content {
    padding: 1rem 2rem 1rem;
    color: #374151;
    line-height: 1.8;
    font-size: 1rem;
    text-align: justify;
}

.article-content h3 {
    margin: 1.5rem 0 0.5rem;
    font-size: 1.1rem;
    color: #111;
}

.article-content p {
    margin-bottom: 1rem;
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
  color: #6b7280;
  font-size: 0.9rem;
  cursor: pointer;
  transition: color 0.2s;
}

.stat-item:hover {
  color: #374151;
}

.stat-icon {
  width: 18px;
  height: 18px;
}

.divider {
  height: 1px;
  background-color: #f3f4f6;
  margin: 0 2rem 1.5rem;
}

/* Top Comment */
.comment-section {
  padding: 0 2rem 1rem;
}

.top-comment-label {
    font-size: 0.85rem;
    font-weight: 600;
    color: #111;
    margin-bottom: 12px;
}

.top-comment {
    display: flex;
    gap: 12px;
    background-color: #f9fafb;
    padding: 12px;
    border-radius: 8px;
}

.comment-avatar {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background-color: #e5e7eb;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 600;
    color: #6b7280;
    flex-shrink: 0;
}

.comment-content {
    flex: 1;
}

.comment-user {
    font-size: 0.85rem;
    font-weight: 600;
    color: #374151;
    margin-bottom: 4px;
}

.comment-text {
    font-size: 0.9rem;
    color: #4b5563;
    line-height: 1.5;
}

/* Foggy Footer */
.foggy-footer {
    position: relative;
    margin-top: auto; /* Push to bottom if content is short */
    background: linear-gradient(to top, var(--color-bg-card) 20%, rgba(var(--color-bg-card-rgb), 0.8) 100%);
    padding: 2rem 2rem 2rem;
    display: flex;
    justify-content: center;
    border-top: 1px solid transparent; /* placeholder */
}

/* Add a visual "fog" or gradient that obscures content if we wanted it OVER current content, 
   but since this is appending, we assume it's the end of the section */
.fog-overlay {
    position: absolute;
    top: -40px;
    left: 0;
    width: 100%;
    height: 40px;
    background: linear-gradient(to bottom, rgba(var(--color-bg-card-rgb), 0), var(--color-bg-card));
    pointer-events: none;
}

.btn-view-original {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 24px;
    background-color: #f3f4f6;
    color: #374151;
    border: 1px solid #e5e7eb;
    border-radius: 20px;
    font-size: 0.9rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
    z-index: 10;
}

.btn-view-original:hover {
    background-color: #e5e7eb;
    color: #111;
}

.icon-sm {
    width: 16px;
    height: 16px;
}

/* Dark Theme Adjustments */
.modal-overlay.dark-theme .article-content {
    color: #d1d5db;
}

.modal-overlay.dark-theme .article-title,
.modal-overlay.dark-theme .article-content h3 {
    color: #f3f4f6;
}

.modal-overlay.dark-theme .divider {
    background-color: #374151;
}

.modal-overlay.dark-theme .top-comment {
    background-color: #2a3441; /* Darker bg for comment */
}

.modal-overlay.dark-theme .comment-user {
    color: #e5e7eb;
}

.modal-overlay.dark-theme .comment-text {
    color: #9ca3af;
}

/* Hardcoded gradient overrides removed - variables now handle it */

.modal-overlay.dark-theme .btn-view-original {
   background-color: #374151;
   border-color: #4b5563;
   color: #d1d5db;
}

.modal-overlay.dark-theme .btn-view-original:hover {
   background-color: #4b5563;
   color: #fff;
}

/* Navigation Buttons */
.nav-btn {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background-color: white;
    border: 1px solid #e5e7eb;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: #666;
    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
    transition: all 0.2s;
}

.nav-btn:hover:not(:disabled) {
    transform: scale(1.1);
    color: #000;
    border-color: #ccc;
}

.nav-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    background-color: #f5f5f5;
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


/* Dark Theme Support */
.modal-overlay.dark-theme .modal-container {
    background: var(--color-bg-card); /* Consistent variable */
    color: var(--color-text-primary);
    border-color: var(--color-border);
}

.modal-overlay.dark-theme .modal-header,
.modal-overlay.dark-theme .modal-footer {
    border-color: var(--color-border);
    background-color: var(--color-bg-card); 
}

.modal-overlay.dark-theme .article-title {
    color: #f3f4f6;
}

.modal-overlay.dark-theme .article-content {
    color: #d1d5db;
}

.modal-overlay.dark-theme .nav-btn {
    background-color: #374151;
    border-color: #4b5563;
    color: #d1d5db;
}

.modal-overlay.dark-theme .nav-btn:hover:not(:disabled) {
    background-color: #4b5563;
    color: white;
}
</style>

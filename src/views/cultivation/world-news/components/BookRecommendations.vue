<template>
  <div class="book-recommendations" :class="{ 'dark-theme': isDarkTheme, 'collapsed': isCollapsed }">
    <div class="recommendations-header">
      <div class="header-left">
        <BookOpen class="header-icon" />
        <div class="header-text">
          <h3>知识库推送</h3>
        </div>
      </div>
      <div class="header-actions">
        <button class="collapse-btn" @click="toggleCollapse" :title="isCollapsed ? '展开' : '收起'">
          <ChevronUp v-if="!isCollapsed" class="collapse-icon" />
          <ChevronDown v-if="isCollapsed" class="collapse-icon" />
        </button>
        <button class="view-all-btn" @click="handleViewAll">
          查看全部
        </button>
      </div>
    </div>

    <div class="recommendations-content" v-show="!isCollapsed">
      <div class="cards-scroll">
        <div
          v-for="(item, index) in bookItems"
          :key="item.id"
          class="book-card"
          @click="handleCardClick(item, index)"
        >
          <div class="card-image">
            <img :src="item.coverImage" :alt="item.title" />
          </div>
          <div class="card-content">
            <h4 class="card-title">{{ item.title }}</h4>
            <p class="card-author">{{ item.author }}</p>
            <div class="card-meta">
              <span class="card-rating">⭐ {{ item.rating }}</span>
              <span class="card-category">{{ item.category }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Book Detail Modal -->
    <BookDetailModal
      :isOpen="showDetailModal"
      :books="bookItems"
      v-model:currentIndex="currentBookIndex"
      @close="closeDetailModal"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, inject, Ref, onMounted } from 'vue';
import { BookOpen, ChevronUp, ChevronDown } from 'lucide-vue-next';
import BookDetailModal from './BookDetailModal.vue';

interface BookItem {
  id: number;
  title: string;
  author: string;
  coverImage: string;
  rating: number;
  category: string;
}

const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));

const isCollapsed = ref(false);
const showDetailModal = ref(false);
const currentBookIndex = ref(0);

// 从本地存储恢复收起状态
onMounted(() => {
  const saved = localStorage.getItem('book-recommendations-collapsed');
  if (saved !== null) {
    isCollapsed.value = saved === 'true';
  }
});

const toggleCollapse = () => {
  isCollapsed.value = !isCollapsed.value;
  localStorage.setItem('book-recommendations-collapsed', isCollapsed.value.toString());
};

// 模拟知识库数据
const bookItems = ref<BookItem[]>([
  {
    id: 1,
    title: '深度学习',
    author: 'Ian Goodfellow',
    coverImage: 'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=400&q=80',
    rating: 4.8,
    category: '人工智能'
  },
  {
    id: 2,
    title: '代码大全',
    author: 'Steve McConnell',
    coverImage: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&q=80',
    rating: 4.9,
    category: '软件工程'
  },
  {
    id: 3,
    title: '认知觉醒',
    author: '周岭',
    coverImage: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&q=80',
    rating: 4.7,
    category: '个人成长'
  },
  {
    id: 4,
    title: '原则',
    author: '瑞·达利欧',
    coverImage: 'https://images.unsplash.com/photo-1589998059171-988d887df646?w=400&q=80',
    rating: 4.6,
    category: '管理'
  },
  {
    id: 5,
    title: '人类简史',
    author: '尤瓦尔·赫拉利',
    coverImage: 'https://images.unsplash.com/photo-1491841573634-28140fc7ced7?w=400&q=80',
    rating: 4.8,
    category: '历史'
  },
  {
    id: 6,
    title: '思考，快与慢',
    author: '丹尼尔·卡尼曼',
    coverImage: 'https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=400&q=80',
    rating: 4.7,
    category: '心理学'
  }
]);

const handleViewAll = () => {
  console.log('查看全部知识库');
  // TODO: 跳转到全部知识库页面
};

const handleCardClick = (item: BookItem, index: number) => {
  currentBookIndex.value = index;
  showDetailModal.value = true;
};

const closeDetailModal = () => {
  showDetailModal.value = false;
};
</script>

<style scoped>
.book-recommendations {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
}

.book-recommendations.collapsed {
  padding-bottom: 1.5rem;
}

.recommendations-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.book-recommendations.collapsed .recommendations-header {
  margin-bottom: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex: 1;
  min-width: 0;
}

.header-icon {
  width: 20px;
  height: 20px;
  color: var(--color-primary);
  flex-shrink: 0;
}

.header-text {
  flex: 1;
  min-width: 0;
}

.header-text h3 {
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.collapse-btn {
  background: none;
  border: none;
  color: var(--color-text-secondary);
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 6px;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.collapse-btn:hover {
  background-color: var(--color-bg-secondary);
  color: var(--color-text-primary);
}

.collapse-icon {
  width: 18px;
  height: 18px;
}

.view-all-btn {
  background: none;
  border: none;
  color: var(--color-primary);
  font-size: 0.875rem;
  cursor: pointer;
  padding: 0.5rem 0.75rem;
  border-radius: 6px;
  transition: all 0.2s ease;
}

.view-all-btn:hover {
  background-color: var(--color-bg-secondary);
}

.recommendations-content {
  position: relative;
  overflow: hidden;
}

.cards-scroll {
  display: flex;
  gap: 1rem;
  overflow-x: auto;
  overflow-y: hidden;
  padding-bottom: 0.5rem;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.cards-scroll::-webkit-scrollbar {
  display: none;
}

/* 右侧渐变遮罩效果 */
.recommendations-content::after {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  width: 80px;
  height: 100%;
  background: linear-gradient(to left, var(--color-bg-primary) 0%, transparent 100%);
  pointer-events: none;
  z-index: 1;
}

.dark-theme .recommendations-content::after {
  background: linear-gradient(to left, var(--color-bg-primary) 0%, transparent 100%);
}

.book-card {
  flex: 0 0 200px;
  background: var(--color-bg-secondary);
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s ease;
  border: 1px solid var(--color-border);
}

.book-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.card-image {
  position: relative;
  width: 100%;
  height: 260px;
  overflow: hidden;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.card-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.book-card:hover .card-image img {
  transform: scale(1.05);
}

.card-content {
  padding: 1rem;
}

.card-title {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0 0 0.5rem 0;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  min-height: 2.45em;
}

.card-author {
  font-size: 0.75rem;
  color: var(--color-text-secondary);
  margin: 0 0 0.75rem 0;
}

.card-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.75rem;
}

.card-rating {
  color: var(--color-text-primary);
  font-weight: 500;
}

.card-category {
  color: var(--color-text-secondary);
  background-color: var(--color-bg-tertiary);
  padding: 0.125rem 0.5rem;
  border-radius: 4px;
}

/* 暗色主题 */
.book-recommendations.dark-theme {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

.dark-theme .book-card {
  background: var(--color-bg-tertiary);
}

.dark-theme .book-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

/* 响应式 */
@media (max-width: 768px) {
  .book-recommendations {
    padding: 1rem;
  }

  .book-card {
    flex: 0 0 180px;
  }

  .card-image {
    height: 240px;
  }
}
</style>

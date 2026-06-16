<template>
  <div class="today-news" :class="{ 'dark-theme': isDarkTheme, 'collapsed': isCollapsed }">
    <div class="news-header">
      <div class="header-left">
        <TrendingUp class="header-icon" />
        <div class="header-text">
          <h3>今日推送 <span class="subtitle">来自你订阅的 {{ worldCount }} 个世界</span></h3>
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

    <div class="news-content" v-show="!isCollapsed">
      <div class="cards-scroll">
        <div
          v-for="(item, index) in newsItems"
          :key="item.id"
          class="news-card"
          @click="handleCardClick(item, index)"
        >
          <div class="card-tag" :class="`tag-${item.category}`">
            {{ item.worldName }}
          </div>
          <div class="card-image">
            <img :src="item.coverImage" :alt="item.title" />
          </div>
          <div class="card-content">
            <h4 class="card-title">{{ item.title }}</h4>
            <span class="card-time">{{ item.timeAgo }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- News Detail Modal -->
    <RecommendationDetailModal
      :isOpen="showDetailModal"
      :recommendations="newsItems"
      v-model:currentIndex="currentNewsIndex"
      @close="closeDetailModal"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, inject, Ref, onMounted } from 'vue';
import { TrendingUp, ChevronUp, ChevronDown } from 'lucide-vue-next';
import RecommendationDetailModal from './RecommendationDetailModal.vue';

interface NewsItem {
  id: number;
  worldName: string;
  category: string;
  coverImage: string;
  title: string;
  timeAgo: string;
}

const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));

const worldCount = ref(6);
const isCollapsed = ref(false);
const showDetailModal = ref(false);
const currentNewsIndex = ref(0);

// 从本地存储恢复收起状态
onMounted(() => {
  const saved = localStorage.getItem('today-news-collapsed');
  if (saved !== null) {
    isCollapsed.value = saved === 'true';
  }
});

const toggleCollapse = () => {
  isCollapsed.value = !isCollapsed.value;
  localStorage.setItem('today-news-collapsed', isCollapsed.value.toString());
};

// 模拟新闻数据
const newsItems = ref<NewsItem[]>([
  {
    id: 1,
    worldName: 'AI世界',
    category: 'ai',
    coverImage: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&q=80',
    title: 'AI领域最新突破：多模态大模型性能提升50%',
    timeAgo: '2小时前'
  },
  {
    id: 2,
    worldName: '科技前沿',
    category: 'tech',
    coverImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=400&q=80',
    title: '量子计算取得重大进展，新算法效率提升10倍',
    timeAgo: '5小时前'
  },
  {
    id: 3,
    worldName: '健康生活',
    category: 'health',
    coverImage: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400&q=80',
    title: 'HIIT训练方法：科学提升健康指数的新方式',
    timeAgo: '8小时前'
  },
  {
    id: 4,
    worldName: '区块链世界',
    category: 'blockchain',
    coverImage: 'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=400&q=80',
    title: 'Web3.0生态系统发展报告：去中心化应用爆发增长',
    timeAgo: '12小时前'
  },
  {
    id: 5,
    worldName: 'AI世界',
    category: 'ai',
    coverImage: 'https://images.unsplash.com/photo-1655720828018-edd2daec9349?w=400&q=80',
    title: '深度学习新技术：自监督学习速度提升',
    timeAgo: '14小时前'
  },
  {
    id: 6,
    worldName: '设计美学',
    category: 'design',
    coverImage: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=400&q=80',
    title: '2025年UI设计趋势：极简主义的回归',
    timeAgo: '16小时前'
  }
]);

const handleViewAll = () => {
  console.log('查看全部新闻');
  // TODO: 跳转到全部新闻页面
};

const handleCardClick = (item: NewsItem, index: number) => {
  currentNewsIndex.value = index;
  showDetailModal.value = true;
};

const closeDetailModal = () => {
  showDetailModal.value = false;
};
</script>

<style scoped>
.today-news {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
}

.today-news.collapsed {
  padding-bottom: 1.5rem;
}

.news-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.today-news.collapsed .news-header {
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
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.subtitle {
  font-size: 0.875rem;
  color: var(--color-text-secondary);
  font-weight: 400;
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

.news-content {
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
.news-content::after {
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

.dark-theme .news-content::after {
  background: linear-gradient(to left, var(--color-bg-primary) 0%, transparent 100%);
}

.news-card {
  flex: 0 0 260px;
  background: var(--color-bg-secondary);
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s ease;
  border: 1px solid var(--color-border);
  position: relative;
}

.news-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.card-tag {
  position: absolute;
  top: 0.75rem;
  left: 0.75rem;
  padding: 0.25rem 0.75rem;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 500;
  z-index: 2;
  backdrop-filter: blur(8px);
}

.tag-ai {
  background-color: rgba(99, 102, 241, 0.9);
  color: white;
}

.tag-tech {
  background-color: rgba(59, 130, 246, 0.9);
  color: white;
}

.tag-health {
  background-color: rgba(34, 197, 94, 0.9);
  color: white;
}

.tag-blockchain {
  background-color: rgba(168, 85, 247, 0.9);
  color: white;
}

.tag-design {
  background-color: rgba(236, 72, 153, 0.9);
  color: white;
}

.card-image {
  position: relative;
  width: 100%;
  height: 140px;
  overflow: hidden;
}

.card-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.news-card:hover .card-image img {
  transform: scale(1.05);
}

.card-content {
  padding: 1rem;
}

.card-title {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-text-primary);
  margin: 0 0 0.5rem 0;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  min-height: 2.8em;
}

.card-time {
  font-size: 0.75rem;
  color: var(--color-text-secondary);
}

/* 暗色主题 */
.today-news.dark-theme {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

.dark-theme .news-card {
  background: var(--color-bg-tertiary);
}

.dark-theme .news-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

/* 响应式 */
@media (max-width: 768px) {
  .today-news {
    padding: 1rem;
  }

  .news-card {
    flex: 0 0 220px;
  }

  .card-image {
    height: 120px;
  }
}
</style>

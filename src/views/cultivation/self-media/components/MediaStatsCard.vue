<script setup lang="ts">
/**
 * 自媒体统计卡片组件
 * 展示总粉丝数、总播放量等，支持展开查看各平台详情
 */
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import {
  Users,
  Eye,
  TrendingUp,
  TrendingDown,
  ChevronDown,
  ChevronUp,
  Settings,
  Plus,
  ThumbsUp,
  ArrowLeftRight,
} from 'lucide-vue-next';
import {
  getLatestStatsAllPlatforms,
  getMediaStatsHistoryList,
  type MediaStatsHistory,
} from '@/core/data/db/media-stats-history-repository';
import { getSelfMediaPlatformByValue } from '@/core/enums';
import RollingNumber from '@/core/components/common/RollingNumber.vue';

const router = useRouter();

// 数据状态
const latestStats = ref<MediaStatsHistory[]>([]);
const weekAgoStats = ref<MediaStatsHistory[]>([]);
const monthAgoStats = ref<MediaStatsHistory[]>([]);
const loading = ref(false);
const isExpanded = ref(false);
const viewMode = ref<'WEEKLY' | 'MONTHLY'>('MONTHLY');

// 计算总粉丝数
const totalFollowers = computed(() => {
  return latestStats.value.reduce((sum, stat) => sum + (stat.followers || 0), 0);
});

// 计算总播放量
const totalViews = computed(() => {
  return latestStats.value.reduce((sum, stat) => sum + (stat.total_views || 0), 0);
});

// 计算总获赞数
const totalLikes = computed(() => {
  return latestStats.value.reduce((sum, stat) => sum + (stat.total_likes || 0), 0);
});

// 获取一周前的日期
const getWeekAgoDate = (): string => {
  const date = new Date();
  date.setDate(date.getDate() - 7);
  return date.toISOString().split('T')[0];
};

// 获取一月前的日期
const getMonthAgoDate = (): string => {
  const date = new Date();
  date.setDate(date.getDate() - 30);
  return date.toISOString().split('T')[0];
};

// 计算本周新增粉丝
const weeklyFollowersGrowth = computed(() => {
  const weekAgoMap = new Map<string, number>();
  weekAgoStats.value.forEach(stat => {
    weekAgoMap.set(stat.platform, stat.followers || 0);
  });

  let growth = 0;
  latestStats.value.forEach(stat => {
    const oldFollowers = weekAgoMap.get(stat.platform) || 0;
    growth += (stat.followers || 0) - oldFollowers;
  });
  return growth;
});

// 计算本周新增播放量
const weeklyViewsGrowth = computed(() => {
  const weekAgoMap = new Map<string, number>();
  weekAgoStats.value.forEach(stat => {
    weekAgoMap.set(stat.platform, stat.total_views || 0);
  });

  let growth = 0;
  latestStats.value.forEach(stat => {
    const oldViews = weekAgoMap.get(stat.platform) || 0;
    growth += (stat.total_views || 0) - oldViews;
  });
  return growth;
});

// 计算本周新增获赞
const weeklyLikesGrowth = computed(() => {
  const weekAgoMap = new Map<string, number>();
  weekAgoStats.value.forEach(stat => {
    weekAgoMap.set(stat.platform, stat.total_likes || 0);
  });

  let growth = 0;
  latestStats.value.forEach(stat => {
    const oldLikes = weekAgoMap.get(stat.platform) || 0;
    growth += (stat.total_likes || 0) - oldLikes;
  });
  return growth;
});

// 计算本月新增粉丝
const monthlyFollowersGrowth = computed(() => {
  const monthAgoMap = new Map<string, number>();
  monthAgoStats.value.forEach(stat => {
    monthAgoMap.set(stat.platform, stat.followers || 0);
  });

  let growth = 0;
  latestStats.value.forEach(stat => {
    const oldFollowers = monthAgoMap.get(stat.platform) || 0;
    growth += (stat.followers || 0) - oldFollowers;
  });
  return growth;
});

// 计算本月新增播放量
const monthlyViewsGrowth = computed(() => {
  const monthAgoMap = new Map<string, number>();
  monthAgoStats.value.forEach(stat => {
    monthAgoMap.set(stat.platform, stat.total_views || 0);
  });

  let growth = 0;
  latestStats.value.forEach(stat => {
    const oldViews = monthAgoMap.get(stat.platform) || 0;
    growth += (stat.total_views || 0) - oldViews;
  });
  return growth;
});

// 计算本月新增获赞
const monthlyLikesGrowth = computed(() => {
  const monthAgoMap = new Map<string, number>();
  monthAgoStats.value.forEach(stat => {
    monthAgoMap.set(stat.platform, stat.total_likes || 0);
  });

  let growth = 0;
  latestStats.value.forEach(stat => {
    const oldLikes = monthAgoMap.get(stat.platform) || 0;
    growth += (stat.total_likes || 0) - oldLikes;
  });
  return growth;
});

// 切换视图模式
const toggleViewMode = () => {
  viewMode.value = viewMode.value === 'WEEKLY' ? 'MONTHLY' : 'WEEKLY';
};

// 各平台详情数据
const platformDetails = computed(() => {
  const weekAgoMap = new Map<string, MediaStatsHistory>();
  weekAgoStats.value.forEach(stat => {
    weekAgoMap.set(stat.platform, stat);
  });

  return latestStats.value.map(stat => {
    const oldStat = weekAgoMap.get(stat.platform);
    const platformInfo = getSelfMediaPlatformByValue(stat.platform);
    return {
      platform: stat.platform,
      platformName: platformInfo?.name || stat.platform,
      followers: stat.followers || 0,
      followersGrowth: (stat.followers || 0) - (oldStat?.followers || 0),
      views: stat.total_views || 0,
      viewsGrowth: (stat.total_views || 0) - (oldStat?.total_views || 0),
      likes: stat.total_likes || 0,
      likesGrowth: (stat.total_likes || 0) - (oldStat?.total_likes || 0),
    };
  }).sort((a, b) => b.followers - a.followers);
});

// 加载数据
const loadData = async () => {
  loading.value = true;
  try {
    // 获取各平台最新统计
    latestStats.value = await getLatestStatsAllPlatforms();

    // 获取一周前的统计数据
    const weekAgoDate = getWeekAgoDate();
    const monthAgoDate = getMonthAgoDate();

    const [weekHistory, monthHistory] = await Promise.all([
      getMediaStatsHistoryList({ startDate: weekAgoDate, endDate: weekAgoDate }),
      getMediaStatsHistoryList({ startDate: monthAgoDate, endDate: monthAgoDate }) // We might want a range or specific date. Using specific date for now to match getWeekAgo logic.
    ]);

    //Process Week Stats
    const weekPlatformMap = new Map<string, MediaStatsHistory>();
    weekHistory.forEach(stat => {
       if (!weekPlatformMap.has(stat.platform) || stat.recorded_time > weekPlatformMap.get(stat.platform)!.recorded_time) {
        weekPlatformMap.set(stat.platform, stat);
      }
    });
    weekAgoStats.value = Array.from(weekPlatformMap.values());

    // Process Month Stats
    const monthPlatformMap = new Map<string, MediaStatsHistory>();
    monthHistory.forEach(stat => {
       if (!monthPlatformMap.has(stat.platform) || stat.recorded_time > monthPlatformMap.get(stat.platform)!.recorded_time) {
        monthPlatformMap.set(stat.platform, stat);
      }
    });
    monthAgoStats.value = Array.from(monthPlatformMap.values());

    // Auto-switch sequence: Month -> Week
    viewMode.value = 'MONTHLY';
    setTimeout(() => {
      viewMode.value = 'WEEKLY';
    }, 2500);

  } catch (error) {
    console.error('加载统计数据失败:', error);
  } finally {
    loading.value = false;
  }
};

// 切换展开状态
const toggleExpand = () => {
  isExpanded.value = !isExpanded.value;
};

// 跳转到设置页面
const goToSettings = () => {
  router.push('/cultivation/self-media/settings');
};

// 格式化数字
const formatNumber = (num: number): string => {
  if (num >= 10000) {
    return (num / 10000).toFixed(1) + 'w';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'k';
  }
  return num.toString();
};

// 格式化增长数字
const formatGrowth = (num: number): string => {
  const prefix = num > 0 ? '+' : '';
  return prefix + formatNumber(Math.abs(num)); // formatNumber accepts absolute value for clean formatting
};

// 滚动数字格式化函数（适配 RollingNumber 组件）
const rollingFormatter = (val: number): string => {
  return formatGrowth(Math.floor(val));
};

onMounted(() => {
  loadData();
});

// 暴露刷新方法
defineExpose({
  refresh: loadData,
});
</script>

<template>
  <div class="stats-card">
    <!-- 卡片头部 -->
    <div class="card-header">
      <h3 class="card-title">自媒体数据</h3>
      <div class="card-actions">
        <button class="stats-action-btn" @click="toggleViewMode" title="切换视图">
          <ArrowLeftRight class="action-icon" />
        </button>
        <button class="stats-action-btn" @click="goToSettings" title="设置">
          <Settings class="action-icon" />
        </button>
      </div>
    </div>

    <!-- 统计数据 -->
    <div class="stats-grid">
      <!-- 总粉丝 -->
      <div class="stat-item">
        <div class="stat-section total">
           <div class="stat-icon followers">
            <Users class="icon" />
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ formatNumber(totalFollowers) }}</div>
            <div class="stat-label">总粉丝</div>
          </div>
        </div>
        <div class="stat-divider"></div>
        <div class="stat-section growth">
          <div class="growth-value" :class="{ positive: (viewMode === 'WEEKLY' ? weeklyFollowersGrowth : monthlyFollowersGrowth) > 0, negative: (viewMode === 'WEEKLY' ? weeklyFollowersGrowth : monthlyFollowersGrowth) < 0 }">
             <RollingNumber 
              :end-val="viewMode === 'WEEKLY' ? weeklyFollowersGrowth : monthlyFollowersGrowth" 
              :formatter="rollingFormatter"
              :duration="1000"
            />
          </div>
          <div class="stat-label">
             <div class="rolling-text-frame">
               <div class="rolling-text-track" :class="{ 'show-month': viewMode === 'MONTHLY' }">
                 <div class="text-char">本</div>
                 <div class="text-char">本</div>
               </div>
             </div>
             <div class="rolling-text-frame">
               <div class="rolling-text-track" :class="{ 'show-month': viewMode === 'MONTHLY' }" style="transition-delay: 50ms">
                 <div class="text-char">周</div>
                 <div class="text-char">月</div>
               </div>
             </div>
             <span>新增</span>
          </div>
        </div>
      </div>

      <!-- 总点赞 -->
      <div class="stat-item">
        <div class="stat-section total">
          <div class="stat-icon likes">
            <ThumbsUp class="icon" />
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ formatNumber(totalLikes) }}</div>
            <div class="stat-label">总获赞</div>
          </div>
        </div>
        <div class="stat-divider"></div>
        <div class="stat-section growth">
           <div class="growth-value" :class="{ positive: (viewMode === 'WEEKLY' ? weeklyLikesGrowth : monthlyLikesGrowth) > 0, negative: (viewMode === 'WEEKLY' ? weeklyLikesGrowth : monthlyLikesGrowth) < 0 }">
               <RollingNumber 
                :end-val="viewMode === 'WEEKLY' ? weeklyLikesGrowth : monthlyLikesGrowth" 
                :formatter="rollingFormatter"
                :duration="1000"
              />
           </div>
           <div class="stat-label">
              <div class="rolling-text-frame">
                 <div class="rolling-text-track" :class="{ 'show-month': viewMode === 'MONTHLY' }">
                   <div class="text-char">本</div>
                   <div class="text-char">本</div>
                 </div>
               </div>
               <div class="rolling-text-frame">
                 <div class="rolling-text-track" :class="{ 'show-month': viewMode === 'MONTHLY' }" style="transition-delay: 50ms">
                   <div class="text-char">周</div>
                   <div class="text-char">月</div>
                 </div>
               </div>
               <span>新增</span>
           </div>
        </div>
      </div>

      <!-- 总浏览 -->
      <div class="stat-item">
         <div class="stat-section total">
          <div class="stat-icon views">
            <Eye class="icon" />
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ formatNumber(totalViews) }}</div>
            <div class="stat-label">总浏览</div>
          </div>
         </div>
         <div class="stat-divider"></div>
         <div class="stat-section growth">
            <div class="growth-value" :class="{ positive: (viewMode === 'WEEKLY' ? weeklyViewsGrowth : monthlyViewsGrowth) > 0, negative: (viewMode === 'WEEKLY' ? weeklyViewsGrowth : monthlyViewsGrowth) < 0 }">
              <RollingNumber 
                :end-val="viewMode === 'WEEKLY' ? weeklyViewsGrowth : monthlyViewsGrowth" 
                :formatter="rollingFormatter"
                :duration="1000"
              />
            </div>
            <div class="stat-label">
                <div class="rolling-text-frame">
                   <div class="rolling-text-track" :class="{ 'show-month': viewMode === 'MONTHLY' }">
                     <div class="text-char">本</div>
                     <div class="text-char">本</div>
                   </div>
                 </div>
               <div class="rolling-text-frame">
                 <div class="rolling-text-track" :class="{ 'show-month': viewMode === 'MONTHLY' }" style="transition-delay: 50ms">
                   <div class="text-char">周</div>
                   <div class="text-char">月</div>
                 </div>
               </div>
               <span>新增</span>
            </div>
         </div>
      </div>
    </div>

    <!-- 展开/收起按钮 -->
    <button class="expand-btn" @click="toggleExpand" v-if="platformDetails.length > 0">
      <component :is="isExpanded ? ChevronUp : ChevronDown" class="expand-icon" />
    </button>

    <!-- 平台详情列表 -->
    <transition name="slide">
      <div v-if="isExpanded" class="platform-details">
        <!-- 表头 -->
        <div class="platform-header">
          <div class="header-name">平台</div>
          <div class="header-stats">
            <div class="header-stat">粉丝</div>
            <div class="header-stat">点赞</div>
            <div class="header-stat">浏览</div>
          </div>
        </div>
        <div
          v-for="detail in platformDetails"
          :key="detail.platform"
          class="platform-item"
        >
          <div class="platform-name">{{ detail.platformName }}</div>
          <div class="platform-stats">
            <!-- 粉丝 -->
            <div class="platform-stat">
              <span class="value">{{ formatNumber(detail.followers) }}</span>
              <span class="growth" :class="{ positive: detail.followersGrowth > 0 }">
                {{ formatGrowth(detail.followersGrowth) }}
              </span>
            </div>
            <!-- 点赞 -->
            <div class="platform-stat">
              <span class="value">{{ formatNumber(detail.likes) }}</span>
              <span class="growth" :class="{ positive: detail.likesGrowth > 0 }">
                {{ formatGrowth(detail.likesGrowth) }}
              </span>
            </div>
            <!-- 浏览 -->
            <div class="platform-stat">
              <span class="value">{{ formatNumber(detail.views) }}</span>
              <span class="growth" :class="{ positive: detail.viewsGrowth > 0 }">
                {{ formatGrowth(detail.viewsGrowth) }}
              </span>
            </div>
          </div>
        </div>

        <!-- 空状态 -->
        <div v-if="platformDetails.length === 0" class="empty-platforms">
          暂无平台数据，请先添加统计快照
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped lang="less">
.stats-card {
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 24px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.card-actions {
  display: flex;
  gap: 8px;
}

.stats-action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  border-radius: 6px;
  cursor: pointer;
  color: var(--color-text-secondary);
  transition: all 0.2s;

  &:hover {
    background: var(--color-bg-hover);
    color: var(--color-text-primary);
  }
}

.action-icon {
  width: 18px;
  height: 18px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

/* New Layout Styles */
.stat-item {
  display: flex;
  align-items: stretch;
  padding: 16px;
  background: var(--color-bg-tertiary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  box-shadow: var(--shadow-sm);
  gap: 0; 
}

.stat-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.stat-section.total {
  flex: 1.4; /* Give more space to the total section (icon + value) */
  flex-direction: row;
  gap: 12px;
  align-items: flex-end; /* 底部对齐 */
}

.stat-section.growth {
  align-items: flex-start;
  justify-content: flex-end; /* 底部对齐 */
  padding-left: 16px;
}

.stat-value {
  font-size: 20px;
  font-weight: 700;
  color: #3b82f6; /* 好看的蓝色 */
  line-height: 1.2;
}

.stat-divider {
  width: 1px;
  background-color: var(--color-border);
  margin: 0 8px;
}

.growth-value {
  font-size: 20px;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 4px;
}

.growth-value.positive {
  color: #10b981;
}

.growth-value.negative {
  color: #ef4444;
}

.growth-icon {
  width: 16px;
  height: 16px;
}

/* Rolling Text Styles */
.rolling-text-frame {
  height: 1.2em; /* Match line-height */
  overflow: hidden;
  display: inline-flex;
  flex-direction: column;
  vertical-align: bottom;
}

.rolling-text-track {
  display: flex;
  flex-direction: column;
  transition: transform 1s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.rolling-text-track.show-month {
  transform: translateY(-1.2em);
}

.rolling-text-track.reverse {
  /* Default state (WEEKLY): show bottom element (index 1) */
  transform: translateY(-1.2em);
}

.rolling-text-track.reverse.show-month {
  /* MONTHLY state: show top element (index 0) */
  transform: translateY(0);
}

.text-char {
  height: 1.2em;
  line-height: 1.2em;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-label {
  font-size: 14px;
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
}



.expand-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  padding: 10px;
  margin-top: 16px;
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  font-size: 13px;
  cursor: pointer;
  border-radius: 6px;
  transition: all 0.2s;

  &:hover {
    background: var(--color-bg-hover);
    color: var(--color-text-primary);
  }

  .expand-icon {
    width: 16px;
    height: 16px;
  }
}

.platform-details {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--color-border);
}

.platform-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  margin-bottom: 8px;
  border-bottom: 1px solid var(--color-border);
}

.header-name {
  font-size: 12px;
  font-weight: 500;
  color: var(--color-text-tertiary);
  min-width: 80px;
}

.header-stats {
  display: flex;
  gap: 24px;
}

.header-stat {
  font-size: 12px;
  font-weight: 500;
  color: var(--color-text-tertiary);
  min-width: 60px;
  text-align: right;
}

.platform-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  background: var(--color-bg-primary);
  border-radius: 8px;
  margin-bottom: 8px;

  &:last-child {
    margin-bottom: 0;
  }
}

.platform-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
  min-width: 80px;
}

.platform-stats {
  display: flex;
  gap: 24px;
}

.platform-stat {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  min-width: 60px;

  .value {
    font-size: 14px;
    font-weight: 600;
    color: var(--color-text-primary);
  }

  .growth {
    font-size: 11px;
    color: var(--color-text-tertiary);

    &.positive {
      color: #10b981;
    }
  }
}

.empty-platforms {
  text-align: center;
  padding: 20px;
  color: var(--color-text-tertiary);
  font-size: 14px;
}

// 展开动画
.slide-enter-active,
.slide-leave-active {
  transition: all 0.3s ease;
  overflow: hidden;
}

.slide-enter-from,
.slide-leave-to {
  opacity: 0;
  max-height: 0;
}

.slide-enter-to,
.slide-leave-from {
  opacity: 1;
  max-height: 500px;
}

// 响应式
@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }

  .platform-stats {
    gap: 16px;
  }

  .platform-stat {
    min-width: 50px;
  }
}
</style>

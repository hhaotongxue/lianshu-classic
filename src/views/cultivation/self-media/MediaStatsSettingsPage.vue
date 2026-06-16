<script setup lang="ts">
/**
 * 自媒体统计设置页面
 * 用于添加/编辑各平台的统计快照
 */
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Edit3,
  Save,
  X,
  Users,
  Eye,
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
} from 'lucide-vue-next';
import {
  getMediaStatsHistoryList,
  insertMediaStatsHistory,
  updateMediaStatsHistory,
  deleteMediaStatsHistory,
  getMediaStatsByPlatformAndDate,
  getLatestStatsAllPlatforms,
  type MediaStatsHistory,
} from '@/core/data/db/media-stats-history-repository';
import {
  SelfMediaPlatform,
  getAllSelfMediaPlatforms,
  getSelfMediaPlatformByValue,
} from '@/core/enums';
import { generateUUIDv7 } from '@/core/utils/uuid';
import { successMessage, errorMessage, warningMessage } from '@/core/utils/messageUtils';
import { confirmDanger } from '@/core/utils/confirmUtils';
import CustomSelect from '@/views/ai/components/CustomSelect.vue';
import CommonDatePicker from '@/core/components/common/CommonDatePicker.vue';

const router = useRouter();

// 数据状态
const statsList = ref<MediaStatsHistory[]>([]);
const latestStatsMap = ref<Map<string, MediaStatsHistory>>(new Map());
const loading = ref(false);

// 表单状态
const showForm = ref(false);
const editingId = ref<string | null>(null);
const formData = ref({
  platform: '',
  followers: 0,
  total_likes: 0,
  total_views: 0,
  total_comments: 0,
  total_shares: 0,
  total_favorites: 0,
  recorded_time: new Date().toISOString().split('T')[0],
});

// 所有平台选项
const platformOptions = computed(() => [
  { label: '请选择平台', value: '' },
  ...getAllSelfMediaPlatforms().map(p => ({ label: p.name, value: p.value })),
]);

// 获取平台名称
const getPlatformName = (platform: string): string => {
  const p = getSelfMediaPlatformByValue(platform);
  return p?.name || platform;
};

// 加载数据
const loadData = async () => {
  loading.value = true;
  try {
    const [historyList, latestStats] = await Promise.all([
      getMediaStatsHistoryList({ limit: 100 }),
      getLatestStatsAllPlatforms(),
    ]);

    statsList.value = historyList;

    // 构建最新统计数据的 Map，方便按平台查询
    latestStatsMap.value = new Map();
    latestStats.forEach(stat => {
      latestStatsMap.value.set(stat.platform, stat);
    });
  } catch (error) {
    console.error('加载统计数据失败:', error);
  } finally {
    loading.value = false;
  }
};

// 返回上一页
const goBack = () => {
  router.back();
};

// 打开新增表单
const openAddForm = () => {
  editingId.value = null;
  formData.value = {
    platform: '',
    followers: 0,
    total_likes: 0,
    total_views: 0,
    total_comments: 0,
    total_shares: 0,
    total_favorites: 0,
    recorded_time: new Date().toISOString().split('T')[0],
  };
  showForm.value = true;
};

// 打开编辑表单
const openEditForm = (stat: MediaStatsHistory) => {
  editingId.value = stat.id;
  formData.value = {
    platform: stat.platform,
    followers: stat.followers,
    total_likes: stat.total_likes,
    total_views: stat.total_views,
    total_comments: stat.total_comments,
    total_shares: stat.total_shares,
    total_favorites: stat.total_favorites,
    recorded_time: stat.recorded_time,
  };
  showForm.value = true;
};

// 关闭表单
const closeForm = () => {
  showForm.value = false;
  editingId.value = null;
};

// 保存表单
const saveForm = async () => {
  if (!formData.value.platform) {
    errorMessage('请选择平台', { zIndex: 10000 });
    return;
  }

  try {
    if (editingId.value) {
      // 更新
      await updateMediaStatsHistory(editingId.value, formData.value);
      successMessage('更新成功', { zIndex: 10000 });
    } else {
      // 检查是否已存在同平台同日期的记录
      const existing = await getMediaStatsByPlatformAndDate(
        formData.value.platform,
        formData.value.recorded_time
      );
      if (existing) {
        const confirmed = await confirmDanger('该平台在此日期已有记录，是否覆盖？', '确认覆盖');
        if (!confirmed) {
          return;
        }
        await updateMediaStatsHistory(existing.id, formData.value);
        successMessage('更新成功', { zIndex: 10000 });
      } else {
        await insertMediaStatsHistory({
          id: generateUUIDv7(),
          ...formData.value,
        });
        successMessage('添加成功', { zIndex: 10000 });
      }
    }

    closeForm();
    await loadData();
  } catch (error) {
    console.error('保存失败:', error);
    errorMessage('保存失败', { zIndex: 10000 });
  }
};

// 删除记录
const handleDelete = async (id: string) => {
  const confirmed = await confirmDanger('确定要删除这条记录吗？', '确认删除');
  if (!confirmed) return;

  try {
    await deleteMediaStatsHistory(id);
    await loadData();
    successMessage('删除成功', { zIndex: 10000 });
  } catch (error) {
    console.error('删除失败:', error);
    errorMessage('删除失败', { zIndex: 10000 });
  }
};

// 格式化数字
const formatNumber = (num: number): string => {
  if (num >= 10000) {
    return (num / 10000).toFixed(1) + 'w';
  }
  return num.toLocaleString();
};

// 格式化日期
const formatDate = (dateStr: string): string => {
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch {
    return dateStr;
  }
};

// 监听平台选择变化，自动填充最新数据
watch(() => formData.value.platform, (newPlatform) => {
  // 只在新增模式下自动填充（编辑模式不自动填充）
  if (!editingId.value && newPlatform) {
    const latestStat = latestStatsMap.value.get(newPlatform);
    if (latestStat) {
      formData.value.followers = latestStat.followers;
      formData.value.total_likes = latestStat.total_likes;
      formData.value.total_views = latestStat.total_views;
      formData.value.total_comments = latestStat.total_comments;
      formData.value.total_shares = latestStat.total_shares;
      formData.value.total_favorites = latestStat.total_favorites;
    }
  }
});

onMounted(() => {
  loadData();
});
</script>

<template>
  <div class="stats-settings-page">
    <!-- 页面头部 -->
    <div class="page-header">
      <button class="back-btn" @click="goBack">
        <ArrowLeft class="back-icon" />
      </button>
      <h1 class="page-title">自媒体统计设置</h1>
      <button class="add-btn" @click="openAddForm">
        <Plus class="add-icon" />
        <span>添加快照</span>
      </button>
    </div>

    <!-- 说明文字 -->
    <div class="page-description">
      在这里记录各平台的粉丝数、播放量等数据，用于追踪自媒体成长轨迹。建议每周记录一次。
    </div>

    <!-- 统计列表 -->
    <div class="stats-list">
      <div v-if="loading" class="loading-state">加载中...</div>

      <div v-else-if="statsList.length === 0" class="empty-state">
        <Users class="empty-icon" />
        <p>暂无统计数据</p>
        <button class="empty-add-btn" @click="openAddForm">添加第一条快照</button>
      </div>

      <div v-else class="stats-table">
        <div class="table-header">
          <div class="col-platform">平台</div>
          <div class="col-date">记录日期</div>
          <div class="col-followers">粉丝</div>
          <div class="col-views">播放量</div>
          <div class="col-likes">获赞</div>
          <div class="col-actions">操作</div>
        </div>

        <div
          v-for="stat in statsList"
          :key="stat.id"
          class="table-row"
        >
          <div class="col-platform">
            <span class="platform-name">{{ getPlatformName(stat.platform) }}</span>
          </div>
          <div class="col-date">{{ formatDate(stat.recorded_time) }}</div>
          <div class="col-followers">{{ formatNumber(stat.followers) }}</div>
          <div class="col-views">{{ formatNumber(stat.total_views) }}</div>
          <div class="col-likes">{{ formatNumber(stat.total_likes) }}</div>
          <div class="col-actions">
            <button class="row-btn edit" @click="openEditForm(stat)" title="编辑">
              <Edit3 class="row-icon" />
            </button>
            <button class="row-btn delete" @click="handleDelete(stat.id)" title="删除">
              <Trash2 class="row-icon" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 添加/编辑表单弹窗 -->
    <div v-if="showForm" class="form-overlay" @click="closeForm">
      <div class="form-modal" @click.stop>
        <div class="form-header">
          <h3>{{ editingId ? '编辑统计快照' : '添加统计快照' }}</h3>
          <button class="close-btn" @click="closeForm">
            <X class="close-icon" />
          </button>
        </div>

        <div class="form-body">
          <!-- 平台选择 -->
          <div class="form-item" :class="{ 'is-disabled': !!editingId }">
            <label>平台 <span class="required">*</span></label>
            <CustomSelect
              v-model="formData.platform"
              :options="platformOptions"
              placeholder="请选择平台"
            />
          </div>

          <!-- 记录日期 -->
          <div class="form-item">
            <label>记录日期 <span class="required">*</span></label>
            <CommonDatePicker v-model="formData.recorded_time" />
          </div>

          <!-- 粉丝数 -->
          <div class="form-item">
            <label>
              <Users class="label-icon" />
              粉丝数
            </label>
            <input type="number" v-model.number="formData.followers" min="0" />
          </div>

          <!-- 播放量 -->
          <div class="form-item">
            <label>
              <Eye class="label-icon" />
              总播放/阅读量
            </label>
            <input type="number" v-model.number="formData.total_views" min="0" />
          </div>

          <!-- 获赞数 -->
          <div class="form-item">
            <label>
              <Heart class="label-icon" />
              总获赞数
            </label>
            <input type="number" v-model.number="formData.total_likes" min="0" />
          </div>

          <!-- 评论数 -->
          <div class="form-item">
            <label>
              <MessageCircle class="label-icon" />
              总评论数
            </label>
            <input type="number" v-model.number="formData.total_comments" min="0" />
          </div>

          <!-- 分享数 -->
          <div class="form-item">
            <label>
              <Share2 class="label-icon" />
              总分享数
            </label>
            <input type="number" v-model.number="formData.total_shares" min="0" />
          </div>

          <!-- 收藏数 -->
          <div class="form-item">
            <label>
              <Bookmark class="label-icon" />
              总收藏数
            </label>
            <input type="number" v-model.number="formData.total_favorites" min="0" />
          </div>
        </div>

        <div class="form-footer">
          <button class="btn-cancel" @click="closeForm">取消</button>
          <button class="btn-save" @click="saveForm">
            <Save class="btn-icon" />
            保存
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.stats-settings-page {
  padding: 24px;
  max-width: 1000px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.back-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: none;
  background: var(--color-bg-secondary);
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-text-secondary);
  transition: all 0.2s;

  &:hover {
    background: var(--color-bg-hover);
    color: var(--color-text-primary);
  }
}

.back-icon {
  width: 20px;
  height: 20px;
}

.page-title {
  flex: 1;
  font-size: 20px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.add-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    opacity: 0.9;
  }

  .add-icon {
    width: 16px;
    height: 16px;
  }
}

.page-description {
  font-size: 14px;
  color: var(--color-text-secondary);
  margin-bottom: 24px;
  line-height: 1.5;
}

.stats-list {
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  overflow: hidden;
}

.loading-state,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: var(--color-text-secondary);
}

.empty-icon {
  width: 48px;
  height: 48px;
  color: var(--color-text-tertiary);
  margin-bottom: 16px;
}

.empty-add-btn {
  margin-top: 16px;
  padding: 8px 20px;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;

  &:hover {
    opacity: 0.9;
  }
}

.stats-table {
  width: 100%;
}

.table-header {
  display: flex;
  padding: 12px 16px;
  background: var(--color-bg-primary);
  border-bottom: 1px solid var(--color-border);
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text-secondary);
  text-transform: uppercase;
}

.table-row {
  display: flex;
  padding: 14px 16px;
  border-bottom: 1px solid var(--color-border);
  align-items: center;
  transition: background 0.2s;

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: var(--color-bg-hover);
  }
}

.col-platform {
  flex: 1.5;
  min-width: 100px;
}

.col-date {
  flex: 1;
  min-width: 100px;
  color: var(--color-text-secondary);
  font-size: 13px;
}

.col-followers,
.col-views,
.col-likes {
  flex: 1;
  min-width: 80px;
  text-align: right;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
}

.col-actions {
  flex: 0.8;
  min-width: 80px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.platform-name {
  font-weight: 500;
  color: var(--color-text-primary);
}

.row-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  border-radius: 4px;
  cursor: pointer;
  color: var(--color-text-tertiary);
  transition: all 0.2s;

  &:hover {
    background: var(--color-bg-secondary);
  }

  &.edit:hover {
    color: var(--color-primary);
  }

  &.delete:hover {
    color: #ef4444;
    background: rgba(239, 68, 68, 0.1);
  }

  .row-icon {
    width: 14px;
    height: 14px;
  }
}

// 表单弹窗
.form-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.form-modal {
  background: var(--color-bg-secondary);
  border-radius: 16px;
  width: 600px;
  max-width: 90%;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
}

.form-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-bg-primary);

  h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--color-text-primary);
  }
}

.close-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  border-radius: 4px;
  cursor: pointer;
  color: var(--color-text-secondary);

  &:hover {
    background: var(--color-bg-hover);
  }

  .close-icon {
    width: 18px;
    height: 18px;
  }
}

.form-body {
  padding: 24px;
  overflow-y: auto;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  background: var(--color-bg-secondary);
}

.form-item {
  display: flex;
  flex-direction: column;
  gap: 6px;

  &:nth-child(1),
  &:nth-child(2) {
    grid-column: span 1;
  }

  &.is-disabled {
    opacity: 0.6;
    pointer-events: none;
  }

  label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 500;
    color: var(--color-text-secondary);

    .required {
      color: #ef4444;
    }

    .label-icon {
      width: 14px;
      height: 14px;
    }
  }

  input {
    padding: 8px 12px;
    min-height: 36px;
    border: 1px solid var(--color-border);
    border-radius: 8px;
    font-size: 14px;
    background: var(--color-bg-primary);
    color: var(--color-text-primary);
    transition: all 0.2s;
    box-shadow: none;

    &:hover {
      border-color: var(--color-primary);
    }

    &:focus {
      outline: none;
      background: var(--color-bg-primary);
      border-color: var(--color-primary);
      box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.1);
    }

    &:disabled {
      background: var(--color-bg-secondary);
      cursor: not-allowed;
      opacity: 0.7;
    }
  }
}

.form-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid var(--color-border);
  background: var(--color-bg-primary);
}

.btn-cancel {
  padding: 8px 16px;
  border: 1px solid var(--color-border);
  background: transparent;
  border-radius: 6px;
  font-size: 14px;
  color: var(--color-text-secondary);
  cursor: pointer;

  &:hover {
    background: var(--color-bg-hover);
  }
}

.btn-save {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;

  &:hover {
    opacity: 0.9;
  }

  .btn-icon {
    width: 14px;
    height: 14px;
  }
}

/* Dark mode support for number inputs */
:global(.dark-theme) .form-item input[type="number"] {
  color-scheme: dark;
}

:global(.dark-theme) .form-item input[type="number"]::-webkit-inner-spin-button,
:global(.dark-theme) .form-item input[type="number"]::-webkit-outer-spin-button {
  cursor: pointer;
  opacity: 1;
}
</style>

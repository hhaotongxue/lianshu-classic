<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { Share2, Plus, Link, Unlink, ExternalLink, X, Search, CheckCircle, Clock, Pencil } from 'lucide-vue-next';
import {
  getSelfMediaAssetsBySource,
  getUnlinkedSelfMediaAssets,
  updateSelfMediaAsset,
  parsePlatformsJson,
  type SelfMediaAsset,
} from '@/core/data/db/self-media-asset-repository';
import {
  getSelfMediaStatusByValue,
  getSelfMediaPlatformByValue,
  getSelfMediaContentTypeByValue,
} from '@/core/enums';
import { useRouter } from 'vue-router';
import { successMessage, errorMessage } from '@/core/utils/messageUtils';
import { confirmDanger } from '@/core/utils/confirmUtils';

const props = defineProps<{
  visible: boolean;
  documentId: string;
  documentTitle: string;
}>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
}>();

const router = useRouter();

// 数据 (一对一：文档只能关联一个自媒体)
const linkedAsset = ref<SelfMediaAsset | null>(null);
const unlinkedAssets = ref<SelfMediaAsset[]>([]);
const loading = ref(false);
const searchKeyword = ref('');
const activeTab = ref<'linked' | 'unlinked'>('linked');

// 是否已关联
const hasLinked = computed(() => !!linkedAsset.value);

// 过滤未关联列表
const filteredUnlinkedAssets = computed(() => {
  if (!searchKeyword.value) return unlinkedAssets.value;
  const keyword = searchKeyword.value.toLowerCase();
  return unlinkedAssets.value.filter(a =>
    (a.title_at_platform || '').toLowerCase().includes(keyword)
  );
});

// 加载数据
const loadData = async () => {
  if (!props.documentId) return;
  loading.value = true;
  try {
    const [linked, unlinked] = await Promise.all([
      getSelfMediaAssetsBySource(props.documentId, 'DOCUMENT'),
      getUnlinkedSelfMediaAssets(),
    ]);
    linkedAsset.value = linked.length > 0 ? linked[0] : null;
    unlinkedAssets.value = unlinked;
    // 默认tab：有关联显示已关联，没有则显示选择关联
    activeTab.value = linkedAsset.value ? 'linked' : 'unlinked';
  } catch (e) {
    console.error('加载自媒体数据失败', e);
  } finally {
    loading.value = false;
  }
};

watch(() => props.visible, (newVal) => {
  if (newVal) {
    searchKeyword.value = '';
    loadData();
  }
});

// 关联一个现有自媒体（一对一，替换关联）
const handleLink = async (asset: SelfMediaAsset) => {
  try {
    // 如果已有关联，先取消旧的
    if (linkedAsset.value) {
      await updateSelfMediaAsset(linkedAsset.value.id, { source_id: '' });
    }
    await updateSelfMediaAsset(asset.id, {
      source_id: props.documentId,
    });
    successMessage('关联成功');
    await loadData();
  } catch (e) {
    console.error('关联失败', e);
    errorMessage('关联失败');
  }
};

// 取消关联
const handleUnlink = async () => {
  if (!linkedAsset.value) return;
  const confirmed = await confirmDanger('确定要取消该自媒体与文档的关联吗？', '取消关联');
  if (!confirmed) return;
  try {
    await updateSelfMediaAsset(linkedAsset.value.id, {
      source_id: '',
    });
    successMessage('已取消关联');
    await loadData();
  } catch (e) {
    console.error('取消关联失败', e);
    errorMessage('取消关联失败');
  }
};

// 新建自媒体：跳转到自媒体页面，打开同款新建弹窗
const handleCreateNew = () => {
  emit('update:visible', false);
  router.push({
    path: '/cultivation/self-media',
    query: {
      action: 'create',
      sourceId: props.documentId,
      sourceTitle: props.documentTitle,
    },
  });
};

// 去编辑自媒体
const handleEdit = () => {
  if (!linkedAsset.value) return;
  emit('update:visible', false);
  router.push({
    path: '/cultivation/self-media',
    query: {
      action: 'edit',
      assetId: linkedAsset.value.id,
    },
  });
};

const handleClose = () => {
  emit('update:visible', false);
};

// 辅助函数
const getStatusName = (status: string): string => {
  const s = getSelfMediaStatusByValue(status);
  return s?.name || status;
};

const getPlatformName = (platformValue: string): string => {
  const platform = getSelfMediaPlatformByValue(platformValue);
  return platform?.name || platformValue;
};

const getContentTypeName = (ct: string): string => {
  const type = getSelfMediaContentTypeByValue(ct);
  return type?.name || ct;
};

const formatTime = (timeStr: string | null): string => {
  if (!timeStr) return '';
  try {
    const date = new Date(timeStr);
    return date.toLocaleDateString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
    });
  } catch {
    return timeStr;
  }
};
</script>

<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div v-if="visible" class="modal-overlay" @click.self="handleClose">
        <Transition name="modal-scale">
          <div v-if="visible" class="self-media-modal">
            <!-- 头部 -->
            <div class="modal-header">
              <div class="header-left">
                <Share2 class="header-icon" />
                <h3>关联自媒体</h3>
              </div>
              <button class="close-btn" @click="handleClose">
                <X :size="18" />
              </button>
            </div>

            <!-- Tab 切换 (已关联在前) -->
            <div class="tab-bar">
              <button
                class="tab-btn"
                :class="{ active: activeTab === 'linked' }"
                @click="activeTab = 'linked'"
              >
                <CheckCircle :size="14" />
                已关联
                <span class="tab-dot" v-if="hasLinked"></span>
              </button>
              <button
                class="tab-btn"
                :class="{ active: activeTab === 'unlinked' }"
                @click="activeTab = 'unlinked'"
              >
                <Link :size="14" />
                选择关联
                <span class="tab-count" v-if="unlinkedAssets.length">{{ unlinkedAssets.length }}</span>
              </button>
            </div>

            <!-- 主体 -->
            <div class="modal-body">
              <!-- 加载中 -->
              <div v-if="loading" class="loading-state">
                <div class="loading-spinner"></div>
                <span>加载中...</span>
              </div>

              <template v-else>
                <!-- Tab: 选择关联 (未关联列表) -->
                <div v-if="activeTab === 'unlinked'" class="tab-content">
                  <!-- 搜索 + 新建 -->
                  <div class="action-bar">
                    <div class="search-box">
                      <Search :size="14" class="search-icon" />
                      <input
                        v-model="searchKeyword"
                        type="text"
                        placeholder="搜索自媒体..."
                        class="search-input"
                      />
                    </div>
                    <button class="btn-create" @click="handleCreateNew">
                      <Plus :size="14" />
                      新建
                    </button>
                  </div>

                  <!-- 未关联列表 -->
                  <div class="asset-list" v-if="filteredUnlinkedAssets.length > 0">
                    <div
                      v-for="asset in filteredUnlinkedAssets"
                      :key="asset.id"
                      class="asset-card"
                    >
                      <div class="asset-main">
                        <div class="asset-title">{{ asset.title_at_platform || '无标题' }}</div>
                        <div class="asset-meta">
                          <span class="meta-status" :class="asset.status.toLowerCase()">
                            {{ getStatusName(asset.status) }}
                          </span>
                          <span v-if="asset.content_type" class="meta-type">
                            {{ getContentTypeName(asset.content_type) }}
                          </span>
                          <span class="meta-time">{{ formatTime(asset.create_time) }}</span>
                        </div>
                        <div class="asset-platforms" v-if="parsePlatformsJson(asset.platforms_json).length > 0">
                          <span
                            v-for="ps in parsePlatformsJson(asset.platforms_json)"
                            :key="ps.platform"
                            class="platform-tag"
                          >
                            {{ getPlatformName(ps.platform) }}
                          </span>
                        </div>
                      </div>
                      <button class="btn-link" @click="handleLink(asset)" title="关联此自媒体">
                        <Link :size="14" />
                        关联
                      </button>
                    </div>
                  </div>

                  <!-- 空状态 -->
                  <div v-else class="empty-state">
                    <Share2 class="empty-icon" />
                    <p class="empty-text">{{ searchKeyword ? '没有找到匹配的自媒体' : '暂无未关联的自媒体' }}</p>
                    <button class="btn-create-empty" @click="handleCreateNew">
                      <Plus :size="14" />
                      新建自媒体
                    </button>
                  </div>
                </div>

                <!-- Tab: 已关联 (一对一，只显示一个) -->
                <div v-if="activeTab === 'linked'" class="tab-content">
                  <div v-if="linkedAsset" class="linked-detail">
                    <div class="asset-card linked">
                      <div class="asset-main">
                        <div class="asset-title">{{ linkedAsset.title_at_platform || '无标题' }}</div>
                        <div class="asset-meta">
                          <span class="meta-status" :class="linkedAsset.status.toLowerCase()">
                            {{ getStatusName(linkedAsset.status) }}
                          </span>
                          <span v-if="linkedAsset.content_type" class="meta-type">
                            {{ getContentTypeName(linkedAsset.content_type) }}
                          </span>
                        </div>
                        <div class="asset-platforms" v-if="parsePlatformsJson(linkedAsset.platforms_json).length > 0">
                          <span
                            v-for="ps in parsePlatformsJson(linkedAsset.platforms_json)"
                            :key="ps.platform"
                            class="platform-tag"
                          >
                            {{ getPlatformName(ps.platform) }}
                          </span>
                        </div>
                      </div>
                      <div class="linked-actions">
                        <button class="btn-unlink btn-edit" @click="handleEdit" title="前往编辑">
                          <Pencil :size="14" />
                        </button>
                        <button class="btn-unlink" @click="handleUnlink" title="取消关联">
                          <Unlink :size="14" />
                        </button>
                      </div>
                    </div>
                  </div>
                  <div v-else class="empty-state">
                    <Share2 class="empty-icon" />
                    <p class="empty-text">当前文档暂未关联自媒体</p>
                    <p class="empty-hint">切换到「选择关联」标签页关联已有自媒体，或直接新建</p>
                    <button class="btn-create-empty" @click="activeTab = 'unlinked'">
                      <Link :size="14" />
                      去选择关联
                    </button>
                  </div>
                </div>
              </template>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="less">
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.self-media-modal {
  background: var(--color-bg-primary);
  border-radius: 16px;
  width: 520px;
  max-width: 90vw;
  height: 500px;
  max-height: 80vh;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.15);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 24px;
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;

  .header-left {
    display: flex;
    align-items: center;
    gap: 8px;

    .header-icon {
      color: var(--color-primary);
      width: 20px;
      height: 20px;
    }

    h3 {
      font-size: 16px;
      font-weight: 600;
      color: var(--color-text-primary);
      margin: 0;
    }
  }
}

.close-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-text-tertiary);
  transition: all 0.2s;

  &:hover {
    background: var(--color-bg-hover);
    color: var(--color-text-primary);
  }
}

/* Tab Bar */
.tab-bar {
  display: flex;
  padding: 0 24px;
  gap: 0;
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.tab-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 12px 16px;
  border: none;
  background: transparent;
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-secondary);
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
  margin-bottom: -1px;

  &:hover {
    color: var(--color-text-primary);
  }

  &.active {
    color: var(--color-primary);
    border-bottom-color: var(--color-primary);
  }

  .tab-count {
    background: var(--color-bg-secondary);
    padding: 1px 7px;
    border-radius: 10px;
    font-size: 11px;
    font-weight: 600;
    color: var(--color-text-tertiary);
  }

  &.active .tab-count {
    background: rgba(240, 128, 128, 0.12);
    color: var(--color-primary);
  }

  .tab-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #10b981;
  }
}

/* 主体 */
.modal-body {
  padding: 16px 24px 24px;
  overflow-y: auto;
  flex: 1;
  min-height: 200px;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 0;
  color: var(--color-text-secondary);
  font-size: 14px;
  gap: 12px;
}

.loading-spinner {
  width: 24px;
  height: 24px;
  border: 2px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

/* 操作栏 */
.action-bar {
  display: flex;
  gap: 10px;
  margin-bottom: 14px;
}

.search-box {
  flex: 1;
  position: relative;

  .search-icon {
    position: absolute;
    left: 10px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--color-text-tertiary);
  }

  .search-input {
    width: 100%;
    padding: 8px 12px 8px 32px;
    border: 1px solid var(--color-border);
    border-radius: 8px;
    background: var(--color-bg-secondary);
    color: var(--color-text-primary);
    font-size: 13px;
    outline: none;
    transition: all 0.2s;

    &:focus {
      border-color: var(--color-primary);
      background: var(--color-bg-primary);
    }

    &::placeholder {
      color: var(--color-text-tertiary);
    }
  }
}

.btn-create {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 14px;
  border: none;
  border-radius: 8px;
  background: var(--color-primary);
  color: white;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;

  &:hover {
    opacity: 0.9;
  }
}

/* 资源列表 */
.asset-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.asset-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  transition: all 0.2s;

  &:hover {
    border-color: var(--color-primary);
    background: var(--color-bg-hover);
  }
}

.asset-main {
  flex: 1;
  min-width: 0;
}

.asset-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
  margin-bottom: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.asset-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}

.meta-status {
  padding: 1px 6px;
  border-radius: 4px;
  font-weight: 500;
  font-size: 11px;

  &.pending {
    color: #f59e0b;
    background: rgba(245, 158, 11, 0.1);
  }
  &.publishing {
    color: var(--color-primary);
    background: rgba(240, 128, 128, 0.1);
  }
  &.published {
    color: #10b981;
    background: rgba(16, 185, 129, 0.1);
  }
}

.meta-type {
  color: var(--color-text-tertiary);
}

.meta-time {
  color: var(--color-text-tertiary);
}

.asset-platforms {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 6px;
}

.platform-tag {
  display: inline-block;
  padding: 1px 8px;
  border-radius: 10px;
  font-size: 11px;
  background: var(--color-bg-primary);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border);
}

.btn-link {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border: 1px solid var(--color-primary);
  border-radius: 6px;
  background: transparent;
  color: var(--color-primary);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
  flex-shrink: 0;

  &:hover {
    background: var(--color-primary);
    color: white;
  }
}

.linked-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.btn-unlink {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--color-text-tertiary);
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.2s;

  &:hover {
    background: rgba(239, 68, 68, 0.1);
    color: #ef4444;
  }
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 0 20px;
  color: var(--color-text-secondary);

  .empty-icon {
    width: 36px;
    height: 36px;
    margin-bottom: 12px;
    color: var(--color-text-tertiary);
  }

  .empty-text {
    font-size: 14px;
    margin: 0 0 4px;
  }

  .empty-hint {
    font-size: 12px;
    color: var(--color-text-tertiary);
    margin: 0;
  }
}

.btn-create-empty {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 16px;
  padding: 8px 16px;
  border: 1px dashed var(--color-border);
  border-radius: 8px;
  background: transparent;
  color: var(--color-primary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: var(--color-primary-bg);
    border-color: var(--color-primary);
  }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.25s ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-scale-enter-active,
.modal-scale-leave-active {
  transition: all 0.25s ease;
}
.modal-scale-enter-from,
.modal-scale-leave-to {
  opacity: 0;
  transform: scale(0.95);
}
</style>

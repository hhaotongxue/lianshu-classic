<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { Share2, ChevronDown, ChevronUp, Check, X } from 'lucide-vue-next';
import {
  getSelfMediaAssetsBySource, insertSelfMediaAsset, updateSelfMediaAsset,
  deleteSelfMediaAsset, parsePlatformsJson,
  type SelfMediaAsset, type PlatformPublishStatus,
} from '@/core/data/db/self-media-asset-repository';
import { getAllSelfMediaPlatforms, getSelfMediaPlatformByValue } from '@/core/enums';
import { getDefaultPlatformsForContentType } from '@/core/utils/selfMediaConfig';
import { generateUUIDv7 } from '@/core/utils/uuid';
import { successMessage, errorMessage } from '@/core/utils/messageUtils';
import { confirmDanger } from '@/core/utils/confirmUtils';

const props = defineProps<{ documentId: string; documentTitle?: string; embedded?: boolean; }>();
const emit = defineEmits<{ (e: 'updated'): void; }>();

const selfMediaAsset = ref<SelfMediaAsset | null>(null);
const loading = ref(false);
const isExpanded = ref(false);
const platformStatuses = ref<PlatformPublishStatus[]>([]);

const platformOptions = computed(() => getAllSelfMediaPlatforms());
const isAddedToSelfMedia = computed(() => !!selfMediaAsset.value);
const selectedPlatforms = computed(() => platformStatuses.value.map(p => p.platform));
const publishProgress = computed(() => {
  if (platformStatuses.value.length === 0) return { published: 0, total: 0 };
  return { published: platformStatuses.value.filter(p => p.published).length, total: platformStatuses.value.length };
});

const loadData = async () => {
  if (!props.documentId) return;
  loading.value = true;
  try {
    const assets = await getSelfMediaAssetsBySource(props.documentId, 'DOCUMENT');
    if (assets.length > 0) {
      selfMediaAsset.value = assets[0];
      platformStatuses.value = parsePlatformsJson(assets[0].platforms_json);
      isExpanded.value = true;
    } else {
      selfMediaAsset.value = null;
      platformStatuses.value = [];
    }
  } catch (error) { console.error('加载自媒体数据失败:', error); }
  finally { loading.value = false; }
};

const togglePlatform = (v: string) => {
  const i = platformStatuses.value.findIndex(p => p.platform === v);
  if (i >= 0) platformStatuses.value.splice(i, 1);
  else platformStatuses.value.push({ platform: v, published: false });
};

const togglePublished = (v: string) => {
  const p = platformStatuses.value.find(x => x.platform === v);
  if (p) { p.published = !p.published; }
};

const addToSelfMedia = async () => {
  if (platformStatuses.value.length === 0) { alert('请至少选择一个分发平台'); return; }
  try {
    await insertSelfMediaAsset({ id: generateUUIDv7(), source_id: props.documentId, source_type: 'DOCUMENT', platforms: platformStatuses.value, title_at_platform: props.documentTitle || '' });
    await loadData(); emit('updated');
    successMessage('添加成功', { zIndex: 10000 });
  } catch (e) { console.error('添加自媒体失败:', e); errorMessage('添加失败', { zIndex: 10000 }); }
};

const updateSelfMedia = async () => {
  if (!selfMediaAsset.value) return;
  try {
    await updateSelfMediaAsset(selfMediaAsset.value.id, { platforms: platformStatuses.value, title_at_platform: props.documentTitle || '' });
    const assets = await getSelfMediaAssetsBySource(props.documentId, 'DOCUMENT');
    if (assets.length > 0) selfMediaAsset.value = assets[0];
    emit('updated');
    successMessage('保存成功', { zIndex: 10000 });
  } catch (e) { console.error('更新自媒体失败:', e); errorMessage('保存失败', { zIndex: 10000 }); }
};

const removeFromSelfMedia = async () => {
  if (!selfMediaAsset.value) return;
  const confirmed = await confirmDanger('移除后将不再跟踪此文档在各平台的发布状态，确定要移除吗？', '确认移除');
  if (!confirmed) return;
  try { await deleteSelfMediaAsset(selfMediaAsset.value.id); selfMediaAsset.value = null; platformStatuses.value = []; isExpanded.value = false; emit('updated'); successMessage('已移除', { zIndex: 10000 }); }
  catch (e) { console.error('移除自媒体失败:', e); errorMessage('移除失败', { zIndex: 10000 }); }
};

const getPlatformName = (v: string) => getSelfMediaPlatformByValue(v)?.name || v;

watch(() => props.documentId, () => loadData(), { immediate: true });
onMounted(() => loadData());
</script>

<template>
  <!-- 嵌入模式 -->
  <div v-if="props.embedded" class="embedded-settings">
    <div class="embedded-content">
      <!-- 平台选择 -->
      <div class="form-item">
        <label>添加平台</label>
        <div class="platform-selector">
          <button v-for="platform in platformOptions" :key="platform.value" class="platform-option" :class="{ active: selectedPlatforms.includes(platform.value) }" @click="togglePlatform(platform.value)">{{ platform.name }}</button>
        </div>
      </div>

      <!-- 发布状态勾选 -->
      <div class="form-item" v-if="platformStatuses.length > 0">
        <label>发布状态</label>
        <div class="platform-status-list">
          <div v-for="ps in platformStatuses" :key="ps.platform" class="platform-status-item" :class="{ published: ps.published }" @click="togglePublished(ps.platform)">
            <div class="publish-checkbox" :class="{ checked: ps.published }">
              <Check v-if="ps.published" class="check-icon" />
            </div>
            <span class="platform-name" :class="{ published: ps.published }">{{ getPlatformName(ps.platform) }}</span>
            <span v-if="ps.published" class="published-tag">已发布</span>
          </div>
        </div>
      </div>
    </div>

    <div class="embedded-actions">
      <template v-if="isAddedToSelfMedia">
        <button class="btn-remove" @click="removeFromSelfMedia"><X class="btn-icon" />移除</button>
        <button class="btn-save" @click="updateSelfMedia"><Check class="btn-icon" />保存</button>
      </template>
      <template v-else>
        <button class="btn-add" @click="addToSelfMedia" :disabled="platformStatuses.length === 0"><Share2 class="btn-icon" />加入自媒体</button>
      </template>
    </div>
  </div>

  <!-- 非嵌入模式 -->
  <div v-else class="self-media-settings">
    <div class="settings-header" @click="isExpanded = !isExpanded">
      <div class="header-left">
        <Share2 class="header-icon" />
        <span class="header-title">自媒体分发</span>
        <span v-if="isAddedToSelfMedia" class="added-badge">{{ publishProgress.published }}/{{ publishProgress.total }} 已发布</span>
      </div>
      <component :is="isExpanded ? ChevronUp : ChevronDown" class="expand-icon" />
    </div>
    <div v-if="isExpanded" class="settings-body">
      <div class="form-item">
        <label>添加平台</label>
        <div class="platform-selector">
          <button v-for="platform in platformOptions" :key="platform.value" class="platform-option" :class="{ active: selectedPlatforms.includes(platform.value) }" @click="togglePlatform(platform.value)">{{ platform.name }}</button>
        </div>
      </div>
      <div class="form-item" v-if="platformStatuses.length > 0">
        <label>发布状态</label>
        <div class="platform-status-list">
          <div v-for="ps in platformStatuses" :key="ps.platform" class="platform-status-item" :class="{ published: ps.published }" @click="togglePublished(ps.platform)">
            <div class="publish-checkbox" :class="{ checked: ps.published }">
              <Check v-if="ps.published" class="check-icon" />
            </div>
            <span class="platform-name" :class="{ published: ps.published }">{{ getPlatformName(ps.platform) }}</span>
            <span v-if="ps.published" class="published-tag">已发布</span>
          </div>
        </div>
      </div>
      <div class="form-actions">
        <template v-if="isAddedToSelfMedia">
          <button class="btn-remove" @click="removeFromSelfMedia"><X class="btn-icon" />移除</button>
          <button class="btn-save" @click="updateSelfMedia"><Check class="btn-icon" />保存</button>
        </template>
        <template v-else>
          <button class="btn-add" @click="addToSelfMedia" :disabled="platformStatuses.length === 0"><Share2 class="btn-icon" />加入自媒体</button>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
// 嵌入模式样式
.embedded-settings {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.embedded-content {
  flex: 1;
  overflow-y: auto;
}

.embedded-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  padding-top: 16px;
  margin-top: 16px;
  border-top: 1px solid var(--color-border);
  flex-shrink: 0;
}

// 原始折叠模式样式
.self-media-settings { background: var(--color-bg-secondary); border: 1px solid var(--color-border); border-radius: 8px; overflow: hidden; }
.settings-header { display: flex; align-items: center; justify-content: space-between; padding: 12px 14px; cursor: pointer; transition: background 0.2s; &:hover { background: var(--color-bg-hover); } }
.header-left { display: flex; align-items: center; gap: 8px; }
.header-icon { width: 16px; height: 16px; color: var(--color-primary); }
.header-title { font-size: 13px; font-weight: 600; color: var(--color-text-primary); }
.added-badge { font-size: 11px; padding: 2px 6px; background: rgba(16, 185, 129, 0.1); color: #10b981; border-radius: 4px; }
.expand-icon { width: 16px; height: 16px; color: var(--color-text-tertiary); }
.settings-body { padding: 0 14px 14px; border-top: 1px solid var(--color-border); }

// 通用表单样式
.form-item { margin-top: 14px; label { display: block; font-size: 13px; font-weight: 500; color: var(--color-text-secondary); margin-bottom: 8px; } }
.platform-selector { display: flex; flex-wrap: wrap; gap: 6px; }
.platform-option { padding: 6px 12px; border: 1px solid var(--color-border); border-radius: 6px; background: var(--color-bg-primary); font-size: 13px; color: var(--color-text-secondary); cursor: pointer; transition: all 0.2s; &:hover { border-color: var(--color-text-tertiary); } &.active { border-color: #10b981; background: rgba(16, 185, 129, 0.1); color: #10b981; } }

// 平台发布状态列表
.platform-status-list { display: flex; flex-direction: column; gap: 8px; }
.platform-status-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover { border-color: var(--color-text-tertiary); }
  &.published { border-color: rgba(16, 185, 129, 0.3); background: rgba(16, 185, 129, 0.04); }
}
.publish-checkbox { width: 18px; height: 18px; border: 2px solid var(--color-border); border-radius: 4px; background: var(--color-bg-primary); cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s; flex-shrink: 0; &:hover { border-color: #10b981; } &.checked { background: #10b981; border-color: #10b981; } .check-icon { width: 12px; height: 12px; color: white; } }
.platform-name { font-size: 13px; font-weight: 500; color: var(--color-text-primary); flex: 1; &.published { color: #10b981; } }
.published-tag { font-size: 11px; color: #10b981; padding: 2px 6px; background: rgba(16, 185, 129, 0.1); border-radius: 4px; }

.form-actions { display: flex; gap: 8px; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--color-border); }

// 按钮样式
.btn-add, .btn-save { display: flex; align-items: center; gap: 6px; padding: 8px 14px; background: var(--color-primary); color: white; border: none; border-radius: 6px; font-size: 13px; font-weight: 500; cursor: pointer; transition: opacity 0.2s; &:hover:not(:disabled) { opacity: 0.9; } &:disabled { opacity: 0.5; cursor: not-allowed; } .btn-icon { width: 14px; height: 14px; } }
.btn-remove { display: flex; align-items: center; gap: 6px; padding: 8px 14px; background: transparent; color: var(--color-text-secondary); border: 1px solid var(--color-border); border-radius: 6px; font-size: 13px; cursor: pointer; transition: all 0.2s; &:hover { border-color: #ef4444; color: #ef4444; background: rgba(239, 68, 68, 0.05); } .btn-icon { width: 14px; height: 14px; } }
</style>

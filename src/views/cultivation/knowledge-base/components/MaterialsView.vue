<template>
  <div
    class="materials-view"
    @dragover.prevent="onDragOver"
    @dragleave.prevent="onDragLeave"
    @drop.prevent="onDrop"
  >
    <!-- 拖拽遮罩 -->
    <div v-if="isDragging" class="drag-overlay">
      <div class="drag-hint">
        <Upload :size="32" />
        <span>松开鼠标上传文件</span>
      </div>
    </div>

    <!-- 主内容区 -->
    <div class="materials-main">
      <!-- 顶部操作栏 -->
      <div class="materials-toolbar">
        <!-- 左侧：上传操作 -->
        <div class="toolbar-left">
          <button class="upload-btn" @click="handleClickUpload">
            <Upload :size="16" />
            <span>上传素材</span>
          </button>
          <span class="toolbar-hint">支持粘贴 / 拖拽 / 点击上传</span>
        </div>
      </div>

      <!-- 加载状态 -->
      <div v-if="loading" class="materials-loading">
        <div class="spinner"></div>
        <span>加载中...</span>
      </div>

      <!-- 素材内容 -->
      <div v-else class="materials-content">
        <!-- 空状态 -->
        <div v-if="!materials.length" class="materials-empty">
          <Flower :size="48" class="empty-icon" />
          <p>暂无素材</p>
          <p class="empty-sub">点击上传或直接粘贴/拖拽文件到此处</p>
        </div>

        <!-- 素材网格 -->
        <div v-else class="image-grid">
          <template v-for="(item, index) in materials" :key="item.path">
            <!-- 插入位置指示线 -->
            <div v-if="draggingIndex !== null && insertIndex === index" class="drop-indicator"></div>

            <div
              class="image-item"
              :class="{ 'is-selected': selectedItemPaths.includes(item.path), 'is-dragging': draggingIndex === index }"
              :style="getItemStyle(item)"
              draggable="true"
              @click="selectItem($event, item, index)"
              @dblclick="previewItem(item)"
              @dragstart="onDragStart($event, index)"
              @dragover.prevent="onDragOverItem($event, index)"
              @dragend="onDragEnd"
              @drop.prevent="onDropItem"
            >
              <img
                v-if="item.type === 'images'"
                :src="item.url"
                :alt="item.name"
                loading="lazy"
                @load="onImageLoad($event, item)"
              />
              <video
                v-else-if="item.type === 'videos'"
                :src="item.url"
                preload="metadata"
                muted
                loop
                class="grid-video"
                @loadedmetadata="onVideoLoad($event, item)"
                @mouseenter="playVideo"
                @mouseleave="pauseVideo"
              />
              <div v-else class="grid-file">
                <img
                  v-if="thumbnailMap[item.path]"
                  :src="thumbnailMap[item.path]"
                  class="grid-thumbnail"
                  loading="lazy"
                />
                <FileIcon v-else :size="32" />
              </div>

              <!-- 视频格式标签 -->
              <div v-if="item.type === 'videos'" class="video-format-badge">
                {{ getFileExtension(item.name).toUpperCase() }}
              </div>

              <div class="item-overlay">
                <span class="item-name">{{ item.name }}</span>
              </div>
            </div>
          </template>
          <!-- 末尾插入指示线 -->
          <div v-if="draggingIndex !== null && insertIndex === materials.length" class="drop-indicator"></div>
        </div>
      </div>
    </div>

    <!-- 右侧固定侧边栏 -->
    <div class="materials-sidebar">
      <!-- 选中素材时显示详情 -->
      <template v-if="selectedItem">
        <div class="sidebar-header">
          <span class="sidebar-title">素材详情</span>
        </div>

        <!-- 预览区 -->
        <div class="sidebar-preview">
          <img
            v-if="selectedItem.type === 'images'"
            :src="selectedItem.url"
            :alt="selectedItem.name"
            class="sidebar-preview-img"
          />
          <video
            v-else-if="selectedItem.type === 'videos'"
            :src="selectedItem.url"
            controls
            preload="metadata"
            class="sidebar-preview-video"
            @mouseenter="playVideo"
            @mouseleave="pauseVideo"
          />
          <div v-else class="sidebar-preview-file">
            <FileIcon :size="48" />
          </div>
        </div>

        <!-- 信息区 -->
        <div class="sidebar-info">
          <div class="info-row">
            <span class="info-label">文件名</span>
            <div class="filename-edit">
              <input
                v-model="editingFileName"
                class="filename-input"
                @blur="saveFileName"
                @keyup.enter="saveFileName"
              />
              <span class="filename-ext">.{{ fileExtension }}</span>
            </div>
          </div>
          <div class="info-row">
            <span class="info-label">类型</span>
            <span class="info-value">{{ selectedItem.type === 'images' ? '图片' : selectedItem.type === 'videos' ? '视频' : '附件' }}</span>
          </div>
          <div v-if="selectedItem.size" class="info-row">
            <span class="info-label">大小</span>
            <span class="info-value">{{ formatSize(selectedItem.size) }}</span>
          </div>
          <div v-if="selectedItemDimensions" class="info-row">
            <span class="info-label">尺寸</span>
            <span class="info-value">{{ selectedItemDimensions.width }} × {{ selectedItemDimensions.height }}</span>
          </div>
          <div v-if="selectedItem.createdAt" class="info-row">
            <span class="info-label">时间</span>
            <span class="info-value">{{ formatTime(selectedItem.createdAt) }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">路径</span>
            <span class="info-value info-path">{{ selectedItem.path }}</span>
          </div>

          <!-- 标签行 -->
          <div class="info-row">
            <span class="info-label">标签</span>
            <div class="info-value info-tags">
              <TagInput
                :model-value="selectedItemTags"
                :module-types="['MATERIAL']"
                @update:model-value="handleTagsUpdate"
                @add="handleAddTag"
                @remove="handleRemoveTag"
              />
            </div>
          </div>
        </div>

        <!-- 操作区 -->
        <div class="sidebar-actions">
          <button class="sidebar-btn" :class="{ 'btn-success': copyFeedback }" @click="copyResource(selectedItem)">
            <Check v-if="copyFeedback" :size="14" />
            <Copy v-else :size="14" />
            <span>{{ copyFeedback ? '复制成功!' : '复制文件' }}</span>
          </button>
          <button v-if="props.sourceType === 'MATERIAL'" class="sidebar-btn" @click="openFolderPicker('copy')">
            <FolderInput :size="14" />
            <span>复制到文件夹</span>
          </button>
          <button v-if="props.sourceType === 'MATERIAL'" class="sidebar-btn" @click="openFolderPicker('move')">
            <FolderOutput :size="14" />
            <span>移动到文件夹</span>
          </button>
          <button
            v-if="selectedItem && selectedItem.type === 'images'"
            class="sidebar-btn sidebar-btn-compress"
            @click="openCompressDialog"
          >
            <Minimize2 :size="14" />
            <span>压缩图片</span>
          </button>
          <button class="sidebar-btn sidebar-btn-danger" @click="confirmDelete(selectedItem)">
            <Trash2 :size="14" />
            <span>删除</span>
          </button>
        </div>
      </template>

      <!-- 未选中时显示知识库统计 -->
      <template v-else>
        <div class="sidebar-header">
          <span class="sidebar-title">素材统计</span>
        </div>

        <div v-if="materialsDir" class="sidebar-folder-bar">
          <FolderOpen :size="14" class="folder-icon" />
          <span class="folder-path" :title="materialsDir" @click="openFolder">{{ materialsDir }}</span>
          <button class="folder-action-btn" :class="{ 'copy-success': copyPathFeedback }" @click.stop="copyFolderPath" :title="copyPathFeedback ? '已复制' : '复制路径'">
            <Check v-if="copyPathFeedback" :size="12" />
            <Copy v-else :size="12" />
          </button>
        </div>

        <div class="sidebar-stats">
          <div class="stat-list-item">
            <div class="stat-list-left">
              <ImageIcon :size="16" class="stat-list-icon" />
              <span class="stat-list-label">图片</span>
            </div>
            <span class="stat-list-value">{{ stats.imageCount }}</span>
          </div>

          <div class="stat-list-item">
            <div class="stat-list-left">
              <Film :size="16" class="stat-list-icon" />
              <span class="stat-list-label">视频</span>
            </div>
            <span class="stat-list-value">{{ stats.videoCount }}</span>
          </div>

          <div class="stat-list-item">
            <div class="stat-list-left">
              <FileIcon :size="16" class="stat-list-icon" />
              <span class="stat-list-label">附件</span>
            </div>
            <span class="stat-list-value">{{ stats.attachmentCount }}</span>
          </div>

          <div class="stat-hero-group">
            <div class="hero-stat">
              <span class="hero-label">总文件数</span>
              <span class="hero-value">{{ stats.totalCount }}</span>
            </div>
            <div class="hero-stat">
              <span class="hero-label">占用空间</span>
              <span class="hero-value">{{ formatSize(stats.totalSize) }}</span>
            </div>
          </div>
        </div>

        <div class="sidebar-description">
          <p class="description-text">点击素材查看详细信息，双击放大预览。鼠标悬停视频自动播放。</p>
        </div>
      </template>
    </div>

    <!-- 放大预览 Modal -->
    <div v-if="previewingItem" class="preview-overlay" @click="previewingItem = null">
      <div class="preview-container" @click.stop>
        <img
          v-if="previewingItem.type === 'images'"
          :src="previewingItem.url"
          :alt="previewingItem.name"
        />
        <video
          v-else-if="previewingItem.type === 'videos'"
          :src="previewingItem.url"
          controls
          autoplay
        />
        <button class="preview-close" @click="previewingItem = null">
          <X :size="20" />
        </button>
      </div>
    </div>

    <!-- 压缩图片弹窗 -->
    <div v-if="compressDialog.visible" class="ref-warning-overlay" @click="closeCompressDialog">
      <div class="compress-dialog" @click.stop>
        <div class="compress-dialog-header">
          <Minimize2 :size="18" style="color: var(--color-primary)" />
          <span class="compress-dialog-title">压缩图片</span>
        </div>

        <!-- 原始信息 -->
        <div class="compress-original-info">
          <span class="compress-info-label">原始大小</span>
          <span class="compress-info-value">{{ formatSize(selectedItem?.size || 0) }}</span>
        </div>

        <!-- 质量预设 -->
        <div class="compress-presets">
          <button
            v-for="preset in compressPresets"
            :key="preset.value"
            class="compress-preset-btn"
            :class="{
              active: compressDialog.quality === preset.value,
              'is-bigger': compressDialog.estimatedSizes[preset.value] >= (selectedItem?.size || 0) && !compressDialog.estimating
            }"
            @click="compressDialog.quality = preset.value"
          >
            <div class="preset-left">
              <span class="preset-name">{{ preset.label }}</span>
              <span class="preset-desc">{{ preset.shortDesc }}</span>
            </div>
            <div class="preset-right">
              <!-- 预估中 -->
              <span v-if="compressDialog.estimating" class="preset-size-loading">
                <span class="size-dot"></span>
                <span class="size-dot"></span>
                <span class="size-dot"></span>
              </span>
              <!-- 压缩后变大 -->
              <span
                v-else-if="compressDialog.estimatedSizes[preset.value] !== undefined && compressDialog.estimatedSizes[preset.value] >= (selectedItem?.size || 0)"
                class="preset-size-warn"
              >不建议</span>
              <!-- 正常显示 -->
              <template v-else-if="compressDialog.estimatedSizes[preset.value] !== undefined">
                <span class="preset-size">≈ {{ formatSize(compressDialog.estimatedSizes[preset.value]) }}</span>
                <span class="preset-save">省 {{ Math.round((1 - compressDialog.estimatedSizes[preset.value] / (selectedItem?.size || 1)) * 100) }}%</span>
              </template>
            </div>
          </button>
        </div>

        <!-- 输出格式说明 -->
        <div class="compress-format-tip">
          <span>输出格式：JPEG（高兼容性）· 另存为新文件</span>
        </div>

        <!-- 操作按钮 -->
        <div class="compress-dialog-actions">
          <button class="ref-warning-btn ref-warning-btn-cancel" :disabled="compressDialog.processing" @click="closeCompressDialog">取消</button>
          <button
            class="ref-warning-btn ref-warning-btn-primary compress-confirm-btn"
            :disabled="compressDialog.processing"
            @click="doCompress"
          >
            <span v-if="compressDialog.processing" class="compress-loading-dot"></span>
            {{ compressDialog.processing ? '压缩中...' : '开始压缩' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 引用警告弹窗 -->
    <div v-if="refWarning.visible" class="ref-warning-overlay" @click="refWarning.visible = false">
      <div class="ref-warning-dialog" @click.stop>
        <div class="ref-warning-header">
          <AlertTriangle :size="20" class="ref-warning-icon" />
          <span class="ref-warning-title">该素材正在被引用</span>
        </div>
        <div class="ref-warning-body">
          <p class="ref-warning-desc">删除后，以下位置引用的内容将变为裂图/失效：</p>
          <ul class="ref-warning-list">
            <li
              v-for="doc in refWarning.docRefs"
              :key="doc.id"
              class="ref-warning-item ref-warning-item-link"
              @click="navigateToDocument(doc.id)"
            >
              <FileIcon :size="14" class="ref-item-icon" />
              <span class="ref-item-title">{{ doc.title }}</span>
              <span class="ref-item-tag">文档引用</span>
              <ExternalLink :size="12" class="ref-item-link-icon" />
            </li>
            <li v-if="refWarning.kbCoverRef" class="ref-warning-item ref-warning-item-link" @click="navigateToKnowledgeBase">
              <ImageIcon :size="14" class="ref-item-icon" />
              <span class="ref-item-title">知识库封面</span>
              <span class="ref-item-tag">封面图片</span>
              <ExternalLink :size="12" class="ref-item-link-icon" />
            </li>
          </ul>
        </div>
        <div class="ref-warning-actions">
          <button class="ref-warning-btn ref-warning-btn-cancel" @click="refWarning.visible = false">取消</button>
          <button class="ref-warning-btn ref-warning-btn-danger" @click="forceDelete">仍然删除</button>
        </div>
      </div>
    </div>

    <!-- 文件夹选择弹窗（复制到/移动到） -->
    <div v-if="folderPicker.visible" class="ref-warning-overlay" @click="folderPicker.visible = false">
      <div class="fp-dialog" @click.stop>
        <!-- 标题栏 -->
        <div class="fp-header">
          <div class="fp-header-left">
            <FolderInput v-if="folderPicker.mode === 'copy'" :size="20" style="color: var(--color-primary)" />
            <FolderOutput v-else :size="20" style="color: var(--color-primary)" />
            <div>
              <div class="fp-title">{{ folderPicker.mode === 'copy' ? '复制到' : '移动到' }}</div>
              <div class="fp-subtitle">选择目标位置</div>
            </div>
          </div>
          <button class="fp-close-btn" @click="folderPicker.visible = false"><X :size="16" /></button>
        </div>

        <!-- Tabs -->
        <div class="fp-tabs">
          <button class="fp-tab" :class="{ active: folderPicker.activeTab === 'default' }" @click="switchFpTab('default')">
            <Folder :size="13" />
            <span>默认素材库</span>
          </button>
          <button class="fp-tab" :class="{ active: folderPicker.activeTab === 'flash' }" @click="switchFpTab('flash')">
            <Zap :size="13" />
            <span>闪念</span>
          </button>
          <button class="fp-tab" :class="{ active: folderPicker.activeTab === 'kb' }" @click="switchFpTab('kb')">
            <BookOpen :size="13" />
            <span>知识库</span>
          </button>
        </div>

        <!-- Tab 内容区 -->
        <div class="fp-body">
          <!-- 默认素材库 tab -->
          <template v-if="folderPicker.activeTab === 'default'">
            <div v-if="folderPicker.loading" class="fp-loading">
              <div class="spinner"></div>
              <span>加载中...</span>
            </div>
            <div v-else-if="folderPicker.flatNodes.length === 0" class="fp-empty">
              <Folder :size="36" style="opacity:0.3" />
              <span>暂无分类</span>
            </div>
            <div v-else class="fp-folder-list">
              <div
                v-for="node in folderPicker.flatNodes"
                :key="node.path"
                class="fp-folder-item"
                :class="{ selected: folderPicker.selectedPath === node.path, disabled: node.path === props.dirPath }"
                :style="{ paddingLeft: (14 + node.depth * 20) + 'px' }"
                @click="node.path !== props.dirPath && (folderPicker.selectedPath = node.path)"
              >
                <component :is="node.depth === 0 ? Folder : FolderOpen" :size="14" class="fp-item-icon" />
                <span class="fp-item-name">{{ node.name }}</span>
                <span v-if="node.path === props.dirPath" class="fp-badge fp-badge-current">当前</span>
                <Check v-else-if="folderPicker.selectedPath === node.path" :size="14" class="fp-item-check" />
              </div>
            </div>
          </template>

          <!-- 闪念 tab -->
          <template v-else-if="folderPicker.activeTab === 'flash'">
            <div class="fp-flash-panel">
              <div
                class="fp-flash-item"
                :class="{ selected: folderPicker.selectedPath === folderPicker.flashPath }"
                @click="folderPicker.selectedPath = folderPicker.flashPath"
              >
                <Zap :size="16" class="fp-flash-icon" />
                <div class="fp-flash-info">
                  <span class="fp-flash-name">闪念素材库</span>
                  <span class="fp-flash-desc">所有闪念共享的素材文件夹</span>
                </div>
                <Check v-if="folderPicker.selectedPath === folderPicker.flashPath" :size="15" class="fp-item-check" />
              </div>
            </div>
          </template>

          <!-- 知识库 tab -->
          <template v-else-if="folderPicker.activeTab === 'kb'">
            <div class="fp-kb-layout">
              <!-- 左：知识库列表 -->
              <div class="fp-kb-left">
                <div class="fp-kb-search-wrap">
                  <svg class="fp-kb-search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
                  <input v-model="folderPicker.kbSearch" class="fp-kb-search-input" placeholder="搜索知识库..." />
                </div>
                <div class="fp-pane-sub-title">选择目标知识库</div>
                <div v-if="folderPicker.loading" class="fp-loading-sm">
                  <div class="spinner" style="width:18px;height:18px;border-width:2px"></div>
                </div>
                <div v-else-if="folderPicker.kbList.length === 0" class="fp-empty-sm">暂无知识库</div>
                <div v-else class="fp-kb-cards">
                  <div
                    v-for="kb in folderPicker.kbListFiltered"
                    :key="kb.id"
                    class="fp-kb-card"
                    :class="{ active: folderPicker.selectedKbId === kb.id }"
                    @click="selectFpKb(kb)"
                  >
                    <div class="fp-kb-card-icon">
                      <BookOpen :size="20" />
                    </div>
                    <div class="fp-kb-card-info">
                      <span class="fp-kb-card-name">{{ kb.name }}</span>
                      <span v-if="kb.description" class="fp-kb-card-desc">{{ kb.description }}</span>
                    </div>
                    <Check v-if="folderPicker.selectedKbId === kb.id" :size="15" class="fp-kb-card-check" />
                  </div>
                </div>
              </div>

              <!-- 右：文档层级树 -->
              <div class="fp-kb-right">
                <template v-if="folderPicker.selectedKbId">
                  <div class="fp-right-title">选择位置（可选）</div>
                  <div class="fp-right-hint">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink:0"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                    <span>不选择则放在根级别目录</span>
                  </div>
                  <div v-if="folderPicker.loadingDocs" class="fp-loading-sm">
                    <div class="spinner" style="width:18px;height:18px;border-width:2px"></div>
                  </div>
                  <div v-else-if="folderPicker.docTreeFlat.length === 0" class="fp-empty-sm">该知识库暂无文档</div>
                  <div v-else class="fp-doc-scroll">
                    <div
                      v-for="node in folderPicker.docTreeFlat"
                      :key="node.id"
                      class="fp-doc-tree-item"
                      :class="{ selected: folderPicker.selectedDocId === node.id }"
                      :style="{ paddingLeft: (16 + node.depth * 20) + 'px' }"
                      @click="selectFpDoc(node)"
                    >
                      <button
                        v-if="node.hasChildren"
                        class="fp-tree-expand-btn"
                        @click.stop="toggleFpDocExpand(node)"
                      >
                        <ChevronRight :size="16" class="fp-tree-arrow-icon" :class="{ expanded: folderPicker.expandedDocIds.includes(node.id) }" />
                      </button>
                      <span v-else class="fp-tree-dot"></span>
                      <FileIcon :size="13" class="fp-item-icon" />
                      <span class="fp-doc-name">{{ node.title || '未命名文档' }}</span>
                      <Check v-if="folderPicker.selectedDocId === node.id" :size="14" class="fp-item-check" />
                    </div>
                  </div>
                </template>
                <template v-else>
                  <div class="fp-empty">
                    <BookOpen :size="36" style="opacity:0.25" />
                    <span>请先选择一个知识库</span>
                  </div>
                </template>
              </div>
            </div>
          </template>
        </div>

        <!-- 底部操作区 -->
        <div class="fp-footer">
          <span class="fp-footer-hint" v-if="folderPicker.selectedPath">已选：{{ folderPicker.selectedPathLabel }}</span>
          <span v-else></span>
          <div class="fp-footer-actions">
            <button class="ref-warning-btn ref-warning-btn-cancel" @click="folderPicker.visible = false">取消</button>
            <button
              class="ref-warning-btn ref-warning-btn-primary"
              :disabled="!folderPicker.selectedPath || folderPicker.processing"
              @click="executeFolderAction"
            >
              {{ folderPicker.processing ? '处理中...' : (folderPicker.mode === 'copy' ? '复制' : '移动') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { Upload, Trash2, X, Copy, Check, Folder, FolderOpen, FolderInput, FolderOutput, ExternalLink, Image as ImageIcon, File as FileIcon, Film, AlertTriangle, Flower, Minimize2, Zap, BookOpen, ChevronRight } from 'lucide-vue-next';
import { open } from '@tauri-apps/plugin-dialog';
import { readFile, writeFile, exists } from '@tauri-apps/plugin-fs';
import { Command } from '@tauri-apps/plugin-shell';
import { tempDir, join } from '@tauri-apps/api/path';
import { convertFileSrc } from '@tauri-apps/api/core';
import { saveMaterialFile, listMaterials, listMaterialsRecursive, deleteMaterial, saveMaterialsOrder, checkMaterialReferences } from '@/core/workspace/materials-storage';
import { listCategories, listSubCategories } from '@/core/workspace/materials-category';
import TagInput from '@/core/components/common/TagInput.vue';
import { getTagList, saveTag, addRelationTag, removeRelationTag, getRelationTags } from '@/core/data/db/tag-repository';
import { getMaterialFileById, getMaterialFilesByTagId, getMaterialFileByPath, saveMaterialFile as saveMaterialFileToDb } from '@/core/data/db/material-file-repository';
import { infoMessage } from '@/core/utils/messageUtils';

const IMAGE_ROW_HEIGHT = 120;
const IMAGE_MAX_WIDTH = 300; // 图片最大宽度限制

const props = defineProps({
  dirPath: { type: String, default: '' },
  tagId: { type: String, default: '' },
  knowledgeBaseId: { type: String, default: '' },
  sourceType: { type: String, default: '' }
});

const router = useRouter();

// 引用警告弹窗状态
const refWarning = reactive({
  visible: false,
  item: null,
  docRefs: [],
  kbCoverRef: false,
  checking: false,
});

// 跳转到引用了该素材的文档
const navigateToDocument = (docId) => {
  refWarning.visible = false;
  router.push(`/cultivation/knowledge-base/${props.knowledgeBaseId}?documentId=${docId}`);
};

// 跳转到知识库首页
const navigateToKnowledgeBase = () => {
  refWarning.visible = false;
  router.push(`/cultivation/knowledge-base/${props.knowledgeBaseId}`);
};

const loading = ref(false);
const isDragging = ref(false);
const selectedItem = ref(null);
const selectedItemPaths = ref([]);
const lastSelectedIndex = ref(-1);
const selectedItemTags = ref([]);
const selectedItemDbId = ref(''); // material_file 表的 id，用于标签关联
const availableTags = ref([]);
const previewingItem = ref(null);
const materials = ref([]);
const materialsDir = ref('');
const editingFileName = ref('');
const draggingIndex = ref(null);
const insertIndex = ref(null);
const copyFeedback = ref(false);
const copyPathFeedback = ref(false);

// 生成一个1x1透明图片用于原生拖拽反馈
let transparentIconPath = '';
const getTransparentIcon = async () => {
  if (transparentIconPath) return transparentIconPath;
  try {
    const tDir = await tempDir();
    const p = await join(tDir, 'lianshu_drag_ghost.png');
    // 1x1 透明 PNG base64
    const res = await fetch("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=");
    const buffer = await res.arrayBuffer();
    await writeFile(p, new Uint8Array(buffer));
    transparentIconPath = p;
    return transparentIconPath;
  } catch (e) {
    console.error('生成透明图标失败:', e);
    return '';
  }
};

// 媒体尺寸缓存 path -> { width, height }
const mediaDimensions = reactive({});

// 统计信息
const stats = computed(() => {
  const imageCount = materials.value.filter(m => m.type === 'images').length;
  const videoCount = materials.value.filter(m => m.type === 'videos').length;
  const attachmentCount = materials.value.filter(m => m.type === 'attachments').length;
  const totalCount = materials.value.length;
  const totalSize = materials.value.reduce((sum, m) => sum + (m.size || 0), 0);

  return { imageCount, videoCount, attachmentCount, totalCount, totalSize };
});

// 当前选中素材的尺寸
const selectedItemDimensions = computed(() => {
  if (!selectedItem.value) return null;
  return mediaDimensions[selectedItem.value.path] || null;
});

// 文件扩展名
const fileExtension = computed(() => {
  if (!selectedItem.value) return '';
  const parts = selectedItem.value.name.split('.');
  return parts.length > 1 ? parts.pop() : '';
});

// 不含扩展名的文件名
const fileNameWithoutExt = computed(() => {
  if (!selectedItem.value) return '';
  const parts = selectedItem.value.name.split('.');
  if (parts.length > 1) {
    parts.pop();
    return parts.join('.');
  }
  return selectedItem.value.name;
});

// 获取文件扩展名（用于显示格式标签）
const getFileExtension = (filename) => {
  const parts = filename.split('.');
  return parts.length > 1 ? parts.pop() : '';
};

// 图片加载完成后记录尺寸
const onImageLoad = (e, item) => {
  const img = e.target;
  if (img.naturalWidth && img.naturalHeight) {
    mediaDimensions[item.path] = { width: img.naturalWidth, height: img.naturalHeight };
  }
};

// 视频元数据加载后记录尺寸并跳到预览帧
const onVideoLoad = (e, item) => {
  const video = e.target;
  if (video.videoWidth && video.videoHeight) {
    mediaDimensions[item.path] = { width: video.videoWidth, height: video.videoHeight };
  }
  // 跳到 0.5 秒处显示预览帧，避免黑屏
  video.currentTime = 0.5;
};

// 根据媒体比例计算 item 样式（固定高度，宽度按比例，超宽截断）
const getItemStyle = (item) => {
  const dims = mediaDimensions[item.path];
  if (dims) {
    const width = Math.min(
      Math.round(IMAGE_ROW_HEIGHT * (dims.width / dims.height)),
      IMAGE_MAX_WIDTH
    );
    return { width: `${width}px`, height: `${IMAGE_ROW_HEIGHT}px` };
  }
  return { width: `${IMAGE_ROW_HEIGHT}px`, height: `${IMAGE_ROW_HEIGHT}px` };
};

// 选中素材（打开侧边栏）
const selectItem = async (e, item, index) => {
  if (e.shiftKey && lastSelectedIndex.value !== -1) {
    const start = Math.min(lastSelectedIndex.value, index);
    const end = Math.max(lastSelectedIndex.value, index);
    
    if (!e.ctrlKey && !e.metaKey) {
      selectedItemPaths.value = [];
    }
    
    for (let i = start; i <= end; i++) {
      const mat = materials.value[i];
      if (mat && !selectedItemPaths.value.includes(mat.path)) {
         selectedItemPaths.value.push(mat.path);
      }
    }
    selectedItem.value = item;
    editingFileName.value = fileNameWithoutExt.value;
    await loadItemTags(item);
  } else if (e.ctrlKey || e.metaKey) {
    const pathIdx = selectedItemPaths.value.indexOf(item.path);
    if (pathIdx !== -1) {
      selectedItemPaths.value.splice(pathIdx, 1);
      if (selectedItem.value?.path === item.path) {
        selectedItem.value = null;
        selectedItemTags.value = [];
        selectedItemDbId.value = '';
        editingFileName.value = '';
      }
    } else {
      selectedItemPaths.value.push(item.path);
      selectedItem.value = item;
      editingFileName.value = fileNameWithoutExt.value;
      await loadItemTags(item);
    }
    lastSelectedIndex.value = index;
  } else {
    if (selectedItemPaths.value.length === 1 && selectedItemPaths.value.includes(item.path)) {
      selectedItemPaths.value = [];
      selectedItem.value = null;
      selectedItemTags.value = [];
      selectedItemDbId.value = '';
      editingFileName.value = '';
      lastSelectedIndex.value = -1;
    } else {
      selectedItemPaths.value = [item.path];
      selectedItem.value = item;
      editingFileName.value = fileNameWithoutExt.value;
      await loadItemTags(item);
      lastSelectedIndex.value = index;
    }
  }
};

// 保存文件名
const saveFileName = async () => {
  if (!selectedItem.value || !editingFileName.value.trim()) {
    editingFileName.value = fileNameWithoutExt.value;
    return;
  }

  const newName = editingFileName.value.trim();
  if (newName === fileNameWithoutExt.value) return;

  const ext = fileExtension.value;
  const newFullName = ext ? `${newName}.${ext}` : newName;
  const oldPath = selectedItem.value.path;
  const dirPath = oldPath.substring(0, oldPath.lastIndexOf('/'));
  const newPath = `${dirPath}/${Date.now()}_${newFullName}`;

  try {
    // 使用 Tauri 的 fs API 重命名文件
    const { rename } = await import('@tauri-apps/plugin-fs');
    await rename(oldPath, newPath);

    // 更新本地数据
    const item = materials.value.find(m => m.path === oldPath);
    if (item) {
      item.name = newFullName;
      item.path = newPath;
      const { convertFileSrc } = await import('@tauri-apps/api/core');
      item.url = convertFileSrc(newPath);
    }

    const pathIdx = selectedItemPaths.value.indexOf(oldPath);
    if (pathIdx !== -1) {
      selectedItemPaths.value[pathIdx] = newPath;
    }

    selectedItem.value = item;
  } catch (e) {
    console.error('重命名失败:', e);
    editingFileName.value = fileNameWithoutExt.value;
  }
};

// 双击放大预览
const previewItem = (item) => {
  if (item.type === 'images' || item.type === 'videos') {
    previewingItem.value = item;
  }
};

// 视频悬停播放
const playVideo = (e) => {
  const video = e.target;
  video.play().catch(() => {});
};

// 视频移开暂停
const pauseVideo = (e) => {
  const video = e.target;
  video.pause();
  video.currentTime = 0.5; // 回到预览帧
};

// 加载素材列表
const loadMaterials = async () => {
  loading.value = true;
  try {
    if (props.tagId) {
      // 按标签加载，传入 sourceType 过滤
      const materialFiles = await getMaterialFilesByTagId(props.tagId, props.sourceType || undefined);
      materials.value = materialFiles.map(mf => ({
        id: mf.id,
        name: mf.file_name,
        path: mf.file_path,
        url: convertFileSrc(mf.file_path),
        type: mf.file_type,
        size: mf.file_size || 0,
        createdAt: new Date(mf.create_time).getTime()
      }));
      materialsDir.value = '';
    } else if (props.dirPath) {
      // 按目录加载
      materialsDir.value = props.dirPath;
      // 知识库级别视图使用递归扫描（包含各文档子目录中的文件）
      // 文档级别视图只扫描当前目录
      if (props.knowledgeBaseId) {
        materials.value = await listMaterialsRecursive(props.dirPath);
      } else {
        materials.value = await listMaterials(props.dirPath);
      }
    }
  } catch (e) {
    console.error('加载素材失败:', e);
  } finally {
    loading.value = false;
    // 异步生成文件缩略图（不阻塞渲染）
    generateThumbnails();
  }
};

// ---- 文件缩略图生成（macOS Quick Look） ----
const thumbnailMap = reactive({});
let thumbnailCacheDir = '';

const generateThumbnails = async () => {
  const fileMaterials = materials.value.filter(m => m.type === 'attachments');
  if (fileMaterials.length === 0) return;

  try {
    // 初始化缓存目录
    if (!thumbnailCacheDir) {
      const tmp = await tempDir();
      thumbnailCacheDir = await join(tmp, 'lianshu-thumbnails');
      const { mkdir, exists } = await import('@tauri-apps/plugin-fs');
      if (!(await exists(thumbnailCacheDir))) {
        await mkdir(thumbnailCacheDir, { recursive: true });
      }
    }

    const { exists } = await import('@tauri-apps/plugin-fs');

    // 逐个生成缩略图（避免 qlmanage 并发冲突）
    for (const item of fileMaterials) {
      if (thumbnailMap[item.path]) continue;

      try {
        const fileName = item.path.split('/').pop() || '';
        const thumbPath = await join(thumbnailCacheDir, `${fileName}.png`);

        // 检查缓存
        if (await exists(thumbPath)) {
          thumbnailMap[item.path] = convertFileSrc(thumbPath);
          continue;
        }

        // 通过 osascript 调用 qlmanage 生成缩略图（osascript 已有权限）
        const script = `do shell script "/usr/bin/qlmanage -t -s 400 -o " & quoted form of "${thumbnailCacheDir}" & " " & quoted form of "${item.path}"`;
        const result = await Command.create('osascript', ['-e', script]).execute();

        if (await exists(thumbPath)) {
          thumbnailMap[item.path] = convertFileSrc(thumbPath);
        } else {
          console.warn(`[Thumbnail] 缩略图未生成: ${fileName}`, result.stderr);
        }
      } catch (e) {
        console.warn(`[Thumbnail] 生成失败: ${item.name}`, e);
      }
    }
  } catch (e) {
    console.error('[Thumbnail] 缩略图初始化失败:', e);
  }
};

// 上传文件
const uploadFiles = async (files) => {
  console.log(`[MaterialsView] uploadFiles called with ${files.length} files. props.dirPath:`, props.dirPath);
  
  if (!props.dirPath) {
    console.warn('[MaterialsView] Upload blocked: props.dirPath is empty. Cannot determine upload destination.');
    return;
  }
  
  if (!files.length) {
    console.warn('[MaterialsView] Upload blocked: files array is empty.');
    return;
  }

  for (const file of files) {
    try {
      console.log(`[MaterialsView] Starting save for file: ${file.name}, size: ${file.size}, type: ${file.type}`);
      const item = await saveMaterialFile(props.dirPath, file);
      console.log(`[MaterialsView] Successfully saved file: ${file.name}`);
      materials.value.unshift(item);
    } catch (e) {
      console.error('[MaterialsView] Upload failed for file:', file.name, e);
    }
  }
};

// 点击上传
const handleClickUpload = async () => {
  try {
    const selected = await open({
      multiple: true,
      title: '选择素材文件',
    });
    if (!selected) return;
    const paths = Array.isArray(selected) ? selected : [selected];
    const files = [];
    for (const filePath of paths) {
      const data = await readFile(filePath);
      const name = filePath.split('/').pop() || filePath.split('\\').pop() || 'file';
      files.push(new File([data], name));
    }
    await uploadFiles(files);
  } catch (e) {
    console.error('选择文件失败:', e);
  }
};

// 拖拽排序与向外拖出 - 开始拖拽
const onDragStart = async (e, index) => {
  console.log(`[MaterialsView] onDragStart triggered for index ${index}`);
  draggingIndex.value = index;
  
  const currentItem = materials.value[index];
  if (!selectedItemPaths.value.includes(currentItem.path)) {
    selectedItemPaths.value = [currentItem.path];
    selectedItem.value = currentItem;
    editingFileName.value = fileNameWithoutExt.value;
    loadItemTags(currentItem).catch(() => {});
    lastSelectedIndex.value = index;
  }

  // 允许排序(move)和向外拖出(copy)
  e.dataTransfer.effectAllowed = 'copyMove';
  e.dataTransfer.setData('text/plain', index.toString());
  
  // 确保拖拽的虚影强制使用当前DOM节点在页面上的渲染大小
  if (e.currentTarget && e.dataTransfer.setDragImage) {
    const rect = e.currentTarget.getBoundingClientRect();
    e.dataTransfer.setDragImage(e.currentTarget, Math.max(0, e.clientX - rect.left), Math.max(0, e.clientY - rect.top));
  }
  
  // 触发系统侧原生外部拖拽
  const pathsToDrag = selectedItemPaths.value.map(p => {
    let decodedPath = decodeURIComponent(p);
    if (!decodedPath.startsWith('/')) {
        decodedPath = '/' + decodedPath;
    }
    return decodedPath;
  });

  if (pathsToDrag.length > 0) {
    try {
      const { startDrag } = await import('@crabnebula/tauri-plugin-drag');
      const ghostImg = await getTransparentIcon();
      await startDrag({
        item: pathsToDrag,
        icon: ghostImg
      });
    } catch(err) {
      console.error('触发原生向下拖拽失败:', err);
    }
  }
};

// 拖拽排序 - 拖拽经过（计算插入位置）
const onDragOverItem = (e, index) => {
  e.preventDefault();
  e.stopPropagation();
  e.dataTransfer.dropEffect = 'move';
  const rect = e.currentTarget.getBoundingClientRect();
  insertIndex.value = e.clientX < rect.left + rect.width / 2 ? index : index + 1;
};

// 拖拽排序 - 结束拖拽
const onDragEnd = () => {
  console.log(`[MaterialsView] onDragEnd triggered. Resetting draggingIndex: ${draggingIndex.value} -> null`);
  draggingIndex.value = null;
  insertIndex.value = null;
};

// 执行排序
const performSort = () => {
  const dragIndex = draggingIndex.value;
  const target = insertIndex.value;
  if (dragIndex === null || target === null) return;
  let actualInsert = target;
  if (dragIndex < target) actualInsert--;
  if (dragIndex === actualInsert) return;
  const newMaterials = [...materials.value];
  const [draggedItem] = newMaterials.splice(dragIndex, 1);
  newMaterials.splice(actualInsert, 0, draggedItem);
  materials.value = newMaterials;

  // 保存顺序到 localStorage
  try {
    const filenames = newMaterials.map(m => m.path.split('/').pop() || '');
    saveMaterialsOrder(props.dirPath, filenames);
  } catch (e) {
    console.error('保存顺序失败:', e);
  }
};

// 拖拽排序 - 放置到某个 item 上
const onDropItem = (e) => {
  e.preventDefault();
  e.stopPropagation();
  performSort();
  onDragEnd();
};

// 文件上传拖拽
const onDragOver = (e) => { 
  // 如果当前是空闲状态，或者明确识别到外部正在拖拽系统文件进来（解除被卡住的 dragging状态），就显示上传遮罩
  if (draggingIndex.value === null || e.dataTransfer?.types?.includes('Files')) {
    isDragging.value = true;
  }
};

const onDragLeave = (e) => {
  isDragging.value = false;
};

const onDrop = async (e) => {
  const isExternalFileDrop = e.dataTransfer?.types?.includes('Files');
  
  console.log('[MaterialsView] Drop event triggered', {
    hasDataTransfer: !!e.dataTransfer,
    filesLength: e.dataTransfer?.files?.length,
    isExternalFileDrop,
    draggingIndex: draggingIndex.value,
    dirPath: props.dirPath,
    tagId: props.tagId
  });

  isDragging.value = false;
  
  // 1. 处理内部排序下拉（必须不是系统文件才视为内部拖拽）
  if (draggingIndex.value !== null && !isExternalFileDrop) {
    console.log(`[MaterialsView] Internal sort drop detected (draggingIndex: ${draggingIndex.value}). Skipping upload.`);
    performSort();
    onDragEnd();
    return;
  }
  
  // 2. 如果之前拖拽卡死了，这次拖了实打实的文件进来，我们要强制清除卡死状态
  if (draggingIndex.value !== null && isExternalFileDrop) {
    console.warn('[MaterialsView] Recovering from stuck dragging state because external files were dropped.');
    onDragEnd();
  }
  
  // 3. 处理外部进入的文件上传
  const files = Array.from(e.dataTransfer?.files || []);
  if (!files.length) {
    console.warn('[MaterialsView] No files found in drop event. Could be a OS-to-Tauri webview drop mismatch.');
    return;
  }
  
  await uploadFiles(files);
};

// 粘贴
const onPaste = async (e) => {
  const files = Array.from(e.clipboardData?.files || []);
  if (files.length) await uploadFiles(files);
};

// 删除
const confirmDelete = async (item) => {
  // 知识库模式下，先检查引用
  if (props.knowledgeBaseId) {
    refWarning.checking = true;
    try {
      const fileName = item.path.split('/').pop() || item.path.split('\\').pop() || '';
      const refs = await checkMaterialReferences(fileName, props.knowledgeBaseId);

      if (refs.docRefs.length > 0 || refs.kbCoverRef) {
        // 有引用 → 弹出警告对话框
        refWarning.item = item;
        refWarning.docRefs = refs.docRefs;
        refWarning.kbCoverRef = refs.kbCoverRef;
        refWarning.visible = true;
        refWarning.checking = false;
        return;
      }
    } catch (e) {
      console.error('检查引用失败:', e);
    } finally {
      refWarning.checking = false;
    }
  }

  // 无引用 → 普通确认删除
  await doNormalDelete(item);
};

// 普通确认删除（无引用时）
const doNormalDelete = async (item) => {
  try {
    const { ask } = await import('@tauri-apps/plugin-dialog');
    const confirmed = await ask(`确定删除「${item.name}」？`, {
      title: '确认删除',
      kind: 'warning',
      okLabel: '删除',
      cancelLabel: '取消'
    });

    if (!confirmed) return;

    try {
      await deleteMaterial(item.path);
    } catch (e) {
      // 文件不存在时忽略，继续清理数据库记录
      console.warn('物理文件删除失败（文件可能已不存在）:', e);
    }
    // 清理数据库记录
    if (item.id) {
      const { deleteMaterialFile } = await import('@/core/data/db/material-file-repository');
      await deleteMaterialFile(item.id);
    }
    materials.value = materials.value.filter(m => m.path !== item.path);
    selectedItemPaths.value = selectedItemPaths.value.filter(p => p !== item.path);
    if (selectedItem.value?.path === item.path) selectedItem.value = null;
  } catch (e) {
    console.error('删除失败:', e);
  }
};

// 强制删除（已知有引用，用户确认后执行）
const forceDelete = async () => {
  const item = refWarning.item;
  refWarning.visible = false;
  if (!item) return;

  try {
    try {
      await deleteMaterial(item.path);
    } catch (e) {
      console.warn('物理文件删除失败（文件可能已不存在）:', e);
    }
    if (item.id) {
      const { deleteMaterialFile } = await import('@/core/data/db/material-file-repository');
      await deleteMaterialFile(item.id);
    }
    materials.value = materials.value.filter(m => m.path !== item.path);
    selectedItemPaths.value = selectedItemPaths.value.filter(p => p !== item.path);
    if (selectedItem.value?.path === item.path) selectedItem.value = null;
  } catch (e) {
    console.error('删除失败:', e);
  }
};

// 打开文件夹
const openFolder = async () => {
  if (!materialsDir.value) return;
  try {
    if (!await exists(materialsDir.value)) {
      infoMessage('该目录还未创建，上传文件后会自动创建');
      return;
    }
    await Command.create('open', [materialsDir.value]).execute();
  } catch (e) {
    console.error('打开文件夹失败:', e);
  }
};

// 复制文件夹路径到剪贴板
const copyFolderPath = async () => {
  if (!materialsDir.value) return;
  try {
    await navigator.clipboard.writeText(materialsDir.value);
    copyPathFeedback.value = true;
    setTimeout(() => {
      copyPathFeedback.value = false;
    }, 2000);
  } catch (e) {
    console.error('复制路径失败:', e);
  }
};

// 复制资源（通过 osascript 将文件引用写入剪贴板，粘贴时即粘贴文件本身）
const copyResource = async (item) => {
  try {
    await Command.create('osascript', ['-e', `set the clipboard to POSIX file "${item.path}"`]).execute();
    copyFeedback.value = true;
    setTimeout(() => {
      copyFeedback.value = false;
    }, 2000);
  } catch (e) {
    console.error('复制失败:', e);
  }
};

// ---- 文件夹选择器（复制到/移动到） ----
const folderPicker = reactive({
  visible: false,
  mode: 'copy',
  loading: false,
  processing: false,
  selectedPath: '',
  selectedPathLabel: '',
  flatNodes: [],        // 默认素材库 tab
  flashPath: '',        // 闪念 tab
  activeTab: 'default', // 'default' | 'flash' | 'kb'
  kbList: [],           // 知识库 tab - kb 列表
  kbSearch: '',         // 搜索关键字
  selectedKbId: '',
  kbRootPath: '',       // 选中 kb 时的根目录路径
  docList: [],          // 原始文档列表
  docTreeFlat: [],      // 树形展开后的扁平数组（带 depth/hasChildren）
  expandedDocIds: [],   // 展开的文档ID
  loadingDocs: false,
  selectedDocId: '',
});

// 搜索过滤后的 kb 列表（挂到 folderPicker 上供模板访问）
const _kbListFiltered = computed(() => {
  const q = (folderPicker.kbSearch || '').trim().toLowerCase();
  if (!q) return folderPicker.kbList;
  return folderPicker.kbList.filter(kb => kb.name.toLowerCase().includes(q));
});
Object.defineProperty(folderPicker, 'kbListFiltered', {
  get() { return _kbListFiltered.value; },
  enumerable: false,
  configurable: true,
});

// 构建文档树（根据 parent_id）
const buildDocTree = (docs) => {
  const map = {};
  docs.forEach(d => { map[d.id] = { ...d, children: [] }; });
  const roots = [];
  docs.forEach(d => {
    if (d.parent_id && map[d.parent_id]) {
      map[d.parent_id].children.push(map[d.id]);
    } else {
      roots.push(map[d.id]);
    }
  });
  return roots;
};

// 树形递归展开为带 depth/hasChildren 的扁平数组，考虑折叠状态
const flattenDocTree = (nodes, depth) => {
  if (depth === undefined) depth = 0;
  const result = [];
  for (const node of nodes) {
    result.push({ ...node, depth: depth, hasChildren: node.children.length > 0 });
    if (node.children.length > 0 && folderPicker.expandedDocIds.includes(node.id)) {
      const sub = flattenDocTree(node.children, depth + 1);
      for (const s of sub) result.push(s);
    }
  }
  return result;
};

const toggleFpDocExpand = (node) => {
  const index = folderPicker.expandedDocIds.indexOf(node.id);
  if (index > -1) {
    folderPicker.expandedDocIds.splice(index, 1);
  } else {
    folderPicker.expandedDocIds.push(node.id);
  }
  const tree = buildDocTree(folderPicker.docList);
  folderPicker.docTreeFlat = flattenDocTree(tree, 0);
};

// 切换 tab 时加载对应数据
const switchFpTab = async (tab) => {
  folderPicker.activeTab = tab;
  folderPicker.selectedPath = '';
  folderPicker.selectedPathLabel = '';
  folderPicker.selectedDocId = '';
  folderPicker.selectedKbId = '';
  folderPicker.kbRootPath = '';

  if (tab === 'default' && folderPicker.flatNodes.length === 0) {
    await loadFpDefaultNodes();
  }
  if (tab === 'flash' && !folderPicker.flashPath) {
    const { getFlashMaterialsDir } = await import('@/core/workspace/materials-storage');
    folderPicker.flashPath = await getFlashMaterialsDir();
  }
  if (tab === 'kb' && folderPicker.kbList.length === 0) {
    await loadFpKbList();
  }
};

const loadFpDefaultNodes = async () => {
  folderPicker.loading = true;
  try {
    const cats = await listCategories();
    const flatNodes = [];
    const loadRecursive = async (parentId, items, depth) => {
      for (const item of items) {
        flatNodes.push({ name: item.name, path: item.path, depth });
        const children = await listSubCategories(item.id || parentId);
        if (children.length > 0) await loadRecursive(item.id, children, depth + 1);
      }
    };
    await loadRecursive('', cats, 0);
    folderPicker.flatNodes = flatNodes;
  } catch (e) {
    console.error('加载默认分类失败:', e);
    folderPicker.flatNodes = [];
  } finally {
    folderPicker.loading = false;
  }
};

const loadFpKbList = async () => {
  folderPicker.loading = true;
  try {
    const { queryKnowledgeBases } = await import('@/core/data/db/knowledge-base-repository');
    folderPicker.kbList = await queryKnowledgeBases({ deleted: false });
  } catch (e) {
    console.error('加载知识库列表失败:', e);
    folderPicker.kbList = [];
  } finally {
    folderPicker.loading = false;
  }
};

const selectFpKb = async (kb) => {
  folderPicker.selectedKbId = kb.id;
  folderPicker.selectedDocId = '';
  folderPicker.docTreeFlat = [];
  folderPicker.loadingDocs = true;

  try {
    const { getKbMaterialsDir } = await import('@/core/workspace/materials-storage');
    folderPicker.kbRootPath = await getKbMaterialsDir(kb.id);
    // 默认不选具体文档，放根目录
    folderPicker.selectedPath = folderPicker.kbRootPath;
    folderPicker.selectedPathLabel = kb.name + ' / 根目录';

    const { queryDocuments } = await import('@/core/data/db/document-repository');
    const docs = await queryDocuments({ knowledgeBaseId: kb.id, deleted: false });
    folderPicker.docList = docs;
    // 构建层级树并展开为扁平数组
    const tree = buildDocTree(docs);
    folderPicker.docTreeFlat = flattenDocTree(tree, 0);
  } catch (e) {
    console.error('加载文档失败:', e);
    folderPicker.docList = [];
    folderPicker.docTreeFlat = [];
  } finally {
    folderPicker.loadingDocs = false;
  }
};

const selectFpKbRoot = () => {
  folderPicker.selectedDocId = '';
  folderPicker.selectedPath = folderPicker.kbRootPath;
  const kb = folderPicker.kbList.find(k => k.id === folderPicker.selectedKbId);
  folderPicker.selectedPathLabel = (kb?.name || '知识库') + ' / 根目录';
};

const selectFpDoc = async (doc) => {
  folderPicker.selectedDocId = doc.id;
  try {
    const { getDocMaterialsDir } = await import('@/core/workspace/materials-storage');
    folderPicker.selectedPath = await getDocMaterialsDir(folderPicker.selectedKbId, doc.id);
    const kb = folderPicker.kbList.find(k => k.id === folderPicker.selectedKbId);
    folderPicker.selectedPathLabel = (kb?.name || '知识库') + ' / ' + (doc.title || '未命名文档');
  } catch (e) {
    console.error('获取文档路径失败:', e);
  }
};

const openFolderPicker = async (mode) => {
  if (!selectedItem.value) return;
  folderPicker.mode = mode;
  folderPicker.selectedPath = '';
  folderPicker.selectedPathLabel = '';
  folderPicker.visible = true;
  folderPicker.processing = false;
  folderPicker.activeTab = 'default';
  folderPicker.selectedKbId = '';
  folderPicker.selectedDocId = '';
  folderPicker.kbRootPath = '';
  folderPicker.docList = [];
  folderPicker.docTreeFlat = [];
  folderPicker.expandedDocIds = [];
  folderPicker.flatNodes = [];
  folderPicker.kbList = [];
  folderPicker.kbSearch = '';
  folderPicker.flashPath = '';

  // 加载默认 tab 数据
  await loadFpDefaultNodes();
};

const executeFolderAction = async () => {
  if (!selectedItem.value || !folderPicker.selectedPath) return;

  folderPicker.processing = true;
  const targetDir = folderPicker.selectedPath;
  const item = selectedItem.value;

  try {
    const rawFileName = item.path.split('/').pop() || '';
    const targetPath = await join(targetDir, rawFileName);

    // 确保目标目录存在（对于 kb/doc 目录，首次使用前不一定已创建）
    const { exists, mkdir } = await import('@tauri-apps/plugin-fs');
    if (!await exists(targetDir)) {
      await mkdir(targetDir, { recursive: true });
    }

    // Check if target file already exists
    if (await exists(targetPath)) {
      const { ask } = await import('@tauri-apps/plugin-dialog');
      const overwrite = await ask(
        `目标文件夹中已存在「${item.name}」，是否覆盖？`,
        {
          title: '文件已存在',
          kind: 'warning',
          okLabel: '覆盖',
          cancelLabel: '取消',
        }
      );
      if (!overwrite) {
        folderPicker.processing = false;
        return;
      }
    }

    if (folderPicker.mode === 'copy') {
      const { copyFile } = await import('@tauri-apps/plugin-fs');
      await copyFile(item.path, targetPath);
    } else {
      const { rename } = await import('@tauri-apps/plugin-fs');
      await rename(item.path, targetPath);

      // Remove from current list after successful move
      materials.value = materials.value.filter(m => m.path !== item.path);
      selectedItemPaths.value = selectedItemPaths.value.filter(p => p !== item.path);
      if (selectedItem.value?.path === item.path) {
        selectedItem.value = null;
        selectedItemTags.value = [];
        selectedItemDbId.value = '';
        editingFileName.value = '';
      }
    }

    folderPicker.visible = false;

    const actionLabel = folderPicker.mode === 'copy' ? '复制' : '移动';
    infoMessage(`${actionLabel}成功：已${actionLabel}到「${folderPicker.selectedPathLabel || '目标位置'}」`);

    copyFeedback.value = true;
    setTimeout(() => { copyFeedback.value = false; }, 2000);
  } catch (e) {
    console.error(`${folderPicker.mode === 'copy' ? '复制' : '移动'}失败:`, e);
  } finally {
    folderPicker.processing = false;
  }
};

// 格式化文件大小
const isMac = navigator.platform.toUpperCase().includes('MAC');
const sizeBase = isMac ? 1000 : 1024;

const formatSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let size = bytes;
  while (size >= sizeBase && i < units.length - 1) { size /= sizeBase; i++; }
  return `${size.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
};

// 格式化时间
const formatTime = (ts) => {
  if (!ts) return '';
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

watch([() => props.dirPath, () => props.tagId], () => {
  selectedItem.value = null;
  selectedItemPaths.value = [];
  lastSelectedIndex.value = -1;
  loadMaterials();
}, { immediate: true });

onMounted(() => {
  window.addEventListener('paste', onPaste);
  loadAvailableTags();
});
onBeforeUnmount(() => {
  window.removeEventListener('paste', onPaste);
});

// 加载可用标签
const loadAvailableTags = async () => {
  availableTags.value = await getTagList({ tagType: 'MATERIAL' });
};

// 处理标签更新
const handleTagsUpdate = (newTags) => {
  selectedItemTags.value = newTags;
};

// 加载文件的标签
const loadItemTags = async (item) => {
  try {
    let materialFile = null;
    if (item.id) {
      materialFile = await getMaterialFileById(item.id);
    }
    if (!materialFile && item.path) {
      materialFile = await getMaterialFileByPath(item.path);
    }

    if (!materialFile && item.path) {
      const sourceType = props.sourceType || 'MATERIAL';
      const typeMap = { images: 'images', videos: 'videos', attachments: 'attachments' };
      const fileType = typeMap[item.type] || 'attachments';
      const dbId = await saveMaterialFileToDb({
        file_path: item.path,
        file_name: item.name,
        file_type: fileType,
        file_size: item.size || undefined,
        source_type: sourceType,
      });
      materialFile = await getMaterialFileById(dbId);
    }

    if (materialFile) {
      selectedItemDbId.value = materialFile.id;
      if (!selectedItem.value.id) {
        selectedItem.value = { ...selectedItem.value, id: materialFile.id };
      }
      selectedItemTags.value = await getRelationTags('MATERIAL_FILE', materialFile.id);
    } else {
      selectedItemTags.value = [];
    }
  } catch (e) {
    console.error('加载标签失败:', e);
    selectedItemTags.value = [];
  }
};

// 添加标签
const handleAddTag = async (tag) => {
  if (!selectedItemDbId.value) return;
  try {
    await addRelationTag('MATERIAL_FILE', selectedItemDbId.value, tag.id);
  } catch (e) {
    console.error('添加标签失败:', e);
  }
};

// 移除标签
const handleRemoveTag = async (tag) => {
  if (!selectedItemDbId.value) return;
  try {
    await removeRelationTag('MATERIAL_FILE', selectedItemDbId.value, tag.id);
  } catch (e) {
    console.error('移除标签失败:', e);
  }
};

// 创建新标签
const handleCreateTag = async (name) => {
  try {
    await saveTag({ name, tagType: 'MATERIAL' });
    await loadAvailableTags();
  } catch (e) {
    console.error('创建标签失败:', e);
  }
};

// ---- 图片压缩 ----
const compressPresets = [
  { label: '轻度', shortDesc: '85% 质量', value: 0.85 },
  { label: '中度', shortDesc: '75% 质量 · 推荐', value: 0.75 },
  { label: '重度', shortDesc: '60% 质量', value: 0.60 },
];

const compressDialog = reactive({
  visible: false,
  quality: 0.75,
  processing: false,
  estimating: false,
  estimatedSizes: /** @type {Record<number, number>} */ ({}),
  cachedBlobs: /** @type {Record<number, Blob>} */ ({}),
  _canvas: /** @type {HTMLCanvasElement | null} */ (null),
});

// 弹窗打开时后台预估三档大小（同时缓存 blob 供压缩复用）
const previewCompressSizes = async () => {
  const item = selectedItem.value;
  if (!item) return;

  compressDialog.estimating = true;
  compressDialog.estimatedSizes = {};
  compressDialog.cachedBlobs = {};

  try {
    const blob = await fetch(item.url).then(r => r.blob());
    const imageBitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = imageBitmap.width;
    canvas.height = imageBitmap.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(imageBitmap, 0, 0);
    imageBitmap.close();
    compressDialog._canvas = canvas;

    // 并行估算三档
    await Promise.all(compressPresets.map(async (preset) => {
      const estimated = await new Promise(resolve => {
        canvas.toBlob(resolve, 'image/jpeg', preset.value);
      });
      if (estimated) {
        compressDialog.estimatedSizes[preset.value] = estimated.size;
        compressDialog.cachedBlobs[preset.value] = estimated;
      }
    }));
  } catch (e) {
    console.error('[Compress] 预估失败:', e);
  } finally {
    compressDialog.estimating = false;
  }
};

// 关闭弹窗并立即释放缓存的 blob 引用，让 GC 可以立即回收内存
const closeCompressDialog = () => {
  const blobCount = Object.keys(compressDialog.cachedBlobs).length;
  compressDialog.visible = false;
  compressDialog.cachedBlobs = {};
  compressDialog._canvas = null;
  compressDialog.estimatedSizes = {};
  console.log(`[Compress] 缓存已清理，释放 ${blobCount} 个预估 blob`);
};

const openCompressDialog = () => {
  if (!selectedItem.value || selectedItem.value.type !== 'images') return;
  compressDialog.quality = 0.75;
  compressDialog.processing = false;
  compressDialog.estimating = false;
  compressDialog.estimatedSizes = {};
  compressDialog.cachedBlobs = {};
  compressDialog._canvas = null;
  compressDialog.visible = true;
  // 后台开始预估
  previewCompressSizes();
};

const doCompress = async () => {
  const item = selectedItem.value;
  if (!item) return;

  compressDialog.processing = true;

  try {
    // 优先复用预估时缓存的 blob，避免二次运算
    let compressedBlob = compressDialog.cachedBlobs[compressDialog.quality] || null;

    if (!compressedBlob) {
      // 缓存不可用时重新压缩
      const blob = await fetch(item.url).then(r => r.blob());
      const imageBitmap = await createImageBitmap(blob);
      const canvas = document.createElement('canvas');
      canvas.width = imageBitmap.width;
      canvas.height = imageBitmap.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(imageBitmap, 0, 0);
      imageBitmap.close();
      compressedBlob = await new Promise(resolve => {
        canvas.toBlob(resolve, 'image/jpeg', compressDialog.quality);
      });
    }

    if (!compressedBlob) throw new Error('压缩失败：Canvas 导出为空');

    // 构造新文件名：原名（去扩展）+ _压缩后 + .jpg
    const originalExt = item.name.includes('.') ? item.name.split('.').pop() : '';
    const nameWithoutExt = originalExt
      ? item.name.slice(0, -(originalExt.length + 1))
      : item.name;
    const newFileName = `${nameWithoutExt}_压缩后.jpg`;

    // 保存到同目录
    const dirPath = item.path.substring(0, item.path.lastIndexOf('/'));
    const arrayBuffer = await compressedBlob.arrayBuffer();
    const newFile = new File([arrayBuffer], newFileName, { type: 'image/jpeg' });
    const newItem = await saveMaterialFile(dirPath, newFile);

    // 插入到素材列表最前面
    materials.value.unshift(newItem);

    closeCompressDialog();

    // 自动选中新文件
    selectedItemPaths.value = [newItem.path];
    selectedItem.value = newItem;
    editingFileName.value = nameWithoutExt + '_压缩后';
    await loadItemTags(newItem);
    lastSelectedIndex.value = 0;

    console.log(`[Compress] 压缩完成：${formatSize(item.size)} → ${formatSize(newItem.size)}`);
  } catch (e) {
    console.error('[Compress] 压缩失败:', e);
  } finally {
    compressDialog.processing = false;
  }
};
</script>

<style scoped>
.materials-view {
  width: 100%;
  height: 100%;
  position: relative;
  display: flex;
  overflow: hidden;
}

/* 主内容区 */
.materials-main {
  flex: 1;
  overflow-y: auto;
  padding: 24px 32px;
  min-width: 0;
}

/* 拖拽遮罩 */
.drag-overlay {
  position: absolute;
  inset: 0;
  background: rgba(var(--color-primary-rgb, 99, 102, 241), 0.08);
  border: 2px dashed var(--color-primary, #6366f1);
  border-radius: 12px;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}
.drag-hint {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: var(--color-primary, #6366f1);
  font-size: 16px;
  font-weight: 500;
}

/* 工具栏 */
.materials-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}
.toolbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}
.upload-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: var(--color-primary, #6366f1);
  color: #fff;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  transition: opacity 0.2s;
}
.upload-btn:hover { opacity: 0.9; }
.toolbar-hint {
  font-size: 13px;
  color: var(--color-text-tertiary);
}

/* 加载 */
.materials-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
  color: var(--color-text-tertiary);
  gap: 12px;
}
.spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* 空状态 */
.materials-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 0;
  color: var(--color-text-tertiary);
}
.materials-empty .empty-icon { opacity: 0.4; margin-bottom: 16px; }
.materials-empty p { margin: 0; font-size: 15px; }
.materials-empty .empty-sub { font-size: 13px; margin-top: 6px; }

/* 分区 */
.material-section { margin-bottom: 32px; }
.section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0 0 12px 0;
}

/* 图片网格 - 固定高度，按比例宽度 */
.image-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: flex-start;
}
.image-item {
  position: relative;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  background: var(--color-bg-secondary);
  flex-shrink: 0;
  transition: all 0.2s;
  width: 160px;
  height: 160px;
}
.image-item.is-selected {
  outline: 3px solid var(--color-primary, #6366f1);
  outline-offset: -3px;
}
.image-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* 网格中的视频 */
.grid-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* 网格中的附件 */
.grid-file {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-tertiary);
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  box-sizing: border-box;
  overflow: hidden;
}

.grid-thumbnail {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 8px;
}

/* 拖拽排序插入指示线 */
.drop-indicator {
  width: 3px;
  height: 120px;
  background: var(--color-primary, #6366f1);
  border-radius: 2px;
  flex-shrink: 0;
  align-self: center;
  pointer-events: none;
}

/* 视频格式标签 */
.video-format-badge {
  position: absolute;
  top: 6px;
  left: 6px;
  padding: 4px 8px;
  background: rgba(0, 0, 0, 0.7);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  border-radius: 4px;
  z-index: 2;
  pointer-events: none;
}

/* 拖拽状态 */
.is-dragging {
  opacity: 0.5;
  cursor: move;
}

/* 底部信息层 */
.item-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 6px 8px;
  background: linear-gradient(transparent, rgba(0,0,0,0.6));
  display: flex;
  align-items: center;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s;
}
.image-item:hover .item-overlay,
.image-item.is-selected .item-overlay { opacity: 1; }
.item-name {
  font-size: 12px;
  color: #fff;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  min-width: 0;
}

/* 右侧详情侧边栏 */
.materials-sidebar {
  width: 210px;
  height: 100%;
  background: transparent;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 20px 16px;
  flex-shrink: 0;
}
.sidebar-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-primary);
}
.sidebar-folder-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  margin: 0 16px;
  background: var(--color-bg-tertiary, var(--color-bg-active, rgba(0,0,0,0.02)));
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;
  min-width: 0;
}
.sidebar-folder-bar:hover {
  background: var(--color-bg-secondary, rgba(0,0,0,0.05));
}
.sidebar-folder-bar .folder-icon {
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}
.sidebar-folder-bar .folder-path {
  font-size: 11px;
  color: var(--color-text-secondary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  cursor: pointer;
}
.sidebar-folder-bar .folder-path:hover {
  color: var(--color-text-primary);
  text-decoration: underline;
}
.folder-action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border: none;
  background: transparent;
  border-radius: 4px;
  cursor: pointer;
  color: var(--color-text-tertiary);
  flex-shrink: 0;
  transition: all 0.15s;
}
.folder-action-btn:hover {
  background: var(--color-bg-secondary, rgba(0,0,0,0.05));
  color: var(--color-text-primary);
}
.folder-action-btn.copy-success {
  color: #10b981;
}

/* 统计卡片区域 */
.sidebar-stats {
  padding: 16px 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.stat-list-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 4px;
}
.stat-list-left {
  display: flex;
  align-items: center;
  gap: 12px;
}
.stat-list-icon {
  color: var(--color-primary);
  opacity: 0.9;
}
.stat-list-label {
  font-size: 14px;
  color: var(--color-text-secondary);
  font-weight: 500;
}
.stat-list-value {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-primary);
}
.stat-hero-group {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 24px 4px 0;
  border-top: 1px solid var(--color-border);
}
.hero-stat {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.hero-label {
  font-size: 13px;
  color: var(--color-text-tertiary);
  font-weight: 500;
}
.hero-value {
  font-size: 28px;
  font-weight: 700;
  color: var(--color-text-primary);
  line-height: 1.2;
}

/* 描述文本 */
.sidebar-description {
  padding: 0 20px 20px;
  margin-top: auto;
}
.description-text {
  font-size: 13px;
  line-height: 1.6;
  color: var(--color-text-tertiary);
  margin: 0;
}

.sidebar-preview {
  padding: 8px 20px 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  flex-shrink: 0;
}
.sidebar-preview-img {
  max-width: 100%;
  max-height: 300px;
  object-fit: contain;
  border-radius: 8px;
}
.sidebar-preview-video {
  max-width: 100%;
  max-height: 300px;
  border-radius: 8px;
}
.sidebar-preview-file {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-tertiary);
  padding: 40px;
}

.sidebar-info {
  padding: 20px;
  flex: 1;
  overflow-y: auto;
}
.info-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 16px;
}
.info-label {
  font-size: 12px;
  color: var(--color-text-tertiary);
  font-weight: 500;
}
.info-value {
  font-size: 13px;
  color: var(--color-text-primary);
  word-break: break-word;
}
.info-path {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  color: var(--color-text-secondary);
}

/* 文件名编辑 */
.filename-edit {
  display: flex;
  align-items: center;
  gap: 4px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  padding: 6px 8px;
  transition: border-color 0.15s;
}
.filename-edit:focus-within {
  border-color: var(--color-primary, #6366f1);
}
.filename-input {
  flex: 1;
  min-width: 0;
  border: none;
  background: transparent;
  outline: none;
  font-size: 13px;
  color: var(--color-text-primary);
  font-family: inherit;
}
.filename-ext {
  font-size: 13px;
  color: var(--color-text-tertiary);
  flex-shrink: 0;
  user-select: none;
}

.sidebar-actions {
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
}

/* ============ 新版文件夹选择弹窗 fp-* ============ */
.fp-dialog {
  background: var(--color-bg-primary);
  border-radius: 16px;
  border: 1px solid var(--color-border);
  width: 90%;
  max-width: 860px;
  height: 600px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  overflow: hidden;
  animation: slideUp 0.3s ease;
}
.fp-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px 0;
  flex-shrink: 0;
}
.fp-header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}
.fp-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
  line-height: 1.3;
}
.fp-subtitle {
  font-size: 12px;
  color: var(--color-text-tertiary);
  margin-top: 2px;
}
.fp-close-btn {
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  border-radius: 6px;
  cursor: pointer;
  color: var(--color-text-tertiary);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
}
.fp-close-btn:hover {
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
}
/* Tabs （如果在 kb tab 下需要隐藏或者微调可以，但我们保持通用框架） */
.fp-tabs {
  display: flex;
  gap: 4px;
  padding: 12px 24px 0;
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}
.fp-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: none;
  background: transparent;
  border-radius: 8px 8px 0 0;
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.15s;
  position: relative;
  bottom: -1px;
  border-bottom: 2px solid transparent;
}
.fp-tab:hover { color: var(--color-text-primary); background: var(--color-bg-secondary); }
.fp-tab.active {
  color: var(--color-primary, #6366f1);
  border-bottom-color: var(--color-primary, #6366f1);
  background: transparent;
}
/* Body */
.fp-body {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
/* 默认素材库 & 闪念 tab 内的滚动列表 */
.fp-folder-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px 12px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.fp-folder-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;
  font-size: 14px;
  color: var(--color-text-primary);
}
.fp-folder-item:hover:not(.disabled) { background: var(--color-bg-hover); }
.fp-folder-item.selected {
  background: var(--color-primary-bg, rgba(99, 102, 241, 0.1));
  color: var(--color-primary);
}
.fp-folder-item.disabled { opacity: 0.45; cursor: not-allowed; }
.fp-item-icon { flex-shrink: 0; color: var(--color-text-tertiary); }
.fp-folder-item.selected .fp-item-icon { color: var(--color-primary); }
.fp-item-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fp-item-check { flex-shrink: 0; color: var(--color-primary); }
.fp-badge {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
  flex-shrink: 0;
}
.fp-badge-current {
  background: var(--color-bg-secondary);
  color: var(--color-text-tertiary);
}
/* 加载 & 空状态 */
.fp-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 48px 0;
  color: var(--color-text-tertiary);
  font-size: 13px;
}
.fp-loading-sm {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 0;
}
.fp-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 48px 0;
  color: var(--color-text-tertiary);
  font-size: 13px;
}
.fp-empty-sm {
  padding: 20px 16px;
  font-size: 13px;
  color: var(--color-text-tertiary);
  text-align: center;
}
/* 闪念 tab */
.fp-flash-panel { padding: 16px 20px; }
.fp-flash-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 18px;
  border-radius: 12px;
  border: 1.5px solid var(--color-border);
  cursor: pointer;
  transition: all 0.15s;
}
.fp-flash-item:hover { border-color: var(--color-primary); background: rgba(var(--color-primary-rgb, 99, 102, 241), 0.04); }
.fp-flash-item.selected { border-color: var(--color-primary); background: var(--color-primary-bg, rgba(99, 102, 241, 0.08)); }
.fp-flash-icon { color: var(--color-primary); flex-shrink: 0; }
.fp-flash-info { flex: 1; }
.fp-flash-name { display: block; font-size: 14px; font-weight: 600; color: var(--color-text-primary); }
.fp-flash-desc { display: block; font-size: 12px; color: var(--color-text-tertiary); margin-top: 3px; }

/* 知识库 tab - 左右布局 (完全对齐 MoveDocumentModal) */
.fp-kb-layout {
  flex: 1;
  display: flex;
  flex-direction: row;
  overflow: hidden;
}
.fp-kb-left {
  width: 40%;
  padding: 24px;
  border-right: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  gap: 20px;
  overflow-y: auto;
}
.fp-kb-right {
  width: 60%;
  padding: 24px;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}
.fp-pane-sub-title {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
  margin-bottom: -8px; /* 补偿一点上方 gap */
}
/* 搜索框 */
.fp-kb-search-wrap {
  position: relative;
}
.fp-kb-search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  width: 18px;
  height: 18px;
  color: var(--color-text-tertiary);
}
.fp-kb-search-input {
  width: 100%;
  padding: 10px 12px 10px 40px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  font-size: 14px;
  transition: all 0.2s;
  outline: none;
}
.fp-kb-search-input:focus {
  border-color: var(--color-primary);
  background: var(--color-bg-primary);
}
.fp-kb-search-input::placeholder { color: var(--color-text-tertiary); }

/* 卡片式 KB 列表 */
.fp-kb-cards {
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
  padding: 4px;
  flex: 1;
  min-height: 0;
}
.fp-kb-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 8px;
  border: 1px solid var(--color-border);
  background: var(--color-bg-secondary);
  cursor: pointer;
  transition: all 0.2s;
}
.fp-kb-card:hover { border-color: var(--color-primary); background: var(--color-bg-hover); }
.fp-kb-card.active { border-color: var(--color-primary); background: var(--color-primary-bg); }
.fp-kb-card-icon { width: 40px; height: 40px; border-radius: 8px; background: var(--color-bg-primary); display: flex; align-items: center; justify-content: center; flex-shrink: 0; color: var(--color-primary); }
.fp-kb-card-info { flex: 1; min-width: 0; }
.fp-kb-card-name { font-size: 14px; font-weight: 500; color: var(--color-text-primary); margin-bottom: 2px; }
.fp-kb-card-desc { font-size: 12px; color: var(--color-text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fp-kb-card-check { flex-shrink: 0; color: var(--color-primary); }
/* 右侧面板标题和提示 */
.fp-right-title {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
  margin-bottom: 12px;
}
.fp-right-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: var(--color-info-bg);
  border-radius: 8px;
  margin-bottom: 12px;
  flex-shrink: 0;
  color: var(--color-info);
  font-size: 13px;
}
/* 文档层级树 */
.fp-doc-scroll {
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 8px;
  background: var(--color-bg-secondary);
  overflow-y: auto;
  flex: 1;
  min-height: 0;
}
.fp-doc-tree-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 14px;
  color: var(--color-text-primary);
  min-width: 0;
}
.fp-doc-tree-item:hover { background: var(--color-bg-hover); }
.fp-doc-tree-item.selected { background: var(--color-primary-bg); }
.fp-item-icon { color: var(--color-text-tertiary); width: 16px; height: 16px; }

.fp-tree-expand-btn {
  width: 20px;
  height: 20px;
  border: none;
  background: transparent;
  padding: 0;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-tertiary);
  transition: all 0.2s;
  flex-shrink: 0;
}
.fp-tree-expand-btn:hover {
  color: var(--color-text-primary);
}
.fp-tree-arrow-icon {
  transition: transform 0.2s;
}
.fp-tree-arrow-icon.expanded {
  transform: rotate(90deg);
}

.fp-tree-dot {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}
.fp-doc-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* 兼容旧 doc-item 样式（默认 tab 仍在用） */
.fp-doc-list {
  flex: 1;
  overflow-y: auto;
  padding: 0 8px 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.fp-doc-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;
  font-size: 13px;
  color: var(--color-text-primary);
}
.fp-doc-item:hover { background: var(--color-bg-hover); }
.fp-doc-item.selected { background: rgba(var(--color-primary-rgb, 99, 102, 241), 0.1); color: var(--color-primary); }
.fp-doc-item.selected .fp-item-icon { color: var(--color-primary); }
.fp-doc-root { margin: 0 8px; }
.fp-doc-info { flex: 1; min-width: 0; }
.fp-doc-sub { display: block; font-size: 11px; color: var(--color-text-tertiary); margin-top: 2px; }
.fp-doc-divider { height: 1px; background: var(--color-border); margin: 6px 16px; flex-shrink: 0; }
/* Footer */
.fp-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 24px;
  border-top: 1px solid var(--color-border);
  flex-shrink: 0;
  gap: 16px;
}
.fp-footer-hint {
  font-size: 12px;
  color: var(--color-text-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}
.fp-footer-actions { display: flex; gap: 10px; flex-shrink: 0; }
.ref-warning-btn-primary {
  background: var(--color-primary, #6366f1);
  color: #fff;
}
.ref-warning-btn-primary:hover {
  opacity: 0.9;
}
.ref-warning-btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.info-tags {
  flex: 1;
}

.sidebar-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 16px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.15s;
}
.sidebar-btn:hover {
  background: var(--color-bg-secondary);
}
.sidebar-btn.btn-success {
  color: #10b981;
  border-color: rgba(16, 185, 129, 0.3);
}
.sidebar-btn.btn-success:hover {
  background: rgba(16, 185, 129, 0.1);
  border-color: #10b981;
}
.sidebar-btn-danger {
  color: #ef4444;
  border-color: rgba(239, 68, 68, 0.3);
}
.sidebar-btn-danger:hover {
  background: rgba(239, 68, 68, 0.1);
  border-color: #ef4444;
}

/* 放大预览 Modal */
.preview-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.9);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.preview-container {
  position: relative;
  max-width: 90vw;
  max-height: 90vh;
  cursor: default;
}
.preview-container img,
.preview-container video {
  max-width: 90vw;
  max-height: 90vh;
  object-fit: contain;
  border-radius: 8px;
}
.preview-close {
  position: absolute;
  top: -40px;
  right: 0;
  background: rgba(255,255,255,0.2);
  border: none;
  border-radius: 50%;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #fff;
  transition: background 0.15s;
}
.preview-close:hover { background: rgba(255,255,255,0.3); }

/* 引用警告弹窗 */
.ref-warning-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3000;
}
.ref-warning-dialog {
  background: var(--color-bg-primary, #fff);
  border-radius: 12px;
  padding: 24px;
  min-width: 380px;
  max-width: 480px;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.2);
}
.ref-warning-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}
.ref-warning-icon {
  color: #f59e0b;
  flex-shrink: 0;
}
.ref-warning-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
}
.ref-warning-body {
  margin-bottom: 20px;
}
.ref-warning-desc {
  font-size: 13px;
  color: var(--color-text-secondary);
  margin: 0 0 12px;
  line-height: 1.5;
}
.ref-warning-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 200px;
  overflow-y: auto;
}
.ref-warning-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--color-bg-secondary, #f5f5f5);
  border-radius: 6px;
  font-size: 13px;
  color: var(--color-text-primary);
}
.ref-warning-item-link {
  cursor: pointer;
  transition: background 0.15s;
}
.ref-warning-item-link:hover {
  background: var(--color-bg-hover, #e8e8e8);
}
.ref-item-title {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ref-item-tag {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
  background: rgba(245, 158, 11, 0.12);
  color: #d97706;
  flex-shrink: 0;
  font-weight: 500;
}
.ref-item-link-icon {
  color: var(--color-text-tertiary);
  flex-shrink: 0;
  opacity: 0;
  transition: opacity 0.15s;
}
.ref-warning-item-link:hover .ref-item-link-icon {
  opacity: 1;
}
.ref-item-icon {
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}
.ref-warning-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
.ref-warning-btn {
  padding: 8px 18px;
  font-size: 14px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  transition: all 0.15s;
  font-weight: 500;
}
.ref-warning-btn-cancel {
  background: var(--color-bg-secondary, #f3f4f6);
  color: var(--color-text-primary);
}
.ref-warning-btn-cancel:hover {
  background: var(--color-bg-hover, #e5e7eb);
}
.ref-warning-btn-danger {
  background: #ef4444;
  color: #fff;
}
.ref-warning-btn-danger:hover {
  background: #dc2626;
}
/* 压缩图片按钮 */
.sidebar-btn-compress {
  color: var(--color-primary, #6366f1);
  border-color: rgba(var(--color-primary-rgb, 99, 102, 241), 0.3);
}
.sidebar-btn-compress:hover {
  background: rgba(var(--color-primary-rgb, 99, 102, 241), 0.08);
  border-color: var(--color-primary, #6366f1);
}

/* 压缩弹窗 */
.compress-dialog {
  background: var(--color-bg-primary, #fff);
  border-radius: 14px;
  padding: 24px;
  width: 360px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
}
.compress-dialog-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}
.compress-dialog-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
}
.compress-original-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  background: var(--color-bg-secondary);
  border-radius: 8px;
  margin-bottom: 16px;
}
.compress-info-label {
  font-size: 13px;
  color: var(--color-text-secondary);
}
.compress-info-value {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-primary);
}
.compress-presets {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 14px;
}
.compress-preset-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-radius: 10px;
  border: 1.5px solid var(--color-border);
  background: var(--color-bg-primary);
  cursor: pointer;
  transition: all 0.15s;
  text-align: left;
  gap: 12px;
}
.compress-preset-btn:hover {
  border-color: var(--color-primary, #6366f1);
  background: rgba(var(--color-primary-rgb, 99, 102, 241), 0.04);
}
.compress-preset-btn.active {
  border-color: var(--color-primary, #6366f1);
  background: rgba(var(--color-primary-rgb, 99, 102, 241), 0.08);
}
.compress-preset-btn.is-bigger {
  opacity: 0.55;
}
.preset-left {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.preset-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  flex-shrink: 0;
}
.preset-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-primary);
}
.compress-preset-btn.active .preset-name {
  color: var(--color-primary, #6366f1);
}
.preset-desc {
  font-size: 12px;
  color: var(--color-text-tertiary);
}
.compress-preset-btn.active .preset-desc {
  color: var(--color-primary, #6366f1);
  opacity: 0.8;
}
.preset-size {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text-primary);
}
.compress-preset-btn.active .preset-size {
  color: var(--color-primary, #6366f1);
}
.preset-save {
  font-size: 11px;
  color: #10b981;
  font-weight: 500;
}
.preset-size-warn {
  font-size: 11px;
  color: #f59e0b;
  font-weight: 500;
}
/* 预估加载动画 */
.preset-size-loading {
  display: flex;
  align-items: center;
  gap: 3px;
  height: 18px;
}
.size-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--color-text-tertiary);
  animation: size-bounce 1.2s ease-in-out infinite;
}
.size-dot:nth-child(2) { animation-delay: 0.2s; }
.size-dot:nth-child(3) { animation-delay: 0.4s; }
@keyframes size-bounce {
  0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
  40% { opacity: 1; transform: scale(1.2); }
}
.compress-format-tip {
  font-size: 12px;
  color: var(--color-text-tertiary);
  margin-bottom: 20px;
  padding: 0 2px;
}
.compress-dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
.compress-confirm-btn {
  display: flex;
  align-items: center;
  gap: 8px;
}
@keyframes compress-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
.compress-loading-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #fff;
  animation: compress-pulse 1s ease-in-out infinite;
  flex-shrink: 0;
}
</style>

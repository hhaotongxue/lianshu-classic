/**
 * useMention - @ 提及功能的 composable
 *
 * 封装了 mention 的数据源配置（文档/闪念/知识库搜索+分页）、
 * 点击处理（文档跳转、闪念弹窗、知识库跳转）、
 * 以及 hover 预览状态管理。
 */
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import type { MentionConfig, MentionPageResult } from 'lianshu-editor';

// 数据源 API
import { queryDocuments, queryDocumentById } from '@/core/data/db/document-repository';
import { getFlashListAPI } from '@/api/trajectory/flash/flashApi';
import { getKnowledgeBaseListAPI } from '@/api/trajectory/knowledge-base/knowledgeBaseApi';

// Hover 预览组件类型
import type MentionHoverPreview from './MentionHoverPreview.vue';

export interface HoverData {
    type: string;
    id: string;
    label: string;
    rect: { top: number; bottom: number; left: number; right: number; width: number; height: number };
}

const MENTION_PAGE_SIZE = 10;

export function useMention() {
    const router = useRouter();

    // ============ 数据源配置 ============

    const mentionConfig: MentionConfig = {
        items: {
            // 文档搜索 — 本地数据库，按标题模糊匹配，分页
            document: async (query: string, page: number): Promise<MentionPageResult> => {
                try {
                    const allDocs = await queryDocuments({ deleted: false });
                    const filtered = query
                        ? allDocs.filter(d => d.title && d.title.toLowerCase().includes(query.toLowerCase()))
                        : allDocs;
                    const start = (page - 1) * MENTION_PAGE_SIZE;
                    const paged = filtered.slice(start, start + MENTION_PAGE_SIZE);
                    return {
                        items: paged.map(d => ({
                            id: d.id,
                            label: d.title || '无标题',
                            type: 'document' as const,
                            description: d.summary || undefined,
                        })),
                        hasMore: start + MENTION_PAGE_SIZE < filtered.length,
                    };
                } catch (e) {
                    console.error('[Mention] 搜索文档失败:', e);
                    return { items: [], hasMore: false };
                }
            },

            // 闪念搜索 — getFlashListAPI（支持分页），客户端过滤标题
            flash: async (query: string, page: number): Promise<MentionPageResult> => {
                try {
                    const res = await getFlashListAPI({
                        pageNum: query ? 1 : page,
                        pageSize: query ? 200 : MENTION_PAGE_SIZE,
                    });
                    if (res.code !== 200 || !res.data) return { items: [], hasMore: false };

                    let flashList = res.data;
                    if (query) {
                        flashList = flashList.filter(f =>
                            (f.title && f.title.toLowerCase().includes(query.toLowerCase())) ||
                            (f.content && f.content.toLowerCase().includes(query.toLowerCase()))
                        );
                        const start = (page - 1) * MENTION_PAGE_SIZE;
                        const paged = flashList.slice(start, start + MENTION_PAGE_SIZE);
                        return {
                            items: paged.map(f => ({
                                id: f.id!,
                                label: f.title || f.content?.substring(0, 30) || '无标题闪念',
                                type: 'flash' as const,
                                description: f.createTime
                                    ? new Date(f.createTime).toLocaleDateString('zh-CN')
                                    : undefined,
                            })),
                            hasMore: start + MENTION_PAGE_SIZE < flashList.length,
                        };
                    }

                    return {
                        items: flashList.map(f => ({
                            id: f.id!,
                            label: f.title || f.content?.substring(0, 30) || '无标题闪念',
                            type: 'flash' as const,
                            description: f.createTime
                                ? new Date(f.createTime).toLocaleDateString('zh-CN')
                                : undefined,
                        })),
                        hasMore: flashList.length === MENTION_PAGE_SIZE,
                    };
                } catch (e) {
                    console.error('[Mention] 搜索闪念失败:', e);
                    return { items: [], hasMore: false };
                }
            },

            // 知识库搜索 — 获取全部列表，按名称过滤，客户端分页
            knowledgeBase: async (query: string, page: number): Promise<MentionPageResult> => {
                try {
                    const res = await getKnowledgeBaseListAPI({});
                    if (res.code !== 200 || !res.data) return { items: [], hasMore: false };

                    const filtered = query
                        ? res.data.filter(kb => kb.name && kb.name.toLowerCase().includes(query.toLowerCase()))
                        : res.data;
                    const start = (page - 1) * MENTION_PAGE_SIZE;
                    const paged = filtered.slice(start, start + MENTION_PAGE_SIZE);
                    return {
                        items: paged.map(kb => ({
                            id: kb.id!,
                            label: kb.name || '未命名知识库',
                            type: 'knowledgeBase' as const,
                            description: kb.description || undefined,
                        })),
                        hasMore: start + MENTION_PAGE_SIZE < filtered.length,
                    };
                } catch (e) {
                    console.error('[Mention] 搜索知识库失败:', e);
                    return { items: [], hasMore: false };
                }
            },
        },
    };

    // ============ 闪念预览弹窗 ============

    const flashPreviewVisible = ref(false);
    const flashPreviewId = ref('');

    // ============ 点击处理 ============

    const handleMentionClick = async (data: { type: string; id: string; label: string }) => {
        console.log('[Mention] 点击:', data);
        switch (data.type) {
            case 'document':
                try {
                    const doc = await queryDocumentById(data.id);
                    if (doc && doc.knowledge_base_id) {
                        router.push({
                            path: `/cultivation/knowledge-base/${doc.knowledge_base_id}`,
                            query: { documentId: data.id },
                        });
                    } else {
                        console.warn('[Mention] 未找到文档或文档无知识库:', data.id);
                    }
                } catch (e) {
                    console.error('[Mention] 查找文档失败:', e);
                }
                break;
            case 'flash':
                flashPreviewId.value = data.id;
                flashPreviewVisible.value = true;
                break;
            case 'knowledgeBase':
                router.push(`/cultivation/knowledge-base/${data.id}`);
                break;
        }
    };

    // ============ Hover 预览 ============

    const hoverPreviewRef = ref<InstanceType<typeof MentionHoverPreview>>();
    const hoverPreviewVisible = ref(false);
    const hoverPreviewData = ref<HoverData | null>(null);
    let hoverHideTimer: ReturnType<typeof setTimeout> | null = null;

    const handleMentionHover = (data: HoverData) => {
        if (hoverHideTimer) {
            clearTimeout(hoverHideTimer);
            hoverHideTimer = null;
        }
        hoverPreviewData.value = data;
        hoverPreviewVisible.value = true;
    };

    const handleMentionHoverEnd = () => {
        hoverHideTimer = setTimeout(() => {
            if (!hoverPreviewRef.value?.isMouseInPreview) {
                hoverPreviewVisible.value = false;
            }
        }, 200);
    };

    return {
        // 配置
        mentionConfig,
        // 点击
        handleMentionClick,
        // 闪念预览
        flashPreviewVisible,
        flashPreviewId,
        // Hover 预览
        hoverPreviewRef,
        hoverPreviewVisible,
        hoverPreviewData,
        handleMentionHover,
        handleMentionHoverEnd,
    };
}

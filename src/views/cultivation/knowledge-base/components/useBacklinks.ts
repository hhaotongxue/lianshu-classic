import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { queryBacklinksByTargetId } from '@/core/data/db/document-backlink-repository';
import { queryDocumentById } from '@/core/data/db/document-repository';

export function useBacklinks() {
  const router = useRouter();
  const backlinks = ref<Array<{ id: string; title: string }>>([]);

  const loadBacklinks = async (id: string) => {
    try {
      const result = await queryBacklinksByTargetId(id);
      backlinks.value = result.map(item => ({
        id: item.source_id,
        title: item.source_title || '无标题文档'
      }));
    } catch (err) {
      console.error('加载反向链接失败', err);
    }
  };

  const handleBacklinkClick = async (id: string) => {
    try {
      const doc = await queryDocumentById(id);
      if (doc && doc.knowledge_base_id) {
        router.push({
          path: `/cultivation/knowledge-base/${doc.knowledge_base_id}`,
          query: { documentId: id }
        });
      } else {
        console.warn('跳转失败: 未找到对应的知识库ID', id);
      }
    } catch (err) {
      console.error('跳转失败', err);
    }
  };

  return { backlinks, loadBacklinks, handleBacklinkClick };
}

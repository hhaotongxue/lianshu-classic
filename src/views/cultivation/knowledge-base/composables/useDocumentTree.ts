/**
 * useDocumentTree - 文档树构建和管理
 *
 * 负责：
 * - 文档列表获取
 * - 树形结构构建
 * - 文档排序
 */

import { ref, computed, type Ref } from 'vue';
import { getDocumentListAPI } from '@/api/trajectory/document/documentApi';

export interface Document {
  id: string;
  title: string;
  parentId?: string | null;
  sort: number;
  createTime?: string;
  updateTime?: string;
  children?: Document[];
  [key: string]: any;
}

export function useDocumentTree(knowledgeBaseId: Ref<string>) {
  const documents = ref<Document[]>([]);
  const loading = ref(false);

  /**
   * 获取文档列表
   */
  const fetchDocuments = async () => {
    if (!knowledgeBaseId.value) return;

    loading.value = true;
    try {
      const response = await getDocumentListAPI({
        knowledgeBaseId: knowledgeBaseId.value,
      });

      if (response.code === 200 && response.data) {
        documents.value = response.data;
      }
    } catch (err) {
      console.error('[useDocumentTree] 获取文档列表失败:', err);
    } finally {
      loading.value = false;
    }
  };

  /**
   * 构建树形结构
   */
  const buildTree = (docs: Document[]): Document[] => {
    if (!docs || docs.length === 0) return [];

    // 复制数组，避免修改原始数据
    const docsCopy = docs.map(doc => ({ ...doc, children: [] }));

    // 创建 ID 映射
    const docMap = new Map<string, Document>();
    docsCopy.forEach(doc => docMap.set(doc.id, doc));

    // 构建树
    const rootDocs: Document[] = [];

    docsCopy.forEach(doc => {
      const parentId = doc.parentId || '0';
      if (parentId === '0' || parentId === '' || !parentId) {
        rootDocs.push(doc);
      } else {
        const parent = docMap.get(parentId);
        if (parent) {
          if (!parent.children) parent.children = [];
          parent.children.push(doc);
        } else {
          // 父节点不存在，作为根节点
          rootDocs.push(doc);
        }
      }
    });

    // 排序
    const sortDocs = (docs: Document[]) => {
      docs.sort((a, b) => {
        if (a.sort !== b.sort) return a.sort - b.sort;
        return new Date(b.createTime || 0).getTime() - new Date(a.createTime || 0).getTime();
      });
      docs.forEach(doc => {
        if (doc.children && doc.children.length > 0) {
          sortDocs(doc.children);
        }
      });
    };

    sortDocs(rootDocs);
    return rootDocs;
  };

  /**
   * 树形结构（计算属性）
   */
  const tree = computed(() => buildTree(documents.value));

  /**
   * 扁平化树形结构
   */
  const flattenTree = (docs: Document[]): Document[] => {
    const result: Document[] = [];
    const traverse = (nodes: Document[]) => {
      nodes.forEach(node => {
        result.push(node);
        if (node.children && node.children.length > 0) {
          traverse(node.children);
        }
      });
    };
    traverse(docs);
    return result;
  };

  /**
   * 根据 ID 查找文档
   */
  const findDocumentById = (id: string, docs?: Document[]): Document | null => {
    const searchDocs = docs || tree.value;
    for (const doc of searchDocs) {
      if (doc.id === id) return doc;
      if (doc.children && doc.children.length > 0) {
        const found = findDocumentById(id, doc.children);
        if (found) return found;
      }
    }
    return null;
  };

  /**
   * 获取文档路径（面包屑）
   */
  const getDocumentPath = (id: string): Document[] => {
    const path: Document[] = [];
    const findPath = (docs: Document[], targetId: string): boolean => {
      for (const doc of docs) {
        path.push(doc);
        if (doc.id === targetId) return true;
        if (doc.children && doc.children.length > 0) {
          if (findPath(doc.children, targetId)) return true;
        }
        path.pop();
      }
      return false;
    };
    findPath(tree.value, id);
    return path;
  };

  /**
   * 乐观更新：批量更新文档排序和层级
   * @param updates 数组，每项包含 { id, sort, parentId }
   */
  const batchUpdateDocumentsOptimistic = (updates: Array<{ id: string; sort: number; parentId?: string | null }>) => {
    updates.forEach(({ id, sort, parentId }) => {
      const doc = documents.value.find(d => d.id === id);
      if (doc) {
        doc.sort = sort;
        if (parentId !== undefined) {
          doc.parentId = parentId;
        }
      }
    });
  };

  return {
    // 状态
    documents,
    tree,
    loading,

    // 方法
    fetchDocuments,
    buildTree,
    flattenTree,
    findDocumentById,
    getDocumentPath,

    // 乐观更新方法
    batchUpdateDocumentsOptimistic,
  };
}

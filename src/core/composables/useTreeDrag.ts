import { ref, Ref } from 'vue';

/**
 * 拖拽位置类型
 */
export type DropPosition =
    | { type: 'before'; targetId: string }
    | { type: 'after'; targetId: string }
    | { type: 'into'; targetId: string };

/**
 * 树形节点接口
 */
export interface TreeNode {
    id: string;
    parentId?: string;
    children?: TreeNode[];
    [key: string]: any;
}

/**
 * 自定义树形拖拽 Composable
 * 基于 LianshuMac 的实现逻辑
 */
export function useTreeDrag<T extends TreeNode>(
    treeData: Ref<T[]>,
    options?: {
        maxDepth?: number;
        onSave?: () => void;
    }
) {
    const maxDepth = options?.maxDepth || 10;

    // 拖拽状态
    const draggedNode = ref<T | null>(null);
    const dropPosition = ref<DropPosition | null>(null);
    const dropTargetId = ref<string | null>(null);

    /**
     * 递归移除节点
     */
    function removeNodeRecursively(nodes: T[], nodeId: string): {
        result: T[];
        removed: T | null
    } {
        let removed: T | null = null;
        const result: T[] = [];

        for (let node of nodes) {
            if (node.id === nodeId) {
                removed = { ...node };
                continue; // 跳过此节点（移除）
            }

            // 递归处理子节点
            const nodeCopy = { ...node };
            if (nodeCopy.children && nodeCopy.children.length > 0) {
                const childResult = removeNodeRecursively(
                    nodeCopy.children as T[],
                    nodeId
                );
                nodeCopy.children = childResult.result as any;
                if (childResult.removed) {
                    removed = childResult.removed;
                }
            }

            result.push(nodeCopy as T);
        }

        return { result, removed };
    }

    /**
     * 在目标节点前插入
     */
    function insertBefore(nodes: T[], movedNode: T, targetId: string): T[] {
        const result: T[] = [];

        for (let node of nodes) {
            // 找到目标，在其前面插入
            if (node.id === targetId) {
                const nodeToInsert = { ...movedNode };
                nodeToInsert.parentId = node.parentId; // 设置为同级
                result.push(nodeToInsert as T);
            }

            // 递归处理子节点
            const nodeCopy = { ...node };
            if (nodeCopy.children && nodeCopy.children.length > 0) {
                nodeCopy.children = insertBefore(
                    nodeCopy.children as T[],
                    movedNode,
                    targetId
                ) as any;
            }

            result.push(nodeCopy as T);
        }

        return result;
    }

    /**
     * 在目标节点后插入
     */
    function insertAfter(nodes: T[], movedNode: T, targetId: string): T[] {
        const result: T[] = [];

        for (let node of nodes) {
            // 先添加当前节点
            const nodeCopy = { ...node };
            if (nodeCopy.children && nodeCopy.children.length > 0) {
                nodeCopy.children = insertAfter(
                    nodeCopy.children as T[],
                    movedNode,
                    targetId
                ) as any;
            }
            result.push(nodeCopy as T);

            // 找到目标，在其后面插入
            if (node.id === targetId) {
                const nodeToInsert = { ...movedNode };
                nodeToInsert.parentId = node.parentId; // 设置为同级
                result.push(nodeToInsert as T);
            }
        }

        return result;
    }

    /**
     * 插入为目标节点的子节点
     */
    function insertInto(nodes: T[], movedNode: T, parentId: string): T[] {
        const result: T[] = [];

        for (let node of nodes) {
            const nodeCopy = { ...node };

            // 先递归处理子节点
            if (nodeCopy.children && nodeCopy.children.length > 0) {
                nodeCopy.children = insertInto(
                    nodeCopy.children as T[],
                    movedNode,
                    parentId
                ) as any;
            }

            // 找到目标父节点后，插入到 children 末尾
            if (nodeCopy.id === parentId) {
                const nodeToInsert = { ...movedNode };
                nodeToInsert.parentId = parentId;

                if (!nodeCopy.children) {
                    nodeCopy.children = [] as any;
                }
                (nodeCopy.children as T[]).push(nodeToInsert as T);
            }

            result.push(nodeCopy as T);
        }

        return result;
    }

    /**
     * 检查是否会造成循环引用
     */
    function wouldCreateCycle(nodeId: string, newParentId: string): boolean {
        return isDescendant(nodeId, newParentId, treeData.value);
    }

    /**
     * 检查 childId 是否是 parentId 的子孙
     */
    function isDescendant(parentId: string, childId: string, nodes: T[]): boolean {
        for (const node of nodes) {
            if (node.id === parentId) {
                return hasDescendant(childId, node);
            }

            if (node.children && node.children.length > 0) {
                if (isDescendant(parentId, childId, node.children as T[])) {
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * 检查节点是否包含指定子孙
     */
    function hasDescendant(childId: string, node: T): boolean {
        if (!node.children || node.children.length === 0) return false;

        for (const child of node.children as T[]) {
            if (child.id === childId) return true;
            if (hasDescendant(childId, child)) return true;
        }
        return false;
    }

    /**
     * 计算节点深度
     */
    function calculateDepth(nodeId: string, nodes: T[], currentDepth = 0): number {
        for (const node of nodes) {
            if (node.id === nodeId) {
                return currentDepth;
            }

            if (node.children && node.children.length > 0) {
                const depth = calculateDepth(nodeId, node.children as T[], currentDepth + 1);
                if (depth > currentDepth) return depth;
            }
        }
        return currentDepth;
    }

    /**
     * 执行移动操作
     */
    function moveNode(position: DropPosition) {
        if (!draggedNode.value) return;

        const draggedId = draggedNode.value.id;

        console.log('🔄 开始移动节点:', {
            被拖动节点: draggedNode.value.title,
            目标节点ID: position.targetId,
            位置类型: position.type === 'before' ? '前面（同级）' : position.type === 'after' ? '后面（同级）' : '内部（子节点）'
        });

        // 保存原始树数据，以便出错时恢复
        const originalTree = JSON.parse(JSON.stringify(treeData.value));

        try {
            // 安全检查
            if (position.type === 'into') {
                if (wouldCreateCycle(draggedId, position.targetId)) {
                    console.warn('❌ 检测到循环引用，操作取消');
                    return;
                }

                const targetDepth = calculateDepth(position.targetId, treeData.value);
                if (targetDepth >= maxDepth) {
                    console.warn(`❌ 已达到最大嵌套层级（${maxDepth}层）`);
                    return;
                }
            }

            // 1. 移除节点
            const { result: afterRemove, removed } = removeNodeRecursively(
                treeData.value,
                draggedId
            );

            if (!removed) {
                console.error('❌ 未找到被拖拽的节点');
                return;
            }

            // 2. 根据位置类型插入
            let newTree: T[];
            switch (position.type) {
                case 'before':
                    newTree = insertBefore(afterRemove, removed, position.targetId);
                    break;
                case 'after':
                    newTree = insertAfter(afterRemove, removed, position.targetId);
                    break;
                case 'into':
                    newTree = insertInto(afterRemove, removed, position.targetId);
                    break;
            }

            // 验证新树中是否包含被移动的节点
            const findNodeInTree = (nodes: T[], id: string): boolean => {
                for (const node of nodes) {
                    if (node.id === id) return true;
                    if (node.children && findNodeInTree(node.children as T[], id)) return true;
                }
                return false;
            };

            if (!findNodeInTree(newTree, draggedId)) {
                console.error('❌ 移动后节点丢失，恢复原始状态');
                treeData.value = originalTree;
                return;
            }

            // 3. 更新树数据
            treeData.value = newTree;

            // 4. 触发保存
            options?.onSave?.();

            console.log('✅ 节点移动完成');
        } catch (error) {
            console.error('❌ 移动节点时发生错误，恢复原始状态:', error);
            treeData.value = originalTree;
        }
    }

    /**
     * 计算拖拽位置（基于鼠标坐标）
     * 规则：
     * - 上 25%：插入到前面（显示上方插入线）
     * - 下 25%：插入到后面（显示下方插入线）
     * - 中间 50%：成为子节点（高亮整个节点）
     */
    function calculateDropPosition(
        event: DragEvent,
        targetId: string,
        targetRect: DOMRect
    ): DropPosition {
        const y = event.clientY - targetRect.top;
        const height = targetRect.height;

        // 垂直位置百分比
        const percentage = y / height;

        let position: DropPosition;

        // 上 25%：插入到前面
        if (percentage < 0.25) {
            position = { type: 'before', targetId };
        }
        // 下 25%：插入到后面
        else if (percentage > 0.75) {
            position = { type: 'after', targetId };
        }
        // 中间 50%：成为子节点
        else {
            position = { type: 'into', targetId };
        }

        // 调试输出（降低频率，避免刷屏）
        if (Math.random() < 0.05) {
            console.log('📍 拖动位置:', {
                垂直百分比: `${(percentage * 100).toFixed(0)}%`,
                判定结果: position.type === 'before' ? '⬆️  插入前面' : position.type === 'after' ? '⬇️  插入后面' : '➡️  成为子节点'
            });
        }

        return position;
    }

    return {
        // 状态
        draggedNode,
        dropPosition,
        dropTargetId,

        // 方法
        moveNode,
        calculateDropPosition,

        // 导出辅助函数供外部使用
        removeNodeRecursively,
        wouldCreateCycle,
    };
}

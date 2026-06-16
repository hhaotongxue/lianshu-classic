/**
 * 知识图谱 - Mock 数据
 * Growth / Knowledge Graph Mock Data
 */

export interface SkillNode {
    id: string;
    name: string;
    category: 'lian-ti' | 'lian-ji' | 'lian-shen';
    level: number; // 0-100 熟练度
    createdAt: string; // ISO date
    description?: string;
    notes?: SkillNote[];
}

export interface SkillNote {
    id: string;
    title: string;
    date: string;
    summary: string;
    link?: string;
}

export interface SkillLink {
    source: string;
    target: string;
    strength: number; // 0-1
}

export interface GraphData {
    nodes: SkillNode[];
    links: SkillLink[];
}

// 技能类别配置
export const categoryConfig = {
    'lian-ti': {
        label: '炼体',
        color: '#00C896',
        description: '健康、运动、身体相关技能'
    },
    'lian-ji': {
        label: '炼技',
        color: '#0ea5e9',
        description: '编程、工具、技术相关技能'
    },
    'lian-shen': {
        label: '炼神',
        color: '#a855f7',
        description: '思维、创意、心智相关技能'
    }
};

// Mock 技能节点数据
export const mockNodes: SkillNode[] = [
    // 炼技类 - 编程技术
    {
        id: 'vue',
        name: 'Vue.js',
        category: 'lian-ji',
        level: 85,
        createdAt: '2024-06-01',
        description: 'Vue 3 组合式 API、响应式系统',
        notes: [
            { id: 'n1', title: '掌握 Composition API', date: '2024-12-15', summary: '完成了 Vue 3 组合式 API 的系统学习' },
            { id: 'n2', title: '自定义 Hook 实践', date: '2025-01-05', summary: '封装了 useWebSocket、useAuth 等业务 Hook' }
        ]
    },
    {
        id: 'typescript',
        name: 'TypeScript',
        category: 'lian-ji',
        level: 78,
        createdAt: '2024-07-15',
        description: '类型体操、泛型编程',
        notes: [
            { id: 'n3', title: '类型体操练习', date: '2024-11-20', summary: '完成 type-challenges 50道题' }
        ]
    },
    {
        id: 'rust',
        name: 'Rust',
        category: 'lian-ji',
        level: 45,
        createdAt: '2024-10-01',
        description: '内存安全、所有权系统',
        notes: [
            { id: 'n4', title: 'Rust 入门', date: '2024-10-15', summary: '完成 Rust Book 前10章' }
        ]
    },
    {
        id: 'tauri',
        name: 'Tauri',
        category: 'lian-ji',
        level: 60,
        createdAt: '2024-11-01',
        description: '跨平台桌面应用开发'
    },
    {
        id: 'd3',
        name: 'D3.js',
        category: 'lian-ji',
        level: 40,
        createdAt: '2025-01-10',
        description: '数据可视化'
    },

    // 炼神类 - 思维能力
    {
        id: 'prompt-engineering',
        name: 'Prompt Engineering',
        category: 'lian-shen',
        level: 72,
        createdAt: '2024-08-01',
        description: 'AI 提示词工程、思维链',
        notes: [
            { id: 'n5', title: 'Claude 最佳实践', date: '2025-01-08', summary: '整理了 Claude 系统提示词模板' },
            { id: 'n6', title: 'CoT 思维链实验', date: '2025-01-12', summary: '测试了不同的思维链提示策略' }
        ]
    },
    {
        id: 'system-thinking',
        name: '系统思维',
        category: 'lian-shen',
        level: 55,
        createdAt: '2024-09-01',
        description: '全局视角、反馈循环'
    },
    {
        id: 'writing',
        name: '写作',
        category: 'lian-shen',
        level: 68,
        createdAt: '2024-05-01',
        description: '技术写作、表达能力',
        notes: [
            { id: 'n7', title: '日更挑战', date: '2025-01-01', summary: '开始每日写作挑战' }
        ]
    },
    {
        id: 'learning',
        name: '学习方法论',
        category: 'lian-shen',
        level: 65,
        createdAt: '2024-04-01',
        description: '费曼技巧、刻意练习'
    },

    // 炼体类 - 身体健康
    {
        id: 'running',
        name: '跑步',
        category: 'lian-ti',
        level: 50,
        createdAt: '2024-03-01',
        description: '有氧耐力训练'
    },
    {
        id: 'meditation',
        name: '冥想',
        category: 'lian-ti',
        level: 35,
        createdAt: '2024-12-01',
        description: '正念冥想、专注力训练',
        notes: [
            { id: 'n8', title: '冥想21天', date: '2025-01-10', summary: '完成连续21天冥想挑战' }
        ]
    },
    {
        id: 'sleep',
        name: '睡眠管理',
        category: 'lian-ti',
        level: 42,
        createdAt: '2024-11-15',
        description: '睡眠质量优化'
    }
];

// Mock 技能关联数据
export const mockLinks: SkillLink[] = [
    // Vue 生态链
    { source: 'vue', target: 'typescript', strength: 0.9 },
    { source: 'vue', target: 'tauri', strength: 0.7 },

    // Tauri 生态
    { source: 'tauri', target: 'rust', strength: 0.8 },
    { source: 'tauri', target: 'typescript', strength: 0.6 },

    // 可视化技术链
    { source: 'vue', target: 'd3', strength: 0.5 },
    { source: 'typescript', target: 'd3', strength: 0.4 },

    // AI 相关
    { source: 'prompt-engineering', target: 'system-thinking', strength: 0.7 },
    { source: 'prompt-engineering', target: 'writing', strength: 0.6 },
    { source: 'prompt-engineering', target: 'typescript', strength: 0.4 },

    // 学习方法论连接
    { source: 'learning', target: 'writing', strength: 0.7 },
    { source: 'learning', target: 'system-thinking', strength: 0.8 },
    { source: 'learning', target: 'meditation', strength: 0.5 },

    // 健康生活链
    { source: 'running', target: 'sleep', strength: 0.6 },
    { source: 'meditation', target: 'sleep', strength: 0.7 },
    { source: 'meditation', target: 'system-thinking', strength: 0.5 }
];

// 完整的图谱数据
export const mockGraphData: GraphData = {
    nodes: mockNodes,
    links: mockLinks
};

// 根据时间过滤节点
export function filterNodesByDate(data: GraphData, beforeDate: string): GraphData {
    const filteredNodes = data.nodes.filter(node => node.createdAt <= beforeDate);
    const nodeIds = new Set(filteredNodes.map(n => n.id));
    const filteredLinks = data.links.filter(
        link => nodeIds.has(link.source as string) && nodeIds.has(link.target as string)
    );
    return { nodes: filteredNodes, links: filteredLinks };
}

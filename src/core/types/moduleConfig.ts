/**
 * 模块配置类型定义
 * 用于主页和菜单栏的模块化配置
 */

import type { Component } from 'vue';

/**
 * 模块ID枚举
 * 统一使用大写英文单词作为模块标识
 */
export enum ModuleId {
  // 固定模块（不可配置）
  HOME = 'HOME',
  // FLASH removed - fixed in UI
  READING = 'READING',

  // 可配置模块
  WORLD_NEWS = 'WORLD_NEWS',
  TAG = 'TAG',
  FAVORITE = 'FAVORITE',
  TRAJECTORY = 'TRAJECTORY',
  MULTIVERSE = 'MULTIVERSE',
  CHECK_IN = 'CHECK_IN',
  SELF_MEDIA = 'SELF_MEDIA',
  MATERIALS = 'MATERIALS',
  TODAY_WORK = 'TODAY_WORK',
  POMODORO = 'POMODORO',
}

/**
 * 模块定义
 */
export interface ModuleDefinition {
  id: ModuleId;
  name: string;
  icon: string; // lucide icon name
  route: string; // 详情页路由
  description?: string;
  isFixed: boolean; // 是否固定（不可隐藏）
  defaultInMenu: boolean; // 默认是否在菜单栏显示
  defaultInHome: boolean; // 默认是否在主页显示
  homeComponent?: Component; // 主页概览组件
}

/**
 * 用户模块配置
 */
export interface UserModuleConfig {
  // 菜单栏配置
  menuModules: {
    id: ModuleId;
    visible: boolean;
    order: number;
  }[];

  // 主页配置
  homeModules: {
    id: ModuleId;
    visible: boolean;
    order: number;
  }[];
}

/**
 * 所有模块定义（写死在代码中）
 */
export const MODULE_DEFINITIONS: Record<ModuleId, ModuleDefinition> = {
  // 固定模块
  [ModuleId.HOME]: {
    id: ModuleId.HOME,
    name: '主页',
    icon: 'Sun',
    route: '/cultivation/home',
    isFixed: true,
    defaultInMenu: true,
    defaultInHome: false,
  },



  [ModuleId.READING]: {
    id: ModuleId.READING,
    name: '读书',
    icon: 'SwatchBook',
    route: '/cultivation/reading',
    isFixed: false,
    defaultInMenu: true,
    defaultInHome: true,
  },

  [ModuleId.MULTIVERSE]: {
    id: ModuleId.MULTIVERSE,
    name: '多元宇宙',
    icon: 'Globe',
    route: '/cultivation/multiverse',
    description: '探索多元宇宙',
    isFixed: false,
    defaultInMenu: false,
    defaultInHome: false,
  },

  // 可配置模块
  [ModuleId.WORLD_NEWS]: {
    id: ModuleId.WORLD_NEWS,
    name: '推送',
    icon: 'Newspaper',
    route: '/cultivation/world-news',
    description: '查看世界新闻推送',
    isFixed: false,
    defaultInMenu: true,
    defaultInHome: true,
  },

  [ModuleId.TAG]: {
    id: ModuleId.TAG,
    name: '标签',
    icon: 'Tag',
    route: '/cultivation/tags',
    description: '管理你的标签',
    isFixed: false,
    defaultInMenu: true,
    defaultInHome: true,
  },

  [ModuleId.FAVORITE]: {
    id: ModuleId.FAVORITE,
    name: '收藏',
    icon: 'Star',
    route: '/cultivation/favorites',
    description: '查看收藏的内容',
    isFixed: false,
    defaultInMenu: true,
    defaultInHome: true,
  },

  [ModuleId.TRAJECTORY]: {
    id: ModuleId.TRAJECTORY,
    name: '轨迹',
    icon: 'TrendingUp',
    route: '/cultivation/trajectory',
    description: '查看成长数据',
    isFixed: false,
    defaultInMenu: true,
    defaultInHome: true,
  },

  [ModuleId.CHECK_IN]: {
    id: ModuleId.CHECK_IN,
    name: '打卡',
    icon: 'CalendarCheck',
    route: '/cultivation/check-in',
    description: '每日打卡习惯',
    isFixed: false,
    defaultInMenu: true,
    defaultInHome: false,
  },

  [ModuleId.SELF_MEDIA]: {
    id: ModuleId.SELF_MEDIA,
    name: '自媒体',
    icon: 'Share2',
    route: '/cultivation/self-media',
    description: '管理自媒体内容分发',
    isFixed: false,
    defaultInMenu: true,
    defaultInHome: false,
  },

  [ModuleId.MATERIALS]: {
    id: ModuleId.MATERIALS,
    name: '素材库',
    icon: 'Flower',
    route: '/cultivation/materials',
    description: '管理你的素材资源',
    isFixed: false,
    defaultInMenu: true,
    defaultInHome: false,
  },

  [ModuleId.TODAY_WORK]: {
    id: ModuleId.TODAY_WORK,
    name: '今日工作',
    icon: 'Target',
    route: '/cultivation/today-work',
    description: '主线打卡与支线闪念',
    isFixed: false,
    defaultInMenu: true,
    defaultInHome: false,
  },

  [ModuleId.POMODORO]: {
    id: ModuleId.POMODORO,
    name: '番茄钟',
    icon: 'Timer',
    route: '/cultivation/pomodoro',
    description: '专注工作，番茄计时',
    isFixed: false,
    defaultInMenu: true,
    defaultInHome: false,
  },
};

/**
 * 主页模块定义（包含一些不在 enum 中的特殊模块）
 */
export const HOME_MODULE_DEFINITIONS: Record<string, ModuleDefinition> = {
  ...MODULE_DEFINITIONS,

  // Flash 闪念 (特殊模块)
  'FLASH': {
    id: 'FLASH' as ModuleId,
    name: '闪念',
    icon: 'Lightbulb',
    route: '/cultivation/flash',
    description: '快速记录稍纵即逝的想法',
    isFixed: false,
    defaultInMenu: false,
    defaultInHome: true,
  },

  // 知识库
  'KNOWLEDGE_BASE': {
    id: 'KNOWLEDGE_BASE' as ModuleId,
    name: '知识库',
    icon: 'BookOpen',
    route: '/cultivation/knowledge-base',
    description: '管理你的知识库',
    isFixed: false,
    defaultInMenu: true,
    defaultInHome: true,
  },

  // 文档
  'DOCUMENT': {
    id: 'DOCUMENT' as ModuleId,
    name: '文档',
    icon: 'FileText',
    route: '/cultivation/knowledge-base',
    description: '最近编辑的文档',
    isFixed: false,
    defaultInMenu: false,
    defaultInHome: true,
  }
};

/**
 * 默认配置
 */
export const DEFAULT_MODULE_CONFIG: UserModuleConfig = {
  menuModules: [
    { id: ModuleId.HOME, visible: true, order: 0 },
    { id: ModuleId.WORLD_NEWS, visible: true, order: 1 },
    { id: ModuleId.TAG, visible: true, order: 2 },
    { id: ModuleId.FAVORITE, visible: true, order: 3 },
    { id: ModuleId.TRAJECTORY, visible: true, order: 4 },
    { id: ModuleId.READING, visible: true, order: 5 },
    { id: ModuleId.CHECK_IN, visible: true, order: 6 },
    { id: ModuleId.SELF_MEDIA, visible: true, order: 7 },
    { id: ModuleId.MATERIALS, visible: true, order: 8 },
    { id: ModuleId.TODAY_WORK, visible: true, order: 9 },
    { id: ModuleId.POMODORO, visible: true, order: 10 },
    // MULTIVERSE 不再出现在菜单中
  ],

  homeModules: [
    { id: 'FLASH' as ModuleId, visible: true, order: 0 },
    { id: 'KNOWLEDGE_BASE' as ModuleId, visible: true, order: 1 },
    { id: 'DOCUMENT' as ModuleId, visible: true, order: 2 },
    { id: ModuleId.READING, visible: true, order: 3 },
    { id: ModuleId.CHECK_IN, visible: true, order: 4 },
    { id: ModuleId.WORLD_NEWS, visible: true, order: 5 },
    { id: ModuleId.TAG, visible: true, order: 6 },
    { id: ModuleId.FAVORITE, visible: true, order: 7 },
    { id: ModuleId.TRAJECTORY, visible: true, order: 8 },
  ],
};

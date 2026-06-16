import {
  getResourceAudienceGroupsByResource,
  updateResourceAudienceGroupRecommend,
  upsertResourceAudienceGroup,
  softDeleteResourceAudienceGroupsByResource,
  softDeleteDocumentAudienceByKnowledgeBase,
  batchUpsertDocumentAudienceByKnowledgeBase,
  getResourceAudienceGroup
} from '@/core/data/db/resource-audience-group-repository';
import { ResponseData } from '@/api/common/commonData.ts';
import { ModuleType } from '@/core/enums/common/ModuleType';

// ==================== 类型定义 ====================

/** 受众组类型枚举 */
export enum AudienceGroupType {
  PUBLIC = 'PUBLIC',
  AUDIENCE = 'AUDIENCE'
}

/** 可见性状态 */
export type VisibilityStatus = 'PRIVATE' | 'PUBLIC' | 'AUDIENCE';

/** 受众组参数 */
export interface AudienceGroupParam {
  groupType: AudienceGroupType;
  groupValue?: string;
}

/** 受众组响应 */
export interface AudienceGroupVo {
  groupType: AudienceGroupType;
  groupValue?: string;
  displayName?: string;
}

/** 设置可见性参数 */
export interface SetVisibilityParam {
  resourceType: string;
  resourceId: string;
  audiences: AudienceGroupParam[];
}

/** 设置文档可见性参数 */
export interface SetDocumentVisibilityParam {
  documentId: string;
  audiences?: AudienceGroupParam[];
}

/** 可见性响应 */
export interface VisibilityVo {
  resourceType: string;
  resourceId: string;
  visibility: VisibilityStatus;
  audiences: AudienceGroupVo[];
  inheritParent?: boolean;
}

/** 世界选项 */
export interface WorldOption {
  id: string;
  name: string;
  memberCount: number;
}

/** 受众组类型选项 */
export interface GroupTypeOption {
  type: string;
  name: string;
  description: string;
  needValue: boolean;
}

/** 可见性选项响应 */
export interface VisibilityOptionsVo {
  groupTypes: GroupTypeOption[];
  myWorlds: WorldOption[];
}

// ==================== 本地 API ====================

/**
 * 从本地数据库获取资源可见性
 * 新逻辑：有记录且 deleted=0 表示公开或部分可见，无记录或 deleted=1 表示私有
 */
export const getVisibilityLocalAPI = async (
  resourceType: string,
  resourceId: string
): Promise<ResponseData & { data?: VisibilityVo }> => {
  try {
    const groups = await getResourceAudienceGroupsByResource(resourceType, resourceId);

    // 如果没有任何受众组，表示私有
    if (!groups || groups.length === 0) {
      return {
        code: 200,
        message: 'success',
        data: {
          resourceType,
          resourceId,
          visibility: 'PRIVATE',
          audiences: [],
          inheritParent: false
        }
      };
    }

    // 获取第一条数据（应该只有一条）
    const group = groups[0];
    let visibility: VisibilityStatus = 'PRIVATE';

    if (group.group_type === 'PUBLIC') {
      visibility = 'PUBLIC';
    } else if (group.group_type === 'AUDIENCE') {
      visibility = 'AUDIENCE';
    }

    return {
      code: 200,
      message: 'success',
      data: {
        resourceType,
        resourceId,
        visibility,
        audiences: [],
        inheritParent: false
      }
    };
  } catch (error) {
    console.error('获取可见性失败:', error);
    return {
      code: 500,
      message: '获取可见性失败'
    };
  }
};

/**
 * 设置资源可见性到本地数据库
 * 新逻辑：
 * - 设置为 PUBLIC/AUDIENCE 时，upsert 记录
 * - 设置为 PRIVATE 时，逻辑删除记录
 * - 如果是知识库，级联更新所有文档
 */
export const setVisibilityLocalAPI = async (
  data: SetVisibilityParam
): Promise<ResponseData> => {
  try {
    const { resourceType, resourceId, audiences } = data;

    console.log('📝 设置资源可见性:', { resourceType, resourceId, audiences });

    // 获取要设置的类型，默认为私有（无记录）
    const groupType = audiences && audiences.length > 0 ? audiences[0].groupType : null;

    if (!groupType || groupType === 'PRIVATE') {
      // 设置为私有：逻辑删除记录
      console.log('🔒 设置为私有，逻辑删除权限记录');
      await softDeleteResourceAudienceGroupsByResource(resourceType, resourceId);

      // 如果是知识库，级联删除所有文档的权限记录
      if (resourceType === 'KNOWLEDGE_BASE') {
        console.log('📚 级联删除知识库下所有文档的权限记录');
        await softDeleteDocumentAudienceByKnowledgeBase(resourceId);
      }
    } else {
      // 设置为公开或部分可见：upsert 记录
      console.log('🔓 设置为:', groupType);
      await upsertResourceAudienceGroup(resourceType, resourceId, groupType);

      // 如果是知识库，级联更新所有文档的权限记录
      if (resourceType === 'KNOWLEDGE_BASE') {
        console.log('📚 级联更新知识库下所有文档的权限');
        await batchUpsertDocumentAudienceByKnowledgeBase(resourceId, groupType);
      }
    }

    console.log('✅ 可见性设置完成');

    return {
      code: 200,
      message: '设置成功'
    };
  } catch (error) {
    console.error('❌ 设置可见性失败:', error);
    return {
      code: 500,
      message: '设置可见性失败'
    };
  }
};

/**
 * 设置文档可见性
 * 新逻辑：不再支持继承，直接设置文档自身的权限
 */
export const setDocumentVisibilityLocalAPI = async (
  data: SetDocumentVisibilityParam
): Promise<ResponseData> => {
  try {
    const { documentId, audiences } = data;

    console.log('📝 设置文档可见性:', { documentId, audiences });

    if (audiences && audiences.length > 0) {
      // 设置受众组
      console.log('🔄 设置受众组:', audiences);
      await setVisibilityLocalAPI({
        resourceType: ModuleType.DOCUMENT.value,
        resourceId: documentId,
        audiences
      });
      console.log('✅ 受众组设置完成');
    } else {
      // 没有受众组，设置为私有（逻辑删除）
      console.log('🔒 设置为私有');
      await softDeleteResourceAudienceGroupsByResource(ModuleType.DOCUMENT.value, documentId);
    }

    return {
      code: 200,
      message: '设置成功'
    };
  } catch (error) {
    console.error('❌ 设置文档可见性失败:', error);
    return {
      code: 500,
      message: '设置文档可见性失败'
    };
  }
};

/**
 * 获取可见性选项（本地版本，返回空数据）
 */
export const getVisibilityOptionsLocalAPI = async (): Promise<
  ResponseData & { data?: VisibilityOptionsVo }
> => {
  // 本地版本暂时返回空的世界列表
  return {
    code: 200,
    message: 'success',
    data: {
      groupTypes: [
        {
          type: 'PUBLIC',
          name: '公开',
          description: '所有人可见',
          needValue: false
        },
        {
          type: 'FRIENDS',
          name: '好友',
          description: '仅好友可见',
          needValue: false
        },
        {
          type: 'FOLLOWERS',
          name: '粉丝',
          description: '仅粉丝可见',
          needValue: false
        },
        {
          type: 'FOLLOWING',
          name: '关注',
          description: '仅关注的人可见',
          needValue: false
        }
      ],
      myWorlds: [] // 本地版本暂不支持世界
    }
  };
};

/**
 * 快捷设为公开
 */
export const setPublicLocalAPI = async (
  resourceType: string,
  resourceId: string
): Promise<ResponseData> => {
  return setVisibilityLocalAPI({
    resourceType,
    resourceId,
    audiences: [{ groupType: AudienceGroupType.PUBLIC }]
  });
};

/**
 * 快捷设为私有（逻辑删除权限记录）
 */
export const setPrivateLocalAPI = async (
  resourceType: string,
  resourceId: string
): Promise<ResponseData> => {
  try {
    await softDeleteResourceAudienceGroupsByResource(resourceType, resourceId);

    // 如果是知识库，级联删除所有文档的权限记录
    if (resourceType === 'KNOWLEDGE_BASE') {
      await softDeleteDocumentAudienceByKnowledgeBase(resourceId);
    }

    return {
      code: 200,
      message: '设置成功'
    };
  } catch (error) {
    console.error('设置私有失败:', error);
    return {
      code: 500,
      message: '设置私有失败'
    };
  }
};

/**
 * 设置推荐优先级
 */
export const setRecommendPriorityLocalAPI = async (
  resourceType: string,
  resourceId: string,
  priority: number
): Promise<ResponseData> => {
  try {
    const groups = await getResourceAudienceGroupsByResource(resourceType, resourceId);

    // 更新所有受众组的推荐值
    for (const group of groups) {
      await updateResourceAudienceGroupRecommend(group.id, priority);
    }

    return {
      code: 200,
      message: '设置成功'
    };
  } catch (error) {
    console.error('设置推荐优先级失败:', error);
    return {
      code: 500,
      message: '设置推荐优先级失败'
    };
  }
};

// ==================== 辅助函数 ====================

/**
 * 获取受众组显示名称
 */
function getGroupDisplayName(groupType: string, groupValue?: string): string {
  switch (groupType) {
    case 'PUBLIC':
      return '所有人';
    case 'AUDIENCE':
      return '部分可见';
    default:
      return groupType;
  }
}

/**
 * 新建文档时继承知识库权限
 * 如果知识库是公开/部分可见，给文档设置相同权限
 * 如果知识库是私有的，文档也是私有的（不插入记录）
 */
export const inheritKnowledgeBaseAudienceForDocument = async (
  documentId: string,
  knowledgeBaseId: string
): Promise<void> => {
  try {
    console.log('📄 新建文档，检查是否需要继承知识库权限:', { documentId, knowledgeBaseId });

    // 获取知识库的权限记录
    const kbAudience = await getResourceAudienceGroup('KNOWLEDGE_BASE', knowledgeBaseId);

    if (kbAudience && kbAudience.group_type) {
      // 知识库有权限记录（公开或部分可见），给文档设置相同权限
      console.log('📚 知识库权限:', kbAudience.group_type, '，给文档设置相同权限');
      await upsertResourceAudienceGroup('DOCUMENT', documentId, kbAudience.group_type);
    } else {
      // 知识库是私有的，文档也是私有的（不需要插入记录）
      console.log('🔒 知识库是私有的，文档也是私有的');
    }
  } catch (error) {
    console.error('❌ 继承知识库权限失败:', error);
    // 不抛出错误，避免影响文档创建
  }
};

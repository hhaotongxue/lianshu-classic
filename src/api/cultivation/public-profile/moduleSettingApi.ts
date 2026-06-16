import type { ResponseData } from '@/api/common/commonData'
import {
    getModuleSettings,
    toggleModuleVisibility,
    updateModuleSettingsSorts,
    initDefaultModuleSettings,
    type ModuleSetting
} from '@/core/data/db/module-setting-repository'

/**
 * 模块设置 VO
 */
export interface ModuleSettingVO {
    id: string
    moduleCategory: string
    moduleType: string
    isVisible: number
    sort: number
}

/**
 * 更新模块可见性参数
 */
export interface UpdateModuleVisibilityParam {
    id: string
    isVisible: number
}

/**
 * 批量更新模块排序参数
 */
export interface BatchUpdateModuleSortParam {
    moduleCategory: string
    modules: {
        id: string
        sort: number
    }[]
}

export interface ModuleSettingListData extends ResponseData {
    data: ModuleSettingVO[]
}

/**
 * 模块设置 API（云端接口，已废弃）
 */
enum MODULE_SETTING_API {
    LIST = '/module-setting/list',
    VISIBILITY = '/module-setting/visibility',
    SORT = '/module-setting/sort',
}

/**
 * 将数据库实体转换为 VO
 */
function dbToVO(dbSetting: ModuleSetting): ModuleSettingVO {
    return {
        id: dbSetting.id,
        moduleCategory: dbSetting.module_category,
        moduleType: dbSetting.module_type,
        isVisible: dbSetting.is_visible,
        sort: dbSetting.sort
    }
}

/**
 * 获取用户指定分类的模块配置列表（本地优先）
 * @param moduleCategory 模块分类（如：public_profile, sidebar_menu, homepage_content）
 */
export const getModuleSettingsAPI = async (moduleCategory: string): Promise<ModuleSettingListData> => {
    try {
        console.log('[moduleSettingApi] 从本地数据库获取模块配置:', moduleCategory)

        // 从本地数据库获取
        const dbSettings = await getModuleSettings({
            module_category: moduleCategory,
            include_deleted: false
        })

        console.log('[moduleSettingApi] 本地数据库返回:', dbSettings.length, '条记录')

        const data = dbSettings.map(dbToVO)

        return {
            code: 200,
            message: 'success',
            data
        }
    } catch (error) {
        console.error('[moduleSettingApi] 获取模块配置失败:', error)
        return {
            code: 500,
            message: '获取模块配置失败',
            data: []
        }
    }
}

/**
 * 更新模块可见性（本地优先）
 */
export const updateModuleVisibilityAPI = async (param: UpdateModuleVisibilityParam): Promise<ResponseData> => {
    try {
        console.log('[moduleSettingApi] 更新模块可见性:', param)

        // 更新本地数据库
        await toggleModuleVisibility(param.id, param.isVisible)

        console.log('[moduleSettingApi] 本地数据库更新成功')

        return {
            code: 200,
            message: 'success'
        }
    } catch (error) {
        console.error('[moduleSettingApi] 更新模块可见性失败:', error)
        return {
            code: 500,
            message: '更新失败'
        }
    }
}

/**
 * 批量更新模块排序（本地优先）
 */
export const batchUpdateModuleSortAPI = async (param: BatchUpdateModuleSortParam): Promise<ResponseData> => {
    try {
        console.log('[moduleSettingApi] 批量更新模块排序:', param)

        // 更新本地数据库
        await updateModuleSettingsSorts(param.modules)

        console.log('[moduleSettingApi] 本地数据库批量更新成功')

        return {
            code: 200,
            message: 'success'
        }
    } catch (error) {
        console.error('[moduleSettingApi] 批量更新模块排序失败:', error)
        return {
            code: 500,
            message: '更新失败'
        }
    }
}

/**
 * 模块配置管理 Composable
 * 管理主页和菜单栏的模块配置（从数据库读取）
 */

import { ref, computed } from 'vue';
import type { UserModuleConfig } from '@/core/types/moduleConfig.ts';
import { MODULE_DEFINITIONS, HOME_MODULE_DEFINITIONS, ModuleId } from '@/core/types/moduleConfig.ts';
import {
  getModuleSettings,
  toggleModuleVisibility,
  updateModuleSettingsSorts,
  type ModuleSetting
} from '@/core/data/db/module-setting-repository';

// 全局配置状态
const config = ref<UserModuleConfig>({
  menuModules: [],
  homeModules: []
});

// 加载状态
const isLoading = ref(false);

/**
 * 从数据库加载配置
 */
async function loadConfig() {
  try {
    isLoading.value = true;

    // 加载侧边栏菜单配置
    const menuSettings = await getModuleSettings({
      module_category: 'sidebar_menu'
    });

    config.value.menuModules = menuSettings.map(setting => ({
      id: setting.module_type as ModuleId,
      visible: setting.is_visible === 1,
      order: setting.sort
    }));

    // 加载主页内容配置
    const homeSettings = await getModuleSettings({
      module_category: 'homepage_content'
    });

    config.value.homeModules = homeSettings.map(setting => ({
      id: setting.module_type as ModuleId,
      visible: setting.is_visible === 1,
      order: setting.sort
    }));

    console.log('✅ 模块配置已从数据库加载');
  } catch (error) {
    console.error('❌ 加载模块配置失败:', error);
  } finally {
    isLoading.value = false;
  }
}

/**
 * 根据 module_type 和 category 查找数据库记录的 ID
 */
async function findModuleSettingId(moduleType: string, category: string): Promise<string | null> {
  try {
    const settings = await getModuleSettings({
      module_category: category
    });
    const setting = settings.find(s => s.module_type === moduleType);
    return setting?.id || null;
  } catch (error) {
    console.error('查找模块设置ID失败:', error);
    return null;
  }
}

/**
 * 模块配置管理 Hook
 */
export function useModuleConfig() {
  /**
   * 获取菜单栏可见模块（已排序）
   */
  const visibleMenuModules = computed(() => {
    return config.value.menuModules
      .filter(m => m.visible)
      .sort((a, b) => a.order - b.order)
      .map(m => MODULE_DEFINITIONS[m.id])
      .filter(Boolean);
  });

  /**
   * 获取主页可见模块（已排序）
   */
  const visibleHomeModules = computed(() => {
    return config.value.homeModules
      .filter(m => m.visible)
      .sort((a, b) => a.order - b.order)
      .map(m => HOME_MODULE_DEFINITIONS[m.id])
      .filter(Boolean);
  });

  /**
   * 获取所有菜单模块配置（用于设置页面）
   */
  const allMenuModules = computed(() => {
    return config.value.menuModules
      .sort((a, b) => a.order - b.order)
      .map(m => {
        const definition = MODULE_DEFINITIONS[m.id];
        if (!definition) return null;
        return {
          ...m,
          definition,
        };
      })
      .filter(Boolean);
  });

  /**
   * 获取所有主页模块配置（用于设置页面）
   */
  const allHomeModules = computed(() => {
    return config.value.homeModules
      .sort((a, b) => a.order - b.order)
      .map(m => {
        const definition = HOME_MODULE_DEFINITIONS[m.id];
        if (!definition) return null;
        return {
          ...m,
          definition,
        };
      })
      .filter(Boolean);
  });

  /**
   * 切换菜单模块可见性
   */
  async function toggleMenuModule(moduleId: ModuleId, visible: boolean) {
    const module = config.value.menuModules.find(m => m.id === moduleId);
    if (module && !MODULE_DEFINITIONS[moduleId].isFixed) {
      // 查找数据库记录ID
      const settingId = await findModuleSettingId(moduleId, 'sidebar_menu');
      if (settingId) {
        await toggleModuleVisibility(settingId, visible ? 1 : 0);
        module.visible = visible;
      }
    }
  }

  /**
   * 切换主页模块可见性
   */
  async function toggleHomeModule(moduleId: ModuleId, visible: boolean) {
    const module = config.value.homeModules.find(m => m.id === moduleId);
    if (module) {
      // 查找数据库记录ID
      const settingId = await findModuleSettingId(moduleId, 'homepage_content');
      if (settingId) {
        await toggleModuleVisibility(settingId, visible ? 1 : 0);
        module.visible = visible;
      }
    }
  }

  /**
   * 更新菜单模块顺序
   */
  async function updateMenuOrder(modules: { id: ModuleId; order: number }[]) {
    // 获取所有菜单设置
    const settings = await getModuleSettings({
      module_category: 'sidebar_menu'
    });

    // 构建更新数组
    const updates = modules.map(({ id, order }) => {
      const setting = settings.find(s => s.module_type === id);
      return setting ? { id: setting.id, sort: order } : null;
    }).filter(Boolean) as { id: string; sort: number }[];

    if (updates.length > 0) {
      await updateModuleSettingsSorts(updates);

      // 更新本地状态
      modules.forEach(({ id, order }) => {
        const module = config.value.menuModules.find(m => m.id === id);
        if (module) {
          module.order = order;
        }
      });
    }
  }

  /**
   * 更新主页模块顺序
   */
  async function updateHomeOrder(modules: { id: ModuleId; order: number }[]) {
    // 获取所有主页设置
    const settings = await getModuleSettings({
      module_category: 'homepage_content'
    });

    // 构建更新数组
    const updates = modules.map(({ id, order }) => {
      const setting = settings.find(s => s.module_type === id);
      return setting ? { id: setting.id, sort: order } : null;
    }).filter(Boolean) as { id: string; sort: number }[];

    if (updates.length > 0) {
      await updateModuleSettingsSorts(updates);

      // 更新本地状态
      modules.forEach(({ id, order }) => {
        const module = config.value.homeModules.find(m => m.id === id);
        if (module) {
          module.order = order;
        }
      });
    }
  }

  /**
   * 重置为默认配置（重新加载数据库配置）
   */
  async function resetToDefault() {
    await loadConfig();
  }

  /**
   * 检查模块是否在菜单栏显示
   */
  function isInMenu(moduleId: ModuleId): boolean {
    const module = config.value.menuModules.find(m => m.id === moduleId);
    return module?.visible ?? false;
  }

  /**
   * 检查模块是否在主页显示
   */
  function isInHome(moduleId: ModuleId): boolean {
    const module = config.value.homeModules.find(m => m.id === moduleId);
    return module?.visible ?? false;
  }

  return {
    // 计算属性
    visibleMenuModules,
    visibleHomeModules,
    allMenuModules,
    allHomeModules,
    isLoading,

    // 方法
    loadConfig,
    toggleMenuModule,
    toggleHomeModule,
    updateMenuOrder,
    updateHomeOrder,
    resetToDefault,
    isInMenu,
    isInHome,
  };
}

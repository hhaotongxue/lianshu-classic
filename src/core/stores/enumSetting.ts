// 数值映射关系
import { defineStore } from "pinia";

const enumSettingStore = defineStore({
    id: 'enumSetting',
    state: () => ({
        isCollapse: false, // 侧边栏是否折叠
        checkInDisplayMode: 'LIST',// 默认今日打卡展示模式：列表
        checkInDisplayCategory: 'category',// 默认今日打卡分类模式：无分类
    }),
    actions: {
        toggleCollapse() {
            this.isCollapse = !this.isCollapse;
        },
    },
});

export default enumSettingStore;
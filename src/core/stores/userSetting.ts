// 用户设置
import { defineStore } from "pinia";

const userSettingStore = defineStore({
    id: 'userSetting',
    state: () => {
        // 尝试从 localStorage 加载状态
        const isCollapse = false;
        const switchMenuValue =  '1';
        const checkInDisplayMode =  'CARD';
        const checkInDisplayCategory = '';
        const refreshCheckInDaily = false;
        const refreshMemoList = false;
        const refreshMemoTitleList = false; // 刷新title列表

        return {
            isCollapse,
            switchMenuValue,
            checkInDisplayMode,
            checkInDisplayCategory,
            refreshMemoList,
            refreshMemoTitleList,
            refreshCheckInDaily,
        };
    },
    actions: {
        toggleCollapse() {
            this.isCollapse = !this.isCollapse;
            // 更新 localStorage
            localStorage.setItem('isCollapse', this.isCollapse.toString());
        },
        refreshCheckInDailyList() {
            this.refreshCheckInDaily = !this.refreshCheckInDaily;
        },

        // 可以为其他属性添加类似的 setter 方法
        setSwitchMenuValue(value: string) {
            this.switchMenuValue = value;
            localStorage.setItem('switchMenuValue', value);
        },
        setCheckInDisplayMode(mode: string) {
            this.checkInDisplayMode = mode;
            localStorage.setItem('checkInDisplayMode', mode);
        },
        setCheckInDisplayCategory(category: string) {
            this.checkInDisplayCategory = category;
            localStorage.setItem('checkInDisplayCategory', category);
        },
    },
});


export default userSettingStore;
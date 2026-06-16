import { defineStore } from "pinia";

const universeStore = defineStore({
    id: 'universeStore',
    state: () => ({
        searchKeyword: '', // 搜索关键字
        clickSearch: false,
    }),
    actions: {
        setSearchKeyword(keyword: string) {
            this.searchKeyword = keyword;
        },
        setClickSearch() {
            this.clickSearch = !this.clickSearch;
        }
    },
});

export default universeStore;
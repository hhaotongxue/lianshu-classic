//定义用户相关的仓库
import { defineStore } from "pinia";

import type {User, UserState} from '@/api/admin/user/userData.ts';
import {GET_TOKEN, REMOVE_TOKEN, SET_TOKEN} from "@/core/utils/user.ts";

const useUserStore = defineStore('User', {
    state: (): UserState => {
        const token = GET_TOKEN();
        return {
            userInfo: token ? JSON.parse(token) : { userName: '', token: '', user: {} as User }
        }
    },
    actions: {
        // 更新用户信息（纯本地）
        updateUserInfo(data: Partial<User>) {
            // 更新本地用户信息
            if (this.userInfo.user) {
                this.userInfo.user = { ...this.userInfo.user, ...data };
                SET_TOKEN(JSON.stringify(this.userInfo));
            }
        },

        //退出登录方法（重置为默认值）
        logout() {
            //清空仓库的数据
            this.userInfo = { userName: '', token: '', user: {} as User};
            //清空本地存储的数据
            REMOVE_TOKEN();
        }
    },
    getters: {

    }
});

export default useUserStore;
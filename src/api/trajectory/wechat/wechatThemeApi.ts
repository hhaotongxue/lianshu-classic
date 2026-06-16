import * as repo from "@/core/data/fs-storage/wechat-theme-fs-repository";
import { WechatThemeParam } from "@/api/trajectory/wechat/wechatThemeData.ts";

export const getWechatThemeListAPI = async () => {
    try {
        const list = await repo.getThemeList();
        return { code: 200, msg: 'Success', data: list };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

export const createWechatThemeAPI = async (data: WechatThemeParam) => {
    try {
        const theme = await repo.createTheme(data);
        return { code: 200, msg: 'Success', data: theme };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

export const updateWechatThemeAPI = async (data: WechatThemeParam) => {
    try {
        const theme = await repo.updateTheme(data);
        return { code: 200, msg: 'Success', data: theme };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

export const deleteWechatThemeAPI = async (id: string) => {
    if (!id) return { code: 400, msg: 'Missing ID' };
    try {
        await repo.deleteTheme(id);
        return { code: 200, msg: 'Success' };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

export const setDefaultWechatThemeAPI = async (id: string) => {
    if (!id) return { code: 400, msg: 'Missing ID' };
    try {
        const theme = await repo.setDefaultTheme(id);
        return { code: 200, msg: 'Success', data: theme };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

import { ResponseData } from "@/api/common/commonData.ts";

/**
 * 微信公众号导出样式接口
 */
export interface WechatTheme {
    id?: string;
    name?: string;           // 样式名称
    css?: string;            // CSS样式代码
    isDefault?: boolean;     // 是否为默认样式
    isBuiltIn?: boolean;     // 是否为内置样式
    createTime?: Date;
    updateTime?: Date;
}

export interface WechatThemeParam {
    id?: string;
    name?: string;
    css?: string;
    isDefault?: boolean;
}

export interface WechatThemeData extends ResponseData {
    data: WechatTheme;
}

export interface WechatThemeListData extends ResponseData {
    data: WechatTheme[];
}
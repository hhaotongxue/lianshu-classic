import Cookies from 'js-cookie';

const TOKEN_KEY = 'USER_TOKEN';

// 自动检测 Cookie domain（开发/生产环境自适应）
const getCookieDomain = () => {
    const hostname = window.location.hostname;

    // 开发环境（localhost）
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return undefined;
    }

    // 生产环境：提取主域名
    const parts = hostname.split('.');
    if (parts.length >= 2) {
        return '.' + parts.slice(-2).join('.');
    }

    return undefined;
};

export const GET_TOKEN = () => {
    // 优先从 Cookie 获取
    let token = Cookies.get(TOKEN_KEY);

    // 如果 Cookie 中没有，尝试从 localStorage 获取 (兼容 Tauri/App 环境)
    if (!token) {
        token = localStorage.getItem(TOKEN_KEY) || undefined;
    }

    return token;
}

export const SET_TOKEN = (token: string) => {
    const hostname = window.location.hostname;
    const protocol = window.location.protocol;

    // 检测是否在 Tauri 应用中运行
    const isTauriApp = protocol === 'tauri:' ||
        protocol === 'https:' && hostname.includes('tauri.localhost') ||
        (window as any).__TAURI__;

    // 同时保存到 localStorage，确保在 Tauri/App 环境下的持久化
    localStorage.setItem(TOKEN_KEY, token);

    // Tauri 应用中不设置 domain 和 secure，让浏览器自动处理
    if (isTauriApp) {
        Cookies.set(TOKEN_KEY, token, {
            expires: 7,
            sameSite: 'lax'
        });
    } else {
        Cookies.set(TOKEN_KEY, token, {
            domain: getCookieDomain(),
            expires: 7,
            sameSite: 'lax',
            secure: protocol === 'https:'
        });
    }
}

export const REMOVE_TOKEN = () => {
    Cookies.remove(TOKEN_KEY, { domain: getCookieDomain() });
    localStorage.removeItem(TOKEN_KEY);
}
// @ts-ignore
import { openUrl as tauriOpenUrl } from '@tauri-apps/plugin-opener';

declare global {
    interface Window {
        __TAURI_INTERNALS__?: any;
    }
}

/**
 * Opens a URL in the default browser.
 * Uses Tauri's plugin-opener in the desktop environment,
 * and falls back to window.open in the web environment.
 * 
 * @param url The URL to open
 */
export async function openUrl(url: string): Promise<void> {
    try {
        // Check if running in Tauri environment
        if (window.__TAURI_INTERNALS__) {
            await tauriOpenUrl(url);
            return;
        }
    } catch (e) {
        console.error('Failed to open URL with Tauri opener:', e);
    }

    // Fallback to window.open for web environment or if plugin fails
    window.open(url, '_blank');
}

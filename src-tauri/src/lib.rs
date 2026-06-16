// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/

mod cos_upload;
mod sidecar;
mod terminal;

use tauri::Manager;
use tauri::tray::{TrayIcon, TrayIconBuilder, TrayIconEvent, MouseButton, MouseButtonState};
use tauri::menu::{Menu, MenuItem};
use tauri::image::Image;
use tauri::webview::NewWindowResponse;
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};
use tauri_plugin_fs::FsExt;
use tauri_plugin_opener::OpenerExt;

// 默认快捷键：Cmd+Shift+L (macOS) / Ctrl+Shift+L (Windows/Linux)
const DEFAULT_SHORTCUT: &str = "CommandOrControl+Shift+L";

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

/// 显示主窗口
#[tauri::command]
fn show_main_window(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        window.show().map_err(|e| e.to_string())?;
        window.set_focus().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn set_window_theme(app: tauri::AppHandle, _theme: String) -> Result<(), String> {
    let window = app.get_webview_window("main")
        .ok_or_else(|| "Failed to get main window".to_string())?;

    // 始终让 macOS 根据 webview 背景色自动决定标题栏颜色
    window.set_theme(None)
        .map_err(|e| e.to_string())?;

    Ok(())
}

/// 获取系统主题（不受窗口主题设置影响）
#[tauri::command]
fn get_system_theme() -> String {
    #[cfg(target_os = "macos")]
    {
        use std::process::Command;

        let output = Command::new("defaults")
            .args(&["read", "-g", "AppleInterfaceStyle"])
            .output();

        match output {
            Ok(out) => {
                if out.status.success() {
                    let theme = String::from_utf8_lossy(&out.stdout).trim().to_string();
                    if theme == "Dark" {
                        return "dark".to_string();
                    }
                }
                // 如果命令执行失败（返回非0），通常意味着键值不存在，即浅色模式
                "light".to_string()
            }
            Err(_) => "light".to_string(),
        }
    }

    #[cfg(not(target_os = "macos"))]
    {
        // 其他系统暂时返回 light
        "light".to_string()
    }
}

/// 切换托盘弹窗的显示/隐藏状态
#[tauri::command]
fn toggle_tray_popup(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("tray-popup") {
        if window.is_visible().unwrap_or(false) {
            window.hide().map_err(|e| e.to_string())?;
        } else {
            window.show().map_err(|e| e.to_string())?;
            window.set_focus().map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

/// 隐藏托盘弹窗
#[tauri::command]
fn hide_tray_popup(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("tray-popup") {
        window.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// 设置托盘弹窗位置
#[tauri::command]
fn set_tray_popup_position(app: tauri::AppHandle, x: i32, y: i32) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("tray-popup") {
        window.set_position(tauri::PhysicalPosition { x, y })
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// 设置菜单栏托盘图标的标题文字（macOS 菜单栏倒计时）
#[tauri::command]
fn set_tray_title(app: tauri::AppHandle, title: String) -> Result<(), String> {
    if let Some(tray) = app.tray_by_id("main-tray") {
        if title.is_empty() {
            tray.set_title(None::<&str>).map_err(|e| e.to_string())?;
        } else {
            tray.set_title(Some(&title)).map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

#[tauri::command]
async fn upload_to_cos(
    file_data: Vec<u8>,
    file_name: String,
    folder: String,
    config: cos_upload::CosConfig,
) -> Result<cos_upload::UploadResult, String> {
    cos_upload::upload_file_to_cos(file_data, file_name, folder, config).await
}

#[tauri::command]
async fn fetch_image(url: String) -> Result<String, String> {
    cos_upload::fetch_image_base64(url).await
}

/// 检查 Agent Server 是否运行
#[tauri::command]
async fn check_agent_server() -> Result<bool, String> {
    let client = reqwest::Client::new();
    match client.get("http://127.0.0.1:3000/health")
        .timeout(std::time::Duration::from_secs(2))
        .send()
        .await
    {
        Ok(response) => Ok(response.status().is_success()),
        Err(_) => Ok(false),
    }
}



/// 显示托盘弹窗在菜单栏图标下方
fn show_popup_at_tray(app: &tauri::AppHandle, tray_x: f64) {
    if let Some(window) = app.get_webview_window("tray-popup") {
        // 计算窗口位置：在点击位置下方，居中对齐
        // 获取窗口物理大小
        let window_width = if let Ok(size) = window.outer_size() {
            size.width as i32
        } else {
            460 // Fallback
        };
        
        let x = (tray_x as i32) - (window_width / 2);
        
        // macOS 菜单栏高度约为 24-30 像素
        let y = 30;
        
        let _ = window.set_position(tauri::PhysicalPosition { x, y });
        
        if window.is_visible().unwrap_or(false) {
            let _ = window.hide();
        } else {
            let _ = window.show();
            let _ = window.set_focus();
        }
    }
}

/// 动态扩展 fs 和 asset protocol 的 scope，允许访问用户选择的目录
#[tauri::command]
fn allow_directory_scope(app: tauri::AppHandle, path: String) -> Result<(), String> {
    let fs_scope = app.fs_scope();
    fs_scope.allow_directory(&path, true).map_err(|e| e.to_string())?;

    let asset_scope = app.asset_protocol_scope();
    asset_scope.allow_directory(&path, true).map_err(|e| e.to_string())?;

    Ok(())
}

/// 重命名文件或目录
#[tauri::command]
fn rename_path(old_path: String, new_path: String) -> Result<(), String> {
    std::fs::rename(&old_path, &new_path)
        .map_err(|e| format!("重命名失败: {}", e))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_drag::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_sql::Builder::default().build())
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                // 仅针对主窗口 "main"
                if window.label() == "main" {
                    // 阻止默认关闭行为
                    api.prevent_close();
                    // 隐藏窗口
                    let _ = window.hide();
                }
            }
        })
        // 注册全局快捷键插件
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        if let Some(window) = app.get_webview_window("tray-popup") {
                            if window.is_visible().unwrap_or(false) {
                                let _ = window.hide();
                            } else {
                                // 使用屏幕中心位置
                                let _ = window.center();
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                    }
                })
                .build(),
        )
        .setup(|app| {
            // 动态创建主窗口，添加 on_new_window 处理器
            // 使 iframe 内 target=_blank 的链接能通过系统浏览器打开
            let app_handle_for_new_window = app.handle().clone();
            let _main_window = tauri::WebviewWindowBuilder::new(
                app,
                "main",
                tauri::WebviewUrl::App("index.html".into()),
            )
            .title("炼书 - 改变自己 改变世界")
            .inner_size(1200.0, 800.0)
            .min_inner_size(800.0, 600.0)
            .resizable(true)
            .fullscreen(false)
            .decorations(true)
            .user_agent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
            // 禁用 Tauri 系统级拖放拦截，否则网页内部的 HTML5 dragover/drop 事件不会触发
            .disable_drag_drop_handler()
            .on_new_window(move |url: url::Url, _features| {
                // iframe 内 target=_blank 的链接用系统浏览器打开
                let url_str = url.as_str();
                println!("[on_new_window] 拦截新窗口请求: {}", url_str);
                let _ = app_handle_for_new_window.opener().open_url(url_str, None::<&str>);
                NewWindowResponse::Deny
            })
            .build()?;

            // Initialize sidecar state
            let sidecar_state: sidecar::ManagedSidecar = std::sync::Arc::new(std::sync::Mutex::new(None));
            app.manage(sidecar_state);

            // Initialize terminal manager
            let terminal_manager = terminal::TerminalManager::new();
            app.manage(terminal_manager);

            // 创建菜单栏图标
            let open_main = MenuItem::with_id(app, "open_main", "打开主面板", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open_main])?;

            let app_handle = app.handle().clone();

            // 加载自定义托盘图标
            let tray_icon = Image::from_bytes(include_bytes!("../icons/tray-icon.png"))
                .expect("failed to load tray icon");

            let _tray = TrayIconBuilder::with_id("main-tray")
                .icon(tray_icon)
                .icon_as_template(true)
                .tooltip("闪念 - 快速记录")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(move |app, event| {
                    match event.id.as_ref() {
                        "open_main" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                        _ => {}
                    }
                })
                .on_tray_icon_event(move |_tray, event| {
                    match event {
                        TrayIconEvent::Click { button, button_state, position, .. } => {
                            if button == MouseButton::Left && button_state == MouseButtonState::Up {
                                show_popup_at_tray(&app_handle, position.x);
                            }
                        }
                        _ => {}
                    }
                })
                .build(app)?;

            // 注册默认快捷键 Cmd+Shift+L
            if let Ok(shortcut) = DEFAULT_SHORTCUT.parse::<Shortcut>() {
                if let Err(e) = app.global_shortcut().register(shortcut) {
                    eprintln!("Failed to register global shortcut: {}", e);
                } else {
                    println!("Global shortcut {} registered successfully", DEFAULT_SHORTCUT);
                }
            }

            #[cfg(debug_assertions)]
            {
                let window = app.get_webview_window("main").unwrap();
                window.open_devtools();

                // 托盘弹窗开发者工具（调试时可以取消注释）
                // if let Some(tray_window) = app.get_webview_window("tray-popup") {
                //     tray_window.open_devtools();
                // }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            greet,
            show_main_window,
            set_window_theme,
            get_system_theme,
            upload_to_cos,
            fetch_image,
            toggle_tray_popup,
            hide_tray_popup,
            set_tray_popup_position,
            check_agent_server,
            allow_directory_scope,
            rename_path,
            sidecar::cmd_start_sidecar,
            sidecar::cmd_stop_sidecar,
            sidecar::cmd_get_sidecar_status,
            sidecar::cmd_get_sidecar_port,
            terminal::terminal_create,
            terminal::terminal_write,
            terminal::terminal_resize,
            terminal::terminal_close,
            set_tray_title
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|app_handle, event| {
            if let tauri::RunEvent::Reopen { .. } = event {
                if let Some(window) = app_handle.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
        });
}


// Sidecar process management module
// Manages the Bun server process lifecycle

use std::process::{Child, Command, Stdio};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::{AppHandle, Manager, Runtime};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;
#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x08000000;

// Configuration constants
const BASE_PORT: u16 = 31415;
const PORT_RANGE: u16 = 500;  // 端口范围：31415-31914
const HEALTH_CHECK_MAX_ATTEMPTS: u32 = 60;
const HEALTH_CHECK_DELAY_MS: u64 = 100;

/// Sidecar instance state
pub struct SidecarInstance {
    pub port: u16,
    pub process: Option<Child>,
}

impl SidecarInstance {
    pub fn new(port: u16) -> Self {
        Self {
            port,
            process: None,
        }
    }

    pub fn is_running(&mut self) -> bool {
        if let Some(ref mut child) = self.process {
            match child.try_wait() {
                Ok(Some(_)) => false, // Process has exited
                Ok(None) => true,     // Process is still running
                Err(_) => false,      // Error checking status
            }
        } else {
            false
        }
    }

    pub fn stop(&mut self) {
        if let Some(mut child) = self.process.take() {
            let _ = child.kill();
            let _ = child.wait();
        }
    }
}

/// Sidecar manager
pub type ManagedSidecar = Arc<Mutex<Option<SidecarInstance>>>;

/// Check if a port is available
fn is_port_available(port: u16) -> bool {
    std::net::TcpListener::bind(format!("127.0.0.1:{}", port)).is_ok()
}

/// Find an available port starting from BASE_PORT
fn find_available_port() -> Result<u16, String> {
    const MAX_ATTEMPTS: u16 = 200;

    for i in 0..MAX_ATTEMPTS {
        let port = BASE_PORT + (i % PORT_RANGE);
        if is_port_available(port) {
            eprintln!("[sidecar] Found available port: {}", port);
            return Ok(port);
        }
    }

    Err(format!("No available port found in range {}-{}", BASE_PORT, BASE_PORT + PORT_RANGE))
}

/// Find the bun executable path
fn find_bun_executable<R: Runtime>(app_handle: &AppHandle<R>) -> Option<std::path::PathBuf> {
    if let Ok(resource_dir) = app_handle.path().resource_dir() {
        eprintln!("[sidecar] resource_dir = {:?}", resource_dir);

        #[cfg(target_os = "macos")]
        {
            if let Some(contents_dir) = resource_dir.parent() {
                // Production: externalBin places binaries in MacOS/ with platform suffix
                #[cfg(target_arch = "aarch64")]
                let macos_bun = contents_dir.join("MacOS").join("bun-aarch64-apple-darwin");
                #[cfg(target_arch = "x86_64")]
                let macos_bun = contents_dir.join("MacOS").join("bun-x86_64-apple-darwin");

                eprintln!("[sidecar] Checking production path: {:?}", macos_bun);
                if macos_bun.exists() {
                    eprintln!("[sidecar] Found bun at: {:?}", macos_bun);
                    return Some(macos_bun);
                }

                // Also check without suffix (for backward compatibility)
                let macos_bun_simple = contents_dir.join("MacOS").join("bun");
                eprintln!("[sidecar] Checking production path (simple): {:?}", macos_bun_simple);
                if macos_bun_simple.exists() {
                    eprintln!("[sidecar] Found bun at: {:?}", macos_bun_simple);
                    return Some(macos_bun_simple);
                }
            }
        }

        // Development: Check in resource_dir/binaries/
        let bundled_bun = resource_dir.join("binaries").join("bun");
        eprintln!("[sidecar] Checking dev path: {:?}", bundled_bun);
        if bundled_bun.exists() {
            eprintln!("[sidecar] Found bun at: {:?}", bundled_bun);
            return Some(bundled_bun);
        }

        // Development: Check with platform suffix
        #[cfg(target_os = "macos")]
        {
            #[cfg(target_arch = "aarch64")]
            let platform_bun = resource_dir.join("binaries").join("bun-aarch64-apple-darwin");
            #[cfg(target_arch = "x86_64")]
            let platform_bun = resource_dir.join("binaries").join("bun-x86_64-apple-darwin");

            eprintln!("[sidecar] Checking dev path (platform): {:?}", platform_bun);
            if platform_bun.exists() {
                eprintln!("[sidecar] Found bun at: {:?}", platform_bun);
                return Some(platform_bun);
            }
        }

        // Development: Try going up to project root and check src-tauri/binaries
        if let Some(target_dir) = resource_dir.parent() {
            if let Some(src_tauri_dir) = target_dir.parent() {
                #[cfg(target_arch = "aarch64")]
                let project_bun = src_tauri_dir.join("binaries").join("bun-aarch64-apple-darwin");
                #[cfg(target_arch = "x86_64")]
                let project_bun = src_tauri_dir.join("binaries").join("bun-x86_64-apple-darwin");

                eprintln!("[sidecar] Checking project path: {:?}", project_bun);
                if project_bun.exists() {
                    eprintln!("[sidecar] Found bun at: {:?}", project_bun);
                    return Some(project_bun);
                }
            }
        }
    }

    // Fallback: system locations
    #[cfg(target_os = "macos")]
    {
        let candidates = [
            "/opt/homebrew/bin/bun",
            "/usr/local/bin/bun",
            &format!(
                "{}/.bun/bin/bun",
                std::env::var("HOME").unwrap_or_default()
            ),
        ];

        for candidate in &candidates {
            let path = std::path::PathBuf::from(candidate);
            eprintln!("[sidecar] Checking system path: {:?}", path);
            if path.exists() {
                eprintln!("[sidecar] Found bun at: {:?}", path);
                return Some(path);
            }
        }
    }

    eprintln!("[sidecar] Bun executable not found!");
    None
}

/// Find the server script path
fn find_server_script<R: Runtime>(app_handle: &AppHandle<R>) -> Option<std::path::PathBuf> {
    // Debug mode: Skip bundled script check, use source directly
    #[cfg(debug_assertions)]
    {
        eprintln!("[sidecar] Debug mode detected, using source script");

        // Try CARGO_MANIFEST_DIR first (most reliable in dev mode)
        let dev_path = std::path::PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .map(|p| p.join("src").join("server").join("index.ts"));

        if let Some(ref path) = dev_path {
            if path.exists() {
                eprintln!("[sidecar] Using development server script: {:?}", path);
                return dev_path;
            }
        }

        // Fallback: try current working directory
        if let Ok(cwd) = std::env::current_dir() {
            let cwd_path = cwd.join("src").join("server").join("index.ts");
            if cwd_path.exists() {
                eprintln!("[sidecar] Using cwd server script: {:?}", cwd_path);
                return Some(cwd_path);
            }
        }
    }

    // Production mode: Use bundled script
    #[cfg(not(debug_assertions))]
    if let Ok(resource_dir) = app_handle.path().resource_dir() {
        let bundled_script = resource_dir.join("server-dist.js");
        if bundled_script.exists() {
            eprintln!("[sidecar] Using bundled server script: {:?}", bundled_script);
            return Some(bundled_script);
        }
    }

    None
}

/// Start the sidecar process
pub fn start_sidecar<R: Runtime>(
    app_handle: &AppHandle<R>,
    state: &ManagedSidecar,
) -> Result<u16, String> {
    let mut instance_guard = state.lock().map_err(|e| e.to_string())?;

    // Stop existing instance if any
    if let Some(ref mut instance) = *instance_guard {
        instance.stop();
    }

    // Find an available port
    let port = find_available_port()?;

    // Find executables
    let bun_path = find_bun_executable(app_handle)
        .ok_or_else(|| "Bun executable not found".to_string())?;
    let server_script = find_server_script(app_handle)
        .ok_or_else(|| "Server script not found".to_string())?;

    eprintln!("[sidecar] Starting server on port {}", port);
    eprintln!("[sidecar] Bun path: {:?}", bun_path);
    eprintln!("[sidecar] Script path: {:?}", server_script);

    // Get app data directory
    let app_data_dir = app_handle.path().app_data_dir()
        .map_err(|e| format!("Failed to get app data dir: {}", e))?;
    eprintln!("[sidecar] App data dir: {:?}", app_data_dir);

    // Determine environment (dev or prod)
    let is_dev = cfg!(debug_assertions);
    let env_mode = if is_dev { "dev" } else { "prod" };
    eprintln!("[sidecar] Environment: {}", env_mode);

    // Setup log output
    // dev: inherit to terminal; prod: also visible via TypeScript logger
    // TypeScript 侧的 logger 会直接 appendFileSync 写日志文件，不受 stdout 缓冲影响

    // Start the process with app data dir and environment
    let mut cmd = Command::new(&bun_path);
    cmd.arg(&server_script)
        .arg(port.to_string())
        .arg(app_data_dir.to_string_lossy().to_string())
        .arg(env_mode)
        .stdout(Stdio::inherit())
        .stderr(Stdio::inherit());

    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);

    let child = cmd.spawn()
        .map_err(|e| format!("Failed to spawn sidecar: {}", e))?;

    let mut instance = SidecarInstance::new(port);
    instance.process = Some(child);

    // Wait for server to be ready
    for _ in 0..HEALTH_CHECK_MAX_ATTEMPTS {
        std::thread::sleep(Duration::from_millis(HEALTH_CHECK_DELAY_MS));

        if check_health(port) {
            *instance_guard = Some(instance);
            eprintln!("[sidecar] Server started successfully on port {}", port);
            return Ok(port);
        }
    }

    // Failed to start
    instance.stop();
    Err("Sidecar failed to start within timeout".to_string())
}

/// Stop the sidecar process
pub fn stop_sidecar(state: &ManagedSidecar) -> Result<(), String> {
    let mut instance_guard = state.lock().map_err(|e| e.to_string())?;

    if let Some(ref mut instance) = *instance_guard {
        instance.stop();
        *instance_guard = None;
        Ok(())
    } else {
        Err("No sidecar instance running".to_string())
    }
}

/// Get sidecar status
pub fn get_sidecar_status(state: &ManagedSidecar) -> Result<SidecarStatus, String> {
    let mut instance_guard = state.lock().map_err(|e| e.to_string())?;

    if let Some(ref mut instance) = *instance_guard {
        Ok(SidecarStatus {
            running: instance.is_running(),
            port: Some(instance.port),
        })
    } else {
        Ok(SidecarStatus {
            running: false,
            port: None,
        })
    }
}

/// Get sidecar port (convenience function)
pub fn get_sidecar_port(state: &ManagedSidecar) -> Result<Option<u16>, String> {
    let status = get_sidecar_status(state)?;
    Ok(status.port)
}

/// Check if server is healthy
fn check_health(port: u16) -> bool {
    let url = format!("http://127.0.0.1:{}/health", port);
    reqwest::blocking::Client::new()
        .get(&url)
        .timeout(Duration::from_millis(500))
        .send()
        .map(|r| r.status().is_success())
        .unwrap_or(false)
}

#[derive(serde::Serialize)]
pub struct SidecarStatus {
    pub running: bool,
    pub port: Option<u16>,
}

// Tauri commands
#[tauri::command]
pub fn cmd_start_sidecar<R: Runtime>(
    app: tauri::AppHandle<R>,
    state: tauri::State<'_, ManagedSidecar>,
) -> Result<u16, String> {
    start_sidecar(&app, &state)
}

#[tauri::command]
pub fn cmd_stop_sidecar(
    state: tauri::State<'_, ManagedSidecar>,
) -> Result<(), String> {
    stop_sidecar(&state)
}

#[tauri::command]
pub fn cmd_get_sidecar_status(
    state: tauri::State<'_, ManagedSidecar>,
) -> Result<SidecarStatus, String> {
    get_sidecar_status(&state)
}

#[tauri::command]
pub fn cmd_get_sidecar_port(
    state: tauri::State<'_, ManagedSidecar>,
) -> Result<Option<u16>, String> {
    get_sidecar_port(&state)
}

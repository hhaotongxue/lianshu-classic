// 从 Kerminal 项目提取的本地终端实现
// 原始代码: https://github.com/klpod221/kerminal
// License: MIT

use portable_pty::{Child, CommandBuilder, MasterPty, PtySize};
use std::collections::HashMap;
use std::io::{Read, Write};
use std::sync::Arc;
use tauri::{AppHandle, Emitter};
use tokio::sync::{mpsc, Mutex, RwLock};

pub struct LocalTerminal {
    id: String,
    pty_pair: Option<(Box<dyn MasterPty + Send>, Box<dyn Child + Send + Sync>)>,
    writer: Option<Arc<Mutex<Box<dyn Write + Send>>>>,
}

impl LocalTerminal {
    pub fn new(id: String) -> Self {
        LocalTerminal {
            id,
            pty_pair: None,
            writer: None,
        }
    }

    pub async fn connect(&mut self, working_dir: Option<String>) -> Result<(), String> {
        let pty_system = portable_pty::native_pty_system();
        let pty_pair = pty_system
            .openpty(PtySize {
                rows: 24,
                cols: 80,
                pixel_width: 0,
                pixel_height: 0,
            })
            .map_err(|e| format!("Failed to create PTY: {}", e))?;

        // 自动检测 shell
        let shell = std::env::var("SHELL").unwrap_or_else(|_| {
            if cfg!(windows) {
                "cmd.exe".to_string()
            } else {
                let preferred_shells = ["/bin/zsh", "/usr/bin/zsh", "/bin/bash", "/usr/bin/bash"];
                for shell_path in &preferred_shells {
                    if std::path::Path::new(shell_path).exists() {
                        return shell_path.to_string();
                    }
                }
                "/bin/sh".to_string()
            }
        });

        let mut cmd = CommandBuilder::new(&shell);

        // 为 zsh 和 bash 添加 -l 参数（登录 shell）
        if shell.contains("zsh") || shell.contains("bash") {
            cmd.arg("-l");
        }

        // 设置工作目录
        if let Some(dir) = working_dir {
            if !dir.is_empty() {
                cmd.cwd(dir);
            }
        }

        // 设置环境变量
        cmd.env("TERM", "xterm-256color");
        cmd.env("COLORTERM", "truecolor");

        // 继承当前进程的环境变量
        for (key, value) in std::env::vars() {
            cmd.env(&key, &value);
        }

        let child = pty_pair
            .slave
            .spawn_command(cmd)
            .map_err(|e| format!("Failed to spawn shell: {}", e))?;

        let writer = pty_pair
            .master
            .take_writer()
            .map_err(|e| format!("Failed to get writer: {}", e))?;

        self.writer = Some(Arc::new(Mutex::new(writer)));
        self.pty_pair = Some((pty_pair.master, child));

        Ok(())
    }

    pub async fn write(&mut self, data: &[u8]) -> Result<(), String> {
        if let Some(writer) = &self.writer {
            let mut writer_guard = writer.lock().await;
            writer_guard
                .write_all(data)
                .map_err(|e| format!("Write error: {}", e))?;
            writer_guard
                .flush()
                .map_err(|e| format!("Flush error: {}", e))?;
            Ok(())
        } else {
            Err("Terminal not connected".to_string())
        }
    }

    pub async fn resize(&mut self, cols: u16, rows: u16) -> Result<(), String> {
        if let Some((pty_master, _)) = &mut self.pty_pair {
            let size = PtySize {
                rows,
                cols,
                pixel_width: 0,
                pixel_height: 0,
            };
            pty_master
                .resize(size)
                .map_err(|e| format!("Resize error: {}", e))?;
            Ok(())
        } else {
            Err("Terminal not connected".to_string())
        }
    }

    pub fn start_read_loop(
        &mut self,
        sender: tokio::sync::mpsc::UnboundedSender<Vec<u8>>,
    ) -> Result<(), String> {
        if let Some((pty_master, _)) = &mut self.pty_pair {
            let mut reader = pty_master
                .try_clone_reader()
                .map_err(|e| format!("Failed to clone reader: {}", e))?;

            let terminal_id = self.id.clone();

            // 使用 spawn_blocking 在阻塞线程中读取
            tokio::task::spawn_blocking(move || {
                let mut buffer = [0u8; 65536]; // 64KB buffer
                loop {
                    match reader.read(&mut buffer) {
                        Ok(0) => {
                            // EOF - 终端已关闭
                            break;
                        }
                        Ok(n) => {
                            let data = buffer[..n].to_vec();
                            if sender.send(data).is_err() {
                                break;
                            }
                        }
                        Err(e) => {
                            eprintln!("Terminal {} read error: {}", terminal_id, e);
                            break;
                        }
                    }
                }
            });

            Ok(())
        } else {
            Err("Terminal not connected".to_string())
        }
    }

    pub async fn disconnect(&mut self) -> Result<(), String> {
        if let Some((_, mut child)) = self.pty_pair.take() {
            let _ = child.kill();
            let _ = child.wait();
        }
        self.writer = None;
        Ok(())
    }
}

// 终端管理器
pub struct TerminalManager {
    terminals: Arc<RwLock<HashMap<String, Arc<Mutex<LocalTerminal>>>>>,
}

impl TerminalManager {
    pub fn new() -> Self {
        Self {
            terminals: Arc::new(RwLock::new(HashMap::new())),
        }
    }

    pub async fn create_terminal(
        &self,
        terminal_id: String,
        working_dir: Option<String>,
        app_handle: AppHandle,
    ) -> Result<(), String> {
        let mut terminal = LocalTerminal::new(terminal_id.clone());
        terminal.connect(working_dir).await?;

        // 创建输出通道
        let (tx, mut rx) = mpsc::unbounded_channel::<Vec<u8>>();

        // 启动读取循环
        terminal.start_read_loop(tx)?;

        // 存储终端
        let terminal_arc = Arc::new(Mutex::new(terminal));
        self.terminals
            .write()
            .await
            .insert(terminal_id.clone(), terminal_arc);

        // 启动输出转发任务
        let tid = terminal_id.clone();
        tokio::spawn(async move {
            while let Some(data) = rx.recv().await {
                let _ = app_handle.emit(
                    "terminal-output",
                    serde_json::json!({
                        "terminal_id": tid,
                        "data": data
                    }),
                );
            }
        });

        Ok(())
    }

    pub async fn write_to_terminal(
        &self,
        terminal_id: &str,
        data: Vec<u8>,
    ) -> Result<(), String> {
        let terminals = self.terminals.read().await;
        if let Some(terminal) = terminals.get(terminal_id) {
            let mut term = terminal.lock().await;
            term.write(&data).await
        } else {
            Err("Terminal not found".to_string())
        }
    }

    pub async fn resize_terminal(
        &self,
        terminal_id: &str,
        cols: u16,
        rows: u16,
    ) -> Result<(), String> {
        let terminals = self.terminals.read().await;
        if let Some(terminal) = terminals.get(terminal_id) {
            let mut term = terminal.lock().await;
            term.resize(cols, rows).await
        } else {
            Err("Terminal not found".to_string())
        }
    }

    pub async fn close_terminal(&self, terminal_id: &str) -> Result<(), String> {
        let mut terminals = self.terminals.write().await;
        if let Some(terminal) = terminals.remove(terminal_id) {
            let mut term = terminal.lock().await;
            term.disconnect().await
        } else {
            Err("Terminal not found".to_string())
        }
    }
}

// Tauri 命令
use tauri::State;

#[tauri::command]
pub async fn terminal_create(
    terminal_id: String,
    working_dir: Option<String>,
    app_handle: AppHandle,
    manager: State<'_, TerminalManager>,
) -> Result<(), String> {
    manager
        .create_terminal(terminal_id, working_dir, app_handle)
        .await
}

#[tauri::command]
pub async fn terminal_write(
    terminal_id: String,
    data: Vec<u8>,
    manager: State<'_, TerminalManager>,
) -> Result<(), String> {
    manager.write_to_terminal(&terminal_id, data).await
}

#[tauri::command]
pub async fn terminal_resize(
    terminal_id: String,
    cols: u16,
    rows: u16,
    manager: State<'_, TerminalManager>,
) -> Result<(), String> {
    manager.resize_terminal(&terminal_id, cols, rows).await
}

#[tauri::command]
pub async fn terminal_close(
    terminal_id: String,
    manager: State<'_, TerminalManager>,
) -> Result<(), String> {
    manager.close_terminal(&terminal_id).await
}


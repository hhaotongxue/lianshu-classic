import { ref } from 'vue';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

export interface TerminalSession {
  id: string;
  terminalId: string;
  title: string;
  terminal: Terminal;
  fitAddon: FitAddon;
  container: HTMLDivElement;
  unlisten: (() => void) | null;
  workspacePath: string;
}

class TerminalRegistry {
  private sessions = new Map<string, TerminalSession>();
  private sessionCounter = 0;
  private hiddenHost: HTMLDivElement | null = null;

  // 响应式的会话列表
  public sessionList = ref<Array<{ id: string; title: string }>>([]);

  constructor() {
    this.initHiddenHost();
    // 监听页面卸载，清理所有会话
    window.addEventListener('beforeunload', () => {
      this.dispose();
    });
  }

  private initHiddenHost() {
    if (!this.hiddenHost) {
      this.hiddenHost = document.createElement('div');
      this.hiddenHost.style.position = 'absolute';
      this.hiddenHost.style.left = '-9999px';
      this.hiddenHost.style.top = '-9999px';
      this.hiddenHost.style.width = '800px';
      this.hiddenHost.style.height = '600px';
      document.body.appendChild(this.hiddenHost);
    }
  }

  async createSession(workspacePath: string, isDark: boolean): Promise<string> {
    this.sessionCounter++;
    const ts = Date.now();
    const sessionId = `session-${ts}-${this.sessionCounter}`;
    const terminalId = `terminal-${ts}-${this.sessionCounter}`;
    const title = `Terminal ${this.sessionCounter}`;

    // 创建容器
    const container = document.createElement('div');
    container.style.width = '100%';
    container.style.height = '100%';

    // 创建终端实例
    const terminal = new Terminal({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: 'Menlo, Monaco, "Courier New", monospace',
      theme: isDark ? this.getDarkTheme() : this.getLightTheme(),
    });

    // 添加自适应插件
    const fitAddon = new FitAddon();
    terminal.loadAddon(fitAddon);

    // 挂载到隐藏宿主
    this.hiddenHost!.appendChild(container);
    terminal.open(container);

    // 创建后端 PTY
    try {
      await invoke('terminal_create', {
        terminalId,
        workingDir: workspacePath || null,
      });

      // 同步初始尺寸
      await invoke('terminal_resize', {
        terminalId,
        cols: terminal.cols,
        rows: terminal.rows,
      });
    } catch (error) {
      console.error('创建终端失败:', error);
      terminal.dispose();
      container.remove();
      throw error;
    }

    // 监听终端输出
    const unlisten = await listen<{ terminal_id: string; data: number[] }>(
      'terminal-output',
      (event) => {
        if (event.payload.terminal_id === terminalId && terminal) {
          const data = new Uint8Array(event.payload.data);
          terminal.write(data);
        }
      }
    );

    // 监听用户输入
    terminal.onData(async (data) => {
      try {
        const encoder = new TextEncoder();
        const bytes = Array.from(encoder.encode(data));
        await invoke('terminal_write', {
          terminalId,
          data: bytes,
        });
      } catch (error) {
        console.error('写入终端失败:', error);
      }
    });

    // 监听终端 resize 事件
    terminal.onResize(({ cols, rows }) => {
      if (terminalId && cols > 0 && rows > 0) {
        invoke('terminal_resize', { terminalId, cols, rows }).catch(err => {
          console.error('[Terminal] 同步尺寸到后端失败:', err);
        });
      }
    });

    // 保存会话
    const session: TerminalSession = {
      id: sessionId,
      terminalId,
      title,
      terminal,
      fitAddon,
      container,
      unlisten,
      workspacePath,
    };

    this.sessions.set(sessionId, session);
    this.updateSessionList();

    return sessionId;
  }

  attachToContainer(sessionId: string, el: HTMLElement) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      console.error('会话不存在:', sessionId);
      return;
    }

    // 将容器从隐藏宿主移到可见容器
    el.appendChild(session.container);

    // 等待 DOM 更新后 fit 并 focus
    requestAnimationFrame(() => {
      try {
        session.fitAddon.fit();
      } catch (_) {}
      session.terminal.focus();
    });
  }

  detachToHost(sessionId: string) {
    const session = this.sessions.get(sessionId);
    if (!session || !this.hiddenHost) {
      return;
    }

    // 移回隐藏宿主
    this.hiddenHost.appendChild(session.container);
  }

  async closeSession(sessionId: string) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return;
    }

    // 清理事件监听
    if (session.unlisten) {
      session.unlisten();
    }

    // 关闭后端 PTY
    try {
      await invoke('terminal_close', { terminalId: session.terminalId });
    } catch (error) {
      console.error('关闭终端失败:', error);
    }

    // 销毁终端实例
    session.terminal.dispose();
    session.container.remove();

    // 从 Map 中移除
    this.sessions.delete(sessionId);
    this.updateSessionList();
  }

  updateTheme(isDark: boolean) {
    const theme = isDark ? this.getDarkTheme() : this.getLightTheme();
    this.sessions.forEach(session => {
      session.terminal.options.theme = theme;
    });
  }

  dispose() {
    const sessionIds = Array.from(this.sessions.keys());
    for (const sessionId of sessionIds) {
      const session = this.sessions.get(sessionId);
      if (session) {
        if (session.unlisten) {
          session.unlisten();
        }
        try {
          invoke('terminal_close', { terminalId: session.terminalId });
        } catch (_) {}
        session.terminal.dispose();
        session.container.remove();
        this.sessions.delete(sessionId);
      }
    }
    this.updateSessionList();
    if (this.hiddenHost) {
      this.hiddenHost.remove();
      this.hiddenHost = null;
    }
  }

  getSession(sessionId: string): TerminalSession | undefined {
    return this.sessions.get(sessionId);
  }

  private updateSessionList() {
    this.sessionList.value = Array.from(this.sessions.values()).map(s => ({
      id: s.id,
      title: s.title,
    }));
  }

  private getLightTheme() {
    return {
      background: '#ffffff',
      foreground: '#24292e',
      cursor: '#24292e',
      cursorAccent: '#ffffff',
      selection: 'rgba(0, 0, 0, 0.15)',
      black: '#24292e',
      red: '#d73a49',
      green: '#22863a',
      yellow: '#b08800',
      blue: '#0366d6',
      magenta: '#6f42c1',
      cyan: '#1b7c83',
      white: '#6a737d',
      brightBlack: '#959da5',
      brightRed: '#cb2431',
      brightGreen: '#22863a',
      brightYellow: '#b08800',
      brightBlue: '#0366d6',
      brightMagenta: '#6f42c1',
      brightCyan: '#1b7c83',
      brightWhite: '#24292e',
    };
  }

  private getDarkTheme() {
    return {
      background: '#191919',
      foreground: '#d4d4d4',
      cursor: '#ffffff',
      cursorAccent: '#191919',
      selection: 'rgba(255, 255, 255, 0.3)',
      black: '#000000',
      red: '#cd3131',
      green: '#0dbc79',
      yellow: '#e5e510',
      blue: '#2472c8',
      magenta: '#bc3fbc',
      cyan: '#11a8cd',
      white: '#e5e5e5',
      brightBlack: '#666666',
      brightRed: '#f14c4c',
      brightGreen: '#23d18b',
      brightYellow: '#f5f543',
      brightBlue: '#3b8eea',
      brightMagenta: '#d670d6',
      brightCyan: '#29b8db',
      brightWhite: '#ffffff',
    };
  }
}

// 导出单例
export const terminalRegistry = new TerminalRegistry();

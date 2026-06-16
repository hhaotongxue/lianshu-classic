/**
 * 日志工具 - 参考 MyAgents 的 UnifiedLogger 实现
 * 使用 appendFileSync 直接写文件，绕过 stdout 缓冲
 */

import { appendFileSync, mkdirSync, existsSync } from 'fs';
import { dirname } from 'path';

let logFilePath: string | null = null;

// 保存原始 console 方法（必须 bind，否则 Bun 里会丢失 this）
const originalConsole = {
  log: console.log.bind(console),
  error: console.error.bind(console),
  warn: console.warn.bind(console),
  debug: console.debug.bind(console),
};

/**
 * 格式化参数为字符串
 */
function formatArgs(args: unknown[]): string {
  return args.map(arg => {
    if (typeof arg === 'string') return arg;
    if (arg instanceof Error) return `${arg.name}: ${arg.message}\n${arg.stack}`;
    try {
      return JSON.stringify(arg);
    } catch {
      return String(arg);
    }
  }).join(' ');
}

/**
 * 写入日志文件
 */
function writeToFile(line: string): void {
  if (!logFilePath) return;
  try {
    appendFileSync(logFilePath, line);
  } catch {
    // 静默忽略，避免日志循环
  }
}

/**
 * 初始化日志系统：设置日志文件路径 + 劫持 console
 */
export function initLogger(filePath: string): void {
  // 确保目录存在
  const dir = dirname(filePath);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }

  logFilePath = filePath;
  writeToFile(`\n========== Server started at ${new Date().toISOString()} ==========\n`);

  // 劫持 console 方法
  console.log = (...args: unknown[]) => {
    originalConsole.log(...args);
    const msg = formatArgs(args);
    writeToFile(`${new Date().toISOString()} [INFO ] ${msg}\n`);
  };

  console.error = (...args: unknown[]) => {
    originalConsole.error(...args);
    const msg = formatArgs(args);
    writeToFile(`${new Date().toISOString()} [ERROR] ${msg}\n`);
  };

  console.warn = (...args: unknown[]) => {
    originalConsole.warn(...args);
    const msg = formatArgs(args);
    writeToFile(`${new Date().toISOString()} [WARN ] ${msg}\n`);
  };

  console.debug = (...args: unknown[]) => {
    originalConsole.debug(...args);
    const msg = formatArgs(args);
    writeToFile(`${new Date().toISOString()} [DEBUG] ${msg}\n`);
  };

  originalConsole.log('[Logger] 日志系统已初始化，文件:', filePath);
}

/**
 * Lianshu Agent Server
 * 使用 Bun 运行的服务器，集成 deepagents
 * 参考 OpenAnyWork 的多模型架构
 */

import { corsPreflightResponse } from './utils/response';
import { handleHealthCheck } from './routes/health';
import { handleConfigDatabase } from './routes/config';
import {
  handleListSkills,
  handleCreateSkill,
  handleGetSkill,
  handleUpdateSkill,
  handleDeleteSkill,
  handleImportSkillFolder
} from './routes/skills';
import { handleAgentStream, handleAgentStop, handleAgentApprove } from './routes/agent';
import { setCheckpointerDbPath } from './checkpointer/service';
import { join } from 'path';
import { initLogger } from './utils/logger';

// 从命令行参数获取配置
// 参数格式: bun index.ts <port> <appDataDir> <env>
const PORT = parseInt(process.argv[2] || '31415', 10);
const APP_DATA_DIR = process.argv[3]; // Tauri 传来的 app data 目录
const ENV_MODE = process.argv[4]; // 'dev' 或 'prod'

// 初始化日志文件（必须在所有 console.log 之前）
if (APP_DATA_DIR) {
  const logFileName = ENV_MODE === 'dev' ? 'lianshu-dev.log' : 'lianshu.log';
  initLogger(join(APP_DATA_DIR, 'logs', logFileName));
}

console.log('[Agent Server] Starting with config:');
console.log(`  Port: ${PORT}`);
console.log(`  App Data Dir: ${APP_DATA_DIR}`);
console.log(`  Environment: ${ENV_MODE}`);

// 自动配置数据库路径
if (APP_DATA_DIR && ENV_MODE) {
  const dbFileName = ENV_MODE === 'dev' ? 'lianshu-dev.db' : 'lianshu.db';
  const dbPath = join(APP_DATA_DIR, dbFileName);
  console.log(`[Agent Server] Checkpoints database: ${dbPath}`);
  setCheckpointerDbPath(dbPath);
} else {
  console.warn('[Agent Server] No app data dir provided, using default checkpointer path');
}

// 使用 Bun.serve 创建服务器
Bun.serve({
  port: PORT,
  hostname: '127.0.0.1',
  idleTimeout: 60, // 秒，SSE 心跳每 15 秒发一次，所以 60 秒足够
  async fetch(request) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    console.log(`[http] ${request.method} ${pathname}`);

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return corsPreflightResponse();
    }

    // 健康检查
    if (pathname === '/health' && request.method === 'GET') {
      return handleHealthCheck(ENV_MODE);
    }

    // 配置管理
    if (pathname === '/api/config/database' && request.method === 'POST') {
      return handleConfigDatabase(request);
    }

    // Skill 管理
    if (pathname === '/api/skills' && request.method === 'GET') {
      return handleListSkills(url);
    }

    if (pathname === '/api/skill/create' && request.method === 'POST') {
      return handleCreateSkill(request);
    }

    if (pathname.startsWith('/api/skill/') && request.method === 'GET' && !pathname.includes('/import')) {
      return handleGetSkill(pathname, url);
    }

    if (pathname.startsWith('/api/skill/') && request.method === 'PUT') {
      return handleUpdateSkill(pathname, request);
    }

    if (pathname.startsWith('/api/skill/') && request.method === 'DELETE') {
      return handleDeleteSkill(pathname, url);
    }

    if (pathname === '/api/skill/import-folder' && request.method === 'POST') {
      return handleImportSkillFolder(request);
    }

    // Agent 对话
    if (pathname === '/api/agent/stream' && request.method === 'POST') {
      return handleAgentStream(request);
    }

    // Agent 终止
    if (pathname === '/api/agent/stop' && request.method === 'POST') {
      return handleAgentStop(request);
    }

    // Agent 审批
    if (pathname === '/api/agent/approve' && request.method === 'POST') {
      return handleAgentApprove(request);
    }

    // 404
    return new Response(JSON.stringify({ error: 'Not Found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' }
    });
  }
});

console.log(`[Agent Server] Listening on http://127.0.0.1:${PORT}`);
console.log(`[Agent Server] Health check: http://127.0.0.1:${PORT}/health`);

// 捕获未处理的异常
process.on('uncaughtException', (err) => {
  console.error('[process] uncaughtException:', err);
});

process.on('unhandledRejection', (reason) => {
  console.error('[process] unhandledRejection:', reason);
});

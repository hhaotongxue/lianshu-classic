#!/usr/bin/env node

/**
 * Tauri 配置预处理脚本
 * 自动根据环境修改 identifier，实现开发和生产环境的完全隔离
 *
 * 使用方法：
 * - 开发环境：npm run tauri:dev (自动使用 com.lianshu.classic.dev)
 * - 生产环境：npm run tauri:build (自动使用 com.lianshu.classic)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CONFIG_PATH = path.join(__dirname, '../src-tauri/tauri.conf.json');
const BACKUP_PATH = path.join(__dirname, '../src-tauri/tauri.conf.json.backup');

// 从命令行参数获取环境
const isDev = process.argv.includes('--dev');
const isRestore = process.argv.includes('--restore');

function main() {
  if (isRestore) {
    restoreConfig();
    return;
  }

  // 读取配置文件
  const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));

  // 备份原始配置（如果还没有备份）
  if (!fs.existsSync(BACKUP_PATH)) {
    fs.writeFileSync(BACKUP_PATH, JSON.stringify(config, null, 2));
    console.log('✅ 已备份原始配置到 tauri.conf.json.backup');
  }

  // 修改 identifier
  const originalIdentifier = 'com.lianshu.classic';
  const devIdentifier = 'com.lianshu.classic.dev';

  if (isDev) {
    config.identifier = devIdentifier;
    console.log(`🔧 开发环境：使用 identifier = ${devIdentifier}`);
  } else {
    config.identifier = originalIdentifier;
    console.log(`🔧 生产环境：使用 identifier = ${originalIdentifier}`);
  }

  // 写回配置文件
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
  console.log('✅ 配置文件已更新');
}

function restoreConfig() {
  if (fs.existsSync(BACKUP_PATH)) {
    const backup = fs.readFileSync(BACKUP_PATH, 'utf-8');
    fs.writeFileSync(CONFIG_PATH, backup);
    console.log('✅ 已恢复原始配置');
  } else {
    console.log('⚠️  没有找到备份文件');
  }
}

main();

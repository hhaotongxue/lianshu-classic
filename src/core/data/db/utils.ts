import { appDataDir } from '@tauri-apps/api/path';

/**
 * 获取数据库文件名（根据环境区分）
 */
export function getDatabaseFileName(): string {
  // 开发环境使用 lianshu-dev.db，生产环境使用 lianshu.db
  const isDev = import.meta.env.DEV;
  return isDev ? 'lianshu-dev.db' : 'lianshu.db';
}

/**
 * 获取数据库文件路径
 */
export async function getDatabasePath(): Promise<string> {
  const appData = await appDataDir();
  const dbFileName = getDatabaseFileName();
  // 确保路径分隔符正确
  return `${appData}/${dbFileName}`;
}

/**
 * 打印数据库信息（用于调试）
 */
export async function printDatabaseInfo() {
  const dbPath = await getDatabasePath();
  console.log('📁 数据库文件位置:', dbPath);
  console.log('💡 提示: 可以使用 SQLite 工具打开此文件查看数据');
  console.log('   macOS: sqlite3 "' + dbPath + '"');
  console.log('   Windows: 使用 DB Browser for SQLite');
  return dbPath;
}

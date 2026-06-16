/**
 * 文件系统工具函数
 */
import { appDataDir, join } from '@tauri-apps/api/path';
import { exists, mkdir, readTextFile, writeTextFile, rename } from '@tauri-apps/plugin-fs';

/**
 * 获取工作空间根目录
 */
export async function getWorkspaceRoot(): Promise<string> {
  const appData = await appDataDir();
  return await join(appData, 'workspace');
}

/**
 * 获取知识库根目录
 */
export async function getKnowledgeBasesRoot(): Promise<string> {
  const workspace = await getWorkspaceRoot();
  return await join(workspace, 'knowledge-bases');
}

/**
 * 获取闪念根目录
 */
export async function getFlashesRoot(): Promise<string> {
  const workspace = await getWorkspaceRoot();
  return await join(workspace, 'flashes');
}

/**
 * 获取知识库目录路径
 */
export async function getKnowledgeBasePath(kbId: string, kbName: string): Promise<string> {
  const kbRoot = await getKnowledgeBasesRoot();
  const safeName = sanitizeFileName(kbName);
  return await join(kbRoot, `${kbId}-${safeName}`);
}

/**
 * 清理文件名中的非法字符
 */
export function sanitizeFileName(name: string): string {
  // 替换文件系统不允许的字符
  return name
    .replace(/[<>:"/\\|?*]/g, '-')  // 替换非法字符
    .replace(/\s+/g, '-')            // 空格替换为横线
    .replace(/-+/g, '-')             // 多个横线合并为一个
    .replace(/^-|-$/g, '')           // 去除首尾横线
    .slice(0, 100);                  // 限制长度
}

/**
 * 确保目录存在
 */
export async function ensureDir(dirPath: string): Promise<void> {
  const dirExists = await exists(dirPath);
  if (!dirExists) {
    await mkdir(dirPath, { recursive: true });
  }
}

/**
 * 初始化工作空间目录
 */
export async function initWorkspace(): Promise<void> {
  const workspace = await getWorkspaceRoot();
  const kbRoot = await getKnowledgeBasesRoot();
  const flashRoot = await getFlashesRoot();

  // 创建目录（如果不存在）
  await ensureDir(workspace);
  await ensureDir(kbRoot);
  await ensureDir(flashRoot);

  console.log('✅ 工作空间目录初始化完成');
  console.log('📁 工作空间路径:', workspace);
}

/**
 * 读取JSON文件
 */
export async function readJsonFile<T>(filePath: string): Promise<T> {
  const content = await readTextFile(filePath);
  return JSON.parse(content);
}

/**
 * 写入JSON文件
 */
export async function writeJsonFile(filePath: string, data: any): Promise<void> {
  // 过滤掉undefined值
  const cleanData = JSON.parse(JSON.stringify(data));
  const content = JSON.stringify(cleanData, null, 2);
  await writeTextFile(filePath, content);
}

/**
 * 获取相对于workspace根目录的相对路径
 * @param absolutePath 绝对路径
 * @returns 相对路径（例如: "knowledge-bases/xxx/doc.md"）
 */
export async function getRelativePathFromWorkspace(absolutePath: string): Promise<string> {
  const workspaceRoot = await getWorkspaceRoot();
  // 移除workspace根目录前缀
  if (absolutePath.startsWith(workspaceRoot)) {
    let relativePath = absolutePath.substring(workspaceRoot.length);
    // 移除开头的斜杠
    if (relativePath.startsWith('/')) {
      relativePath = relativePath.substring(1);
    }
    return relativePath;
  }
  return absolutePath;
}

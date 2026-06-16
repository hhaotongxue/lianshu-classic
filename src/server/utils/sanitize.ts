/**
 * 文件名清理工具
 */

/**
 * 清理文件夹名称（参考 MyAgents）
 * - 移除首尾空格
 * - 空格替换为连字符
 * - 移除文件系统非法字符
 * - 移除首尾的点和连字符
 */
export function sanitizeFolderName(name: string): string {
  // Remove leading/trailing whitespace
  let sanitized = name.trim();

  // Replace spaces with hyphens
  sanitized = sanitized.replace(/\s+/g, '-');

  // Remove invalid characters for file systems
  sanitized = sanitized.replace(/[<>:"/\\|?*\x00-\x1F]/g, '');

  // Remove leading/trailing dots and hyphens
  sanitized = sanitized.replace(/^[.-]+|[.-]+$/g, '');

  // Ensure it's not empty
  if (!sanitized) {
    sanitized = 'unnamed-skill';
  }

  return sanitized;
}

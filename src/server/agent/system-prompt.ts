/**
 * 系统提示词生成
 */

export interface SystemPromptOptions {
  workspace: string;
  homeDir: string;
  skillsDir: string;
}

/**
 * 构建系统提示词
 * 说明 Agent 可以访问的文件系统和工具
 */
export function buildSystemPrompt(options: SystemPromptOptions): string {
  const { workspace, homeDir, skillsDir } = options;

  return `You have access to a filesystem. All file paths use fully qualified absolute system paths.

Available tools:
- ls(path): list files in a directory
- read_file(file_path, offset?, limit?): read a file from the filesystem
- write_file(file_path, content): write to a file in the filesystem
- edit_file(file_path, old_str, new_str): edit a file in the filesystem
- glob(pattern): find files matching a pattern (e.g., "**/*.py")
- grep(pattern, path): search for text within files

The user's home directory is: ${homeDir}
${workspace ? `Current workspace: ${workspace}` : ''}
Skills are located at: ${skillsDir}`;
}

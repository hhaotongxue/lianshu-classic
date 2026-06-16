/**
 * Skill 管理路由
 */

import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, statSync, copyFileSync } from 'fs';
import { join, basename } from 'path';
import { homedir } from 'os';
import { jsonResponse } from '../utils/response';
import { sanitizeFolderName } from '../utils/sanitize';
import { parseSkillFrontmatter } from '../skills/parser';

const homeDir = homedir();
const userSkillsBaseDir = join(homeDir, '.lianshu', 'skills');

// 确保 Skills 目录存在
if (!existsSync(userSkillsBaseDir)) {
  mkdirSync(userSkillsBaseDir, { recursive: true });
}

/**
 * 获取 Skills 基础目录
 * @param scope - 'user' 或 'project'
 * @param projectPath - 项目路径（scope=project 时必需）
 */
function getSkillsBaseDir(scope: string, projectPath?: string): string {
  if (scope === 'project') {
    if (!projectPath) {
      throw new Error('projectPath is required when scope is project');
    }
    return join(projectPath, 'skills');
  }
  return userSkillsBaseDir;
}

/**
 * GET /api/skills - List all skills
 */
export async function handleListSkills(url: URL): Promise<Response> {
  try {
    const scope = url.searchParams.get('scope') || 'user';
    const projectPath = url.searchParams.get('projectPath') || undefined;

    const skills: Array<{
      name: string;
      description: string;
      scope: 'user' | 'project';
      path: string;
      folderName: string;
      author?: string;
    }> = [];

    const scanSkills = (dir: string, skillScope: 'user' | 'project') => {
      if (!dir || !existsSync(dir)) return;
      try {
        const folders = readdirSync(dir, { withFileTypes: true });
        for (const folder of folders) {
          if (!folder.isDirectory()) continue;
          const skillMdPath = join(dir, folder.name, 'SKILL.md');
          if (!existsSync(skillMdPath)) continue;

          const content = readFileSync(skillMdPath, 'utf-8');
          const { name, description, author } = parseSkillFrontmatter(content);
          skills.push({
            name: name || folder.name,
            description: description || '',
            scope: skillScope,
            path: skillMdPath,
            folderName: folder.name,
            author,
          });
        }
      } catch (scanError) {
        console.warn(`[api/skills] Error scanning skills:`, scanError);
      }
    };

    if (scope === 'user' || scope === 'all') {
      scanSkills(userSkillsBaseDir, 'user');
    }

    if (scope === 'project' || scope === 'all') {
      try {
        const projectSkillsDir = getSkillsBaseDir('project', projectPath);
        scanSkills(projectSkillsDir, 'project');
      } catch (error) {
        console.warn('[api/skills] Error scanning project skills:', error);
      }
    }

    return jsonResponse({ success: true, skills });
  } catch (error) {
    console.error('[api/skills] Error:', error);
    return jsonResponse(
      { success: false, error: error instanceof Error ? error.message : 'Failed to list skills' },
      500
    );
  }
}

/**
 * POST /api/skill/create - Create a new skill
 */
export async function handleCreateSkill(request: Request): Promise<Response> {
  try {
    const { name, description, content, scope, projectPath } = await request.json();

    const baseDir = getSkillsBaseDir(scope || 'user', projectPath);

    // 确保基础目录存在
    if (!existsSync(baseDir)) {
      mkdirSync(baseDir, { recursive: true });
    }

    // 使用 name 作为文件夹名
    const folderName = name.replace(/[^a-zA-Z0-9-_]/g, '-').toLowerCase();
    const skillDir = join(baseDir, folderName);

    // 创建文件夹
    if (!existsSync(skillDir)) {
      mkdirSync(skillDir, { recursive: true });
    }

    // 创建 SKILL.md 文件
    const skillMdPath = join(skillDir, 'SKILL.md');
    const skillContent = content || `---
name: "${name}"
description: "${description || ''}"
---

# ${name}

${description || ''}
`;

    writeFileSync(skillMdPath, skillContent, 'utf-8');

    return jsonResponse({ success: true, folderName });
  } catch (error) {
    console.error('[api/skill/create] Error:', error);
    return jsonResponse(
      { success: false, error: error instanceof Error ? error.message : 'Failed to create skill' },
      500
    );
  }
}

/**
 * GET /api/skill/:name - Get skill detail
 */
export async function handleGetSkill(pathname: string, url: URL): Promise<Response> {
  try {
    const folderName = pathname.split('/').pop();
    if (!folderName) {
      return jsonResponse({ success: false, error: 'Invalid skill name' }, 400);
    }

    const scope = url.searchParams.get('scope') || 'user';
    const projectPath = url.searchParams.get('projectPath') || undefined;
    const baseDir = getSkillsBaseDir(scope, projectPath);

    const skillDir = join(baseDir, folderName);
    const skillMdPath = join(skillDir, 'SKILL.md');

    if (!existsSync(skillMdPath)) {
      return jsonResponse({ success: false, error: 'Skill not found' }, 404);
    }

    const content = readFileSync(skillMdPath, 'utf-8');
    const { name, description, author } = parseSkillFrontmatter(content);

    return jsonResponse({
      success: true,
      skill: {
        name: name || folderName,
        description: description || '',
        content,
        folderName,
        path: skillMdPath,
        author,
      }
    });
  } catch (error) {
    console.error('[api/skill/get] Error:', error);
    return jsonResponse(
      { success: false, error: error instanceof Error ? error.message : 'Failed to get skill' },
      500
    );
  }
}

/**
 * DELETE /api/skill/:name - Delete a skill
 */
export async function handleDeleteSkill(pathname: string, url: URL): Promise<Response> {
  try {
    const folderName = pathname.split('/').pop();
    if (!folderName) {
      return jsonResponse({ success: false, error: 'Invalid skill name' }, 400);
    }

    const scope = url.searchParams.get('scope') || 'user';
    const projectPath = url.searchParams.get('projectPath') || undefined;
    const baseDir = getSkillsBaseDir(scope, projectPath);

    const skillDir = join(baseDir, folderName);

    if (existsSync(skillDir)) {
      rmSync(skillDir, { recursive: true, force: true });
      return jsonResponse({ success: true });
    } else {
      return jsonResponse({ success: false, error: 'Skill not found' }, 404);
    }
  } catch (error) {
    console.error('[api/skill/delete] Error:', error);
    return jsonResponse(
      { success: false, error: error instanceof Error ? error.message : 'Failed to delete skill' },
      500
    );
  }
}

/**
 * PUT /api/skill/:name - Update skill content
 */
export async function handleUpdateSkill(pathname: string, request: Request): Promise<Response> {
  try {
    const folderName = pathname.split('/').pop();
    if (!folderName) {
      return jsonResponse({ success: false, error: 'Invalid skill name' }, 400);
    }

    const { content, scope, projectPath } = await request.json();
    const baseDir = getSkillsBaseDir(scope || 'user', projectPath);
    const skillDir = join(baseDir, folderName);
    const skillMdPath = join(skillDir, 'SKILL.md');

    if (!existsSync(skillDir)) {
      return jsonResponse({ success: false, error: 'Skill not found' }, 404);
    }

    writeFileSync(skillMdPath, content, 'utf-8');

    return jsonResponse({ success: true, folderName });
  } catch (error) {
    console.error('[api/skill/update] Error:', error);
    return jsonResponse(
      { success: false, error: error instanceof Error ? error.message : 'Failed to update skill' },
      500
    );
  }
}

/**
 * POST /api/skill/import-folder - Import skill from a local folder path
 */
export async function handleImportSkillFolder(request: Request): Promise<Response> {
  try {
    const payload = await request.json() as {
      folderPath: string;
      scope?: string;
      projectPath?: string;
    };

    if (!payload.folderPath) {
      return jsonResponse({ success: false, error: 'Folder path is required' }, 400);
    }

    const sourcePath = payload.folderPath;
    const baseDir = getSkillsBaseDir(payload.scope || 'user', payload.projectPath);

    // 确保基础目录存在
    if (!existsSync(baseDir)) {
      mkdirSync(baseDir, { recursive: true });
    }

    // Validate source folder exists
    if (!existsSync(sourcePath)) {
      return jsonResponse({ success: false, error: '指定的文件夹不存在' }, 400);
    }

    // Check if it's a directory
    try {
      const stats = statSync(sourcePath);
      if (!stats.isDirectory()) {
        return jsonResponse({ success: false, error: '指定的路径不是文件夹' }, 400);
      }
    } catch {
      return jsonResponse({ success: false, error: '无法读取文件夹信息' }, 400);
    }

    // Check for SKILL.md at root
    const skillMdPath = join(sourcePath, 'SKILL.md');
    if (!existsSync(skillMdPath)) {
      return jsonResponse({ success: false, error: '文件夹中未找到 SKILL.md 文件' }, 400);
    }

    // Read SKILL.md to get the skill name
    const skillMdContent = readFileSync(skillMdPath, 'utf-8');
    let folderName = basename(sourcePath);

    // Try to extract name from SKILL.md frontmatter
    try {
      const parsed = parseSkillFrontmatter(skillMdContent);
      if (parsed.name) {
        folderName = parsed.name;
      }
    } catch {
      // Use folder name as fallback
    }

    // Sanitize folder name
    folderName = sanitizeFolderName(folderName);
    const targetDir = join(baseDir, folderName);

    // Check if skill already exists
    if (existsSync(targetDir)) {
      return jsonResponse({ success: false, error: `技能 "${folderName}" 已存在` }, 409);
    }

    // Copy folder recursively
    const copyDir = (src: string, dest: string) => {
      mkdirSync(dest, { recursive: true });
      const entries = readdirSync(src);

      for (const entry of entries) {
        // Skip hidden files and __MACOSX
        if (entry.startsWith('.') || entry === '__MACOSX') continue;

        const srcPath = join(src, entry);
        const destPath = join(dest, entry);
        const stats = statSync(srcPath);

        if (stats.isDirectory()) {
          copyDir(srcPath, destPath);
        } else {
          // Copy file
          copyFileSync(srcPath, destPath);
        }
      }
    };

    copyDir(sourcePath, targetDir);

    return jsonResponse({
      success: true,
      folderName,
      path: targetDir,
      message: `已成功导入技能 "${folderName}"`
    });

  } catch (error) {
    console.error('[api/skill/import-folder] Error:', error);
    return jsonResponse(
      { success: false, error: error instanceof Error ? error.message : 'Failed to import skill folder' },
      500
    );
  }
}
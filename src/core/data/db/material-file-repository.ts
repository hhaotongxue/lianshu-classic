import Database from '@tauri-apps/plugin-sql';
import { generateUUIDv7 } from '../../utils/uuid';
import { getCurrentDateTime } from '../../utils/dateUtils';
import { getDb } from './database';

export interface DbMaterialFile {
  id: string;
  file_path: string;
  file_name: string;
  file_type: string;
  mime_type: string | null;
  file_size: number | null;
  source_type: string;
  source_id: string | null;
  create_time: string;
  deleted: number;
  delete_time: string | null;
}

export type MaterialFileSourceType = 'MATERIAL' | 'KNOWLEDGE_BASE' | 'FLASH';

export async function saveMaterialFile(params: {
  file_path: string;
  file_name: string;
  file_type: string;
  mime_type?: string;
  file_size?: number;
  source_type: MaterialFileSourceType;
  source_id?: string;
}): Promise<string> {
  const db = await getDb();
  const id = generateUUIDv7();
  const now = getCurrentDateTime();

  await db.execute(
    `INSERT INTO material_file (id, file_path, file_name, file_type, mime_type, file_size, source_type, source_id, create_time, deleted)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [id, params.file_path, params.file_name, params.file_type, params.mime_type || null, params.file_size || null, params.source_type, params.source_id || null, now]
  );

  return id;
}

export async function getMaterialFileById(id: string): Promise<DbMaterialFile | null> {
  const db = await getDb();
  const result = await db.select<DbMaterialFile[]>(
    `SELECT * FROM material_file WHERE id = ? AND deleted = 0`,
    [id]
  );
  return result[0] || null;
}

export async function getMaterialFileByPath(filePath: string): Promise<DbMaterialFile | null> {
  const db = await getDb();
  const result = await db.select<DbMaterialFile[]>(
    `SELECT * FROM material_file WHERE file_path = ? AND deleted = 0`,
    [filePath]
  );
  return result[0] || null;
}

export async function getMaterialFilesByTagId(tagId: string, sourceType?: MaterialFileSourceType): Promise<DbMaterialFile[]> {
  const db = await getDb();
  if (sourceType) {
    return await db.select<DbMaterialFile[]>(
      `SELECT mf.* FROM material_file mf
       INNER JOIN tag_relation tr ON tr.relation_id = mf.id
       WHERE tr.tag_id = ? AND tr.relation_type = 'MATERIAL_FILE' AND mf.source_type = ? AND mf.deleted = 0 AND tr.deleted = 0`,
      [tagId, sourceType]
    );
  }
  return await db.select<DbMaterialFile[]>(
    `SELECT mf.* FROM material_file mf
     INNER JOIN tag_relation tr ON tr.relation_id = mf.id
     WHERE tr.tag_id = ? AND tr.relation_type = 'MATERIAL_FILE' AND mf.deleted = 0 AND tr.deleted = 0`,
    [tagId]
  );
}

export async function deleteMaterialFile(id: string): Promise<void> {
  const db = await getDb();
  const now = getCurrentDateTime();
  await db.execute(
    `UPDATE material_file SET deleted = 1, delete_time = ? WHERE id = ?`,
    [now, id]
  );
}

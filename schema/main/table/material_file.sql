CREATE TABLE IF NOT EXISTS material_file (
  id TEXT PRIMARY KEY,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  mime_type TEXT,
  file_size INTEGER,
  source_type TEXT NOT NULL,
  source_id TEXT,
  create_time TEXT NOT NULL,
  deleted INTEGER DEFAULT 0,
  delete_time TEXT
);

CREATE INDEX IF NOT EXISTS idx_material_file_path ON material_file(file_path);
CREATE INDEX IF NOT EXISTS idx_material_file_type ON material_file(file_type);
CREATE INDEX IF NOT EXISTS idx_material_file_source ON material_file(source_type, source_id);
CREATE INDEX IF NOT EXISTS idx_material_file_deleted ON material_file(deleted);

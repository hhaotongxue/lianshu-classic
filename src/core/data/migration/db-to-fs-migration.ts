// Deprecated: DB to FS migration has been removed.
// This file is kept temporarily due to filesystem permission issues during deletion.
export const queryAllMigrationData = async () => ({ knowledgeBases: [], documents: [], flashes: [] });
export const migrateKnowledgeBase = async () => {};
export const migrateDocument = async () => {};
export const migrateFlash = async () => {};
export type MigrationItem = any;
export type MigrationProgress = any;
export type MigrationResult = any;

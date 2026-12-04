import { DatabaseSync } from 'node:sqlite';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL,
    title_id TEXT NOT NULL,
    episode_id TEXT,
    duration_sec INTEGER NOT NULL,
    started_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS progress (
    profile_id TEXT NOT NULL,
    title_id TEXT NOT NULL,
    episode_id TEXT,
    title_name TEXT NOT NULL,
    episode_name TEXT,
    position_sec INTEGER NOT NULL DEFAULT 0,
    duration_sec INTEGER NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (profile_id, title_id)
  );
`;

export function openDb(path: string): DatabaseSync {
  const db = new DatabaseSync(path);
  db.exec(SCHEMA);
  return db;
}

export function clearAll(db: DatabaseSync): void {
  db.exec('DELETE FROM sessions; DELETE FROM progress;');
}

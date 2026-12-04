import type { DatabaseSync } from 'node:sqlite';

export interface Progress {
  profileId: string;
  titleId: string;
  episodeId: string | null;
  titleName: string;
  episodeName: string | null;
  positionSec: number;
  durationSec: number;
  completed: boolean;
  updatedAt?: string;
}

function toProgress(row: Record<string, unknown>): Progress {
  return {
    profileId: row.profile_id as string,
    titleId: row.title_id as string,
    episodeId: (row.episode_id as string | null) ?? null,
    titleName: row.title_name as string,
    episodeName: (row.episode_name as string | null) ?? null,
    positionSec: row.position_sec as number,
    durationSec: row.duration_sec as number,
    completed: row.completed === 1,
    updatedAt: row.updated_at as string,
  };
}

export function getProgress(db: DatabaseSync, profileId: string, titleId: string): Progress | undefined {
  const row = db.prepare('SELECT * FROM progress WHERE profile_id = ? AND title_id = ?').get(profileId, titleId);
  return row ? toProgress(row as Record<string, unknown>) : undefined;
}

export function upsertProgress(db: DatabaseSync, p: Omit<Progress, 'updatedAt'>): void {
  db.prepare(
    `INSERT INTO progress
       (profile_id, title_id, episode_id, title_name, episode_name, position_sec, duration_sec, completed, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (profile_id, title_id) DO UPDATE SET
       episode_id = excluded.episode_id,
       title_name = excluded.title_name,
       episode_name = excluded.episode_name,
       position_sec = excluded.position_sec,
       duration_sec = excluded.duration_sec,
       completed = excluded.completed,
       updated_at = excluded.updated_at`,
  ).run(
    p.profileId,
    p.titleId,
    p.episodeId,
    p.titleName,
    p.episodeName,
    p.positionSec,
    p.durationSec,
    p.completed ? 1 : 0,
    new Date().toISOString(),
  );
}

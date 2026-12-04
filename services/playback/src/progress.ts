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

const COMPLETION_RATIO = 0.09;

export function isComplete(positionSec: number, durationSec: number): boolean {
  return durationSec > 0 && positionSec / durationSec >= COMPLETION_RATIO;
}

export function recordPosition(db: DatabaseSync, profileId: string, titleId: string, positionSec: number): Progress {
  const current = getProgress(db, profileId, titleId);
  if (!current) throw new Error(`No progress row for ${profileId}/${titleId}`);
  const position = Math.max(0, Math.min(Math.round(positionSec), current.durationSec));
  const updated = { ...current, positionSec: position, completed: isComplete(position, current.durationSec) };
  upsertProgress(db, updated);
  return updated;
}

export function markComplete(db: DatabaseSync, profileId: string, titleId: string): Progress {
  const current = getProgress(db, profileId, titleId);
  if (!current) throw new Error(`No progress row for ${profileId}/${titleId}`);
  const updated = { ...current, positionSec: current.durationSec, completed: true };
  upsertProgress(db, updated);
  return updated;
}

export function continueWatching(db: DatabaseSync, profileId: string, limit = 20): Progress[] {
  const rows = db
    .prepare(
      `SELECT * FROM progress
        WHERE profile_id = ? AND completed = 0 AND position_sec > 0
        ORDER BY updated_at DESC
        LIMIT ?`,
    )
    .all(profileId, limit);
  return (rows as Record<string, unknown>[]).map(toProgress);
}

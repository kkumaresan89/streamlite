import { DatabaseSync } from 'node:sqlite';
import type { Episode, SeedData, Title } from './types.ts';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS titles (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL CHECK (type IN ('movie', 'series')),
    name TEXT NOT NULL,
    year INTEGER NOT NULL,
    rating TEXT NOT NULL,
    genres TEXT NOT NULL,
    description TEXT NOT NULL,
    runtime_min INTEGER,
    popularity INTEGER NOT NULL DEFAULT 0,
    added_at TEXT NOT NULL,
    art_color TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS episodes (
    id TEXT PRIMARY KEY,
    title_id TEXT NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
    season_number INTEGER NOT NULL,
    episode_number INTEGER NOT NULL,
    name TEXT NOT NULL,
    runtime_min INTEGER NOT NULL,
    description TEXT NOT NULL DEFAULT ''
  );

  CREATE INDEX IF NOT EXISTS idx_episodes_title ON episodes(title_id, season_number);
`;

export function openDb(path: string): DatabaseSync {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(SCHEMA);
  return db;
}

export function insertTitle(db: DatabaseSync, title: Title): void {
  db.prepare(
    `INSERT OR REPLACE INTO titles
       (id, type, name, year, rating, genres, description, runtime_min, popularity, added_at, art_color)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    title.id,
    title.type,
    title.name,
    title.year,
    title.rating,
    JSON.stringify(title.genres),
    title.description,
    title.runtimeMin,
    title.popularity,
    title.addedAt,
    title.artColor,
  );
}

export function insertEpisode(db: DatabaseSync, episode: Episode): void {
  db.prepare(
    `INSERT OR REPLACE INTO episodes
       (id, title_id, season_number, episode_number, name, runtime_min, description)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    episode.id,
    episode.titleId,
    episode.seasonNumber,
    episode.episodeNumber,
    episode.name,
    episode.runtimeMin,
    episode.description,
  );
}

export function episodeId(titleId: string, season: number, episode: number): string {
  return `${titleId}-s${season}e${episode}`;
}

export function seed(db: DatabaseSync, data: SeedData): void {
  db.exec('BEGIN');
  try {
    for (const movie of data.movies) insertTitle(db, movie);
    for (const show of data.series) {
      const { seasons, episodeRuntimeMin, ...title } = show;
      insertTitle(db, { ...title, runtimeMin: null });
      for (const season of seasons) {
        season.episodes.forEach((name, index) => {
          const number = index + 1;
          insertEpisode(db, {
            id: episodeId(show.id, season.number, number),
            titleId: show.id,
            seasonNumber: season.number,
            episodeNumber: number,
            name,
            runtimeMin: episodeRuntimeMin,
            description: `${show.name}, season ${season.number} episode ${number}.`,
          });
        });
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function reset(db: DatabaseSync, data: SeedData): void {
  db.exec('DELETE FROM episodes; DELETE FROM titles;');
  seed(db, data);
}

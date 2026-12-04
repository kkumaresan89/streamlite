import type { DatabaseSync } from 'node:sqlite';
import { isAllowed } from '../../../packages/shared/src/index.ts';
import type { Rating } from '../../../packages/shared/src/index.ts';
import type { Episode, Season, Title, TitleDetail } from './types.ts';

type Row = Record<string, unknown>;

function toTitle(row: Row): Title {
  return {
    id: row.id as string,
    type: row.type as Title['type'],
    name: row.name as string,
    year: row.year as number,
    rating: row.rating as Rating,
    genres: JSON.parse(row.genres as string) as string[],
    description: row.description as string,
    runtimeMin: (row.runtime_min as number | null) ?? null,
    popularity: row.popularity as number,
    addedAt: row.added_at as string,
    artColor: row.art_color as string,
    imageUrl: `/api/catalog/titles/${row.id as string}/poster.svg`,
  };
}

function toEpisode(row: Row): Episode {
  return {
    id: row.id as string,
    titleId: row.title_id as string,
    seasonNumber: row.season_number as number,
    episodeNumber: row.episode_number as number,
    name: row.name as string,
    runtimeMin: row.runtime_min as number,
    description: row.description as string,
  };
}

export function listTitles(db: DatabaseSync): Title[] {
  const rows = db.prepare('SELECT * FROM titles ORDER BY name').all() as Row[];
  return rows.map(toTitle);
}

export function getTitle(db: DatabaseSync, id: string): TitleDetail | undefined {
  const row = db.prepare('SELECT * FROM titles WHERE id = ?').get(id) as Row | undefined;
  if (!row) return undefined;
  const seasons = db
    .prepare(
      `SELECT season_number AS number, COUNT(*) AS episodeCount
         FROM episodes WHERE title_id = ?
        GROUP BY season_number ORDER BY season_number`,
    )
    .all(id) as unknown as Season[];
  return { ...toTitle(row), seasons };
}

export function listEpisodes(db: DatabaseSync, titleId: string, season?: number): Episode[] {
  const rows =
    season === undefined
      ? db.prepare('SELECT * FROM episodes WHERE title_id = ? ORDER BY season_number, id').all(titleId)
      : db
          .prepare('SELECT * FROM episodes WHERE title_id = ? AND season_number = ? ORDER BY season_number, id')
          .all(titleId, season);
  return (rows as Row[]).map(toEpisode);
}

export function getEpisode(db: DatabaseSync, id: string): Episode | undefined {
  const row = db.prepare('SELECT * FROM episodes WHERE id = ?').get(id) as Row | undefined;
  return row ? toEpisode(row) : undefined;
}

export interface HomeRow {
  id: string;
  name: string;
  titles: Title[];
}

const ROW_SIZE = 12;
const GENRE_ROWS = ['Action', 'Comedy', 'Drama', 'Sci-Fi', 'Family', 'Thriller', 'Documentary', 'Animation'];

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

export function homeRows(db: DatabaseSync, maxRating?: Rating): HomeRow[] {
  const titles = listTitles(db).filter((t) => !maxRating || isAllowed(t.rating, maxRating));

  const trending = [...titles].sort((a, b) => b.popularity - a.popularity).slice(0, ROW_SIZE);
  const recent = [...titles].sort((a, b) => b.addedAt.localeCompare(a.addedAt)).slice(0, ROW_SIZE);

  const rows: HomeRow[] = [
    { id: 'trending', name: 'Trending', titles: trending },
    { id: 'new', name: 'New', titles: recent },
  ];

  for (const genre of GENRE_ROWS) {
    const inGenre = titles
      .filter((t) => t.genres.includes(genre))
      .sort((a, b) => b.popularity - a.popularity)
      .slice(0, ROW_SIZE);
    if (inGenre.length > 0) rows.push({ id: `genre-${slug(genre)}`, name: genre, titles: inGenre });
  }
  return rows;
}

export function searchTitles(db: DatabaseSync, query: string, limit = 20): Title[] {
  if (query.length === 0) return [];
  const rows = db
    .prepare('SELECT * FROM titles WHERE instr(name, ?) > 0 ORDER BY popularity DESC LIMIT ?')
    .all(query, limit) as Row[];
  return rows.map(toTitle);
}

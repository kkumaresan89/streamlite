import type { DatabaseSync } from 'node:sqlite';
import { HttpError, isRating, ok } from '../../../packages/shared/src/index.ts';
import type { Router } from '../../../packages/shared/src/index.ts';
import { insertEpisode, insertTitle, reset } from './db.ts';
import { seedData } from './seed-data.ts';
import type { Episode, Title } from './types.ts';

function validateTitle(input: Partial<Title>): Title {
  if (!input.id || !input.name) throw new HttpError(400, 'validation_error', 'titles need an id and a name');
  if (input.rating !== undefined && !isRating(input.rating)) {
    throw new HttpError(400, 'validation_error', `Unknown rating "${input.rating}"`);
  }
  return {
    id: input.id,
    type: input.type ?? 'movie',
    name: input.name,
    year: input.year ?? 2026,
    rating: input.rating ?? 'PG',
    genres: input.genres ?? [],
    description: input.description ?? '',
    runtimeMin: input.runtimeMin ?? (input.type === 'series' ? null : 90),
    popularity: input.popularity ?? 0,
    addedAt: input.addedAt ?? new Date().toISOString().slice(0, 10),
    artColor: input.artColor ?? '#4a5568',
  };
}

function validateEpisode(input: Partial<Episode>): Episode {
  if (!input.id || !input.titleId || !input.seasonNumber || !input.episodeNumber || !input.name) {
    throw new HttpError(400, 'validation_error', 'episodes need id, titleId, seasonNumber, episodeNumber and name');
  }
  return {
    id: input.id,
    titleId: input.titleId,
    seasonNumber: input.seasonNumber,
    episodeNumber: input.episodeNumber,
    name: input.name,
    runtimeMin: input.runtimeMin ?? 30,
    description: input.description ?? '',
  };
}

export function registerTestHooks(router: Router, db: DatabaseSync): void {
  router.post('/__test/reset', () => {
    reset(db, seedData);
    const { n } = db.prepare('SELECT COUNT(*) AS n FROM titles').get() as { n: number };
    return ok({ status: 'reset', titles: n });
  });

  router.post('/__test/seed', async (ctx) => {
    const body = (await ctx.body()) as { titles?: Partial<Title>[]; episodes?: Partial<Episode>[] };
    const titles = (body.titles ?? []).map(validateTitle);
    const episodes = (body.episodes ?? []).map(validateEpisode);
    for (const title of titles) insertTitle(db, title);
    for (const episode of episodes) insertEpisode(db, episode);
    return ok({ status: 'seeded', titles: titles.length, episodes: episodes.length });
  });
}

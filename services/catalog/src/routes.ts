import type { DatabaseSync } from 'node:sqlite';
import { HttpError, isRating, ok, Router } from '../../../packages/shared/src/index.ts';
import type { CatalogConfig } from './config.ts';
import { registerTestHooks } from './test-hooks.ts';
import { getEpisode, getTitle, homeRows, listEpisodes, listTitles, searchTitles } from './repo.ts';

export function buildRouter(db: DatabaseSync, config: CatalogConfig): Router {
  const router = new Router();

  router.get('/health', () => ok({ status: 'ok', service: 'catalog' }));

  router.get('/home', (ctx) => {
    const maxRating = ctx.query.get('maxRating') ?? undefined;
    if (maxRating !== undefined && !isRating(maxRating)) {
      throw new HttpError(400, 'validation_error', `Unknown rating "${maxRating}"`);
    }
    return ok({ rows: homeRows(db, maxRating) });
  });

  router.get('/search', (ctx) => {
    const query = ctx.query.get('q') ?? '';
    const limit = Math.min(Number(ctx.query.get('limit') ?? 20) || 20, 50);
    const results = searchTitles(db, query, limit);
    return ok({ query, count: results.length, results });
  });

  router.get('/titles', (ctx) => {
    const genre = ctx.query.get('genre');
    const type = ctx.query.get('type');
    let titles = listTitles(db);
    if (genre) titles = titles.filter((t) => t.genres.includes(genre));
    if (type) titles = titles.filter((t) => t.type === type);
    return ok({ titles });
  });

  router.get('/titles/:id', (ctx) => {
    const title = getTitle(db, ctx.params.id);
    if (!title) throw new HttpError(404, 'title_not_found', `No title with id ${ctx.params.id}`);
    return ok(title);
  });

  router.get('/titles/:id/episodes', (ctx) => {
    const title = getTitle(db, ctx.params.id);
    if (!title) throw new HttpError(404, 'title_not_found', `No title with id ${ctx.params.id}`);
    const seasonParam = ctx.query.get('season');
    const season = seasonParam ? Number(seasonParam) : undefined;
    if (season !== undefined && !Number.isInteger(season)) {
      throw new HttpError(400, 'validation_error', '"season" must be an integer');
    }
    return ok({ titleId: title.id, season: season ?? null, episodes: listEpisodes(db, title.id, season) });
  });

  router.get('/episodes/:id', (ctx) => {
    const episode = getEpisode(db, ctx.params.id);
    if (!episode) throw new HttpError(404, 'episode_not_found', `No episode with id ${ctx.params.id}`);
    const title = getTitle(db, episode.titleId);
    return ok({
      ...episode,
      title: title ? { id: title.id, name: title.name, rating: title.rating } : null,
    });
  });

  if (config.testHooks) registerTestHooks(router, db);

  return router;
}

import type { DatabaseSync } from 'node:sqlite';
import { HttpError, isRating, ok, Router } from '../../../packages/shared/src/index.ts';
import type { CatalogConfig } from './config.ts';
import { registerTestHooks } from './test-hooks.ts';
import { getEpisode, getTitle, homeRows, listEpisodes, listTitles, searchTitles } from './repo.ts';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

// Generated poster: colour gradient, big initials, title and year. No external files needed.
function posterSvg(name: string, year: number, genre: string, color: string): string {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
  const words = name.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > 16) { lines.push(line.trim()); line = w; } else line += ' ' + w;
  }
  if (line.trim()) lines.push(line.trim());
  const text = lines.slice(0, 3).map((l, i) => `<tspan x="24" dy="${i === 0 ? 0 : 30}">${esc(l)}</tspan>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450" role="img" aria-label="${esc(name)} poster">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${esc(color)}"/><stop offset="1" stop-color="#0b0d11"/></linearGradient></defs>
<rect width="300" height="450" fill="url(#g)"/>
<text x="150" y="190" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="110" font-weight="800" fill="#fff" fill-opacity="0.25">${esc(initials)}</text>
<text x="24" y="360" font-family="Helvetica,Arial,sans-serif" font-size="26" font-weight="700" fill="#fff">${text}</text>
<text x="24" y="425" font-family="Helvetica,Arial,sans-serif" font-size="15" fill="#fff" fill-opacity="0.8">${esc(String(year))}  ·  ${esc(genre)}</text>
</svg>`;
}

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

  router.get('/titles/:id/poster.svg', (ctx) => {
    const title = getTitle(db, ctx.params.id);
    if (!title) throw new HttpError(404, 'title_not_found', `No title with id ${ctx.params.id}`);
    return {
      status: 200,
      headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'no-cache' },
      body: posterSvg(title.name, title.year, title.genres[0] ?? '', title.artColor),
    };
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

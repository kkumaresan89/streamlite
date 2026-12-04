import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { isAllowed } from '../../../packages/shared/src/index.ts';
import { json, listenEphemeral, silentLogger } from '../../../packages/shared/src/testing.ts';
import { createCatalogApp } from '../src/app.ts';
import type { CatalogConfig } from '../src/config.ts';

const config: CatalogConfig = { port: 0, dbPath: ':memory:', testHooks: true, latencyMs: '0' };

describe('catalog service', () => {
  const app = createCatalogApp(config, silentLogger);
  let base = '';

  before(async () => {
    base = await listenEphemeral(app.server);
  });
  after(() => app.server.close());

  test('GET /health reports ok', async () => {
    const res = await fetch(`${base}/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await json(res), { status: 'ok', service: 'catalog' });
  });

  test('GET /titles lists the seeded catalog and filters by type', async () => {
    const all = await json(await fetch(`${base}/titles`));
    assert.equal(all.titles.length, 30);

    const series = await json(await fetch(`${base}/titles?type=series`));
    assert.equal(series.titles.length, 4);
    assert.ok(series.titles.every((t: { type: string }) => t.type === 'series'));
  });

  test('GET /titles?genre= filters by genre', async () => {
    const body = await json(await fetch(`${base}/titles?genre=Documentary`));
    assert.ok(body.titles.length > 0);
    assert.ok(body.titles.every((t: { genres: string[] }) => t.genres.includes('Documentary')));
  });

  test('GET /titles/:id returns a series with its seasons', async () => {
    const res = await fetch(`${base}/titles/orbit-station`);
    assert.equal(res.status, 200);
    const title = await json(res);
    assert.equal(title.name, 'Orbit Station');
    assert.deepEqual(title.seasons, [
      { number: 1, episodeCount: 12 },
      { number: 2, episodeCount: 6 },
    ]);
  });

  test('GET /titles/:id returns 404 for an unknown title', async () => {
    const res = await fetch(`${base}/titles/does-not-exist`);
    assert.equal(res.status, 404);
    assert.equal((await json(res)).error, 'title_not_found');
  });

  test('GET /titles/:id/episodes returns every episode in the season', async () => {
    const body = await json(await fetch(`${base}/titles/orbit-station/episodes?season=1`));
    assert.equal(body.episodes.length, 12);
    const numbers = new Set(body.episodes.map((e: { episodeNumber: number }) => e.episodeNumber));
    assert.equal(numbers.size, 12);
    assert.ok(body.episodes.every((e: { seasonNumber: number }) => e.seasonNumber === 1));
  });

  test('GET /titles/:id/episodes rejects a non-numeric season', async () => {
    const res = await fetch(`${base}/titles/orbit-station/episodes?season=one`);
    assert.equal(res.status, 400);
  });

  test('GET /episodes/:id includes the parent title rating', async () => {
    const body = await json(await fetch(`${base}/episodes/night-ledger-s1e1`));
    assert.equal(body.titleId, 'night-ledger');
    assert.deepEqual(body.title, { id: 'night-ledger', name: 'Night Ledger', rating: 'TV-MA' });
  });

  test('GET /home returns Trending and New first', async () => {
    const body = await json(await fetch(`${base}/home`));
    assert.deepEqual(
      body.rows.slice(0, 2).map((r: { id: string }) => r.id),
      ['trending', 'new'],
    );
    assert.ok(body.rows.length > 2);
  });

  test('GET /home?maxRating=PG only returns allowed titles', async () => {
    const body = await json(await fetch(`${base}/home?maxRating=PG`));
    for (const row of body.rows) {
      for (const title of row.titles) {
        assert.ok(isAllowed(title.rating, 'PG'), `${title.id} (${title.rating}) in row ${row.id}`);
      }
    }
  });

  test('GET /home rejects an unknown rating', async () => {
    const res = await fetch(`${base}/home?maxRating=NC-17`);
    assert.equal(res.status, 400);
  });

  test('GET /search finds a title by name', async () => {
    const body = await json(await fetch(`${base}/search?q=Harbor`));
    assert.equal(body.count, 1);
    assert.equal(body.results[0].id, 'the-harbor-line');
  });

  test('GET /search with an empty query returns no results', async () => {
    const body = await json(await fetch(`${base}/search?q=`));
    assert.deepEqual(body.results, []);
  });

  test('test hooks can seed extra titles and reset to the default catalog', async () => {
    const seeded = await fetch(`${base}/__test/seed`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ titles: [{ id: 'qa-only', name: 'QA Only Movie', rating: 'G' }] }),
    });
    assert.equal(seeded.status, 200);
    assert.equal((await fetch(`${base}/titles/qa-only`)).status, 200);

    const reset = await json(await fetch(`${base}/__test/reset`, { method: 'POST' }));
    assert.equal(reset.titles, 30);
    assert.equal((await fetch(`${base}/titles/qa-only`)).status, 404);
  });
});

describe('catalog service without TEST_HOOKS', () => {
  const app = createCatalogApp({ ...config, testHooks: false }, silentLogger);
  let base = '';

  before(async () => {
    base = await listenEphemeral(app.server);
  });
  after(() => app.server.close());

  test('does not expose test hooks', async () => {
    const res = await fetch(`${base}/__test/reset`, { method: 'POST' });
    assert.equal(res.status, 404);
  });
});

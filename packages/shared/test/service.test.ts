import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { createLogger, createService, HttpError, ok, Router } from '../src/index.ts';

async function start(server: Server): Promise<string> {
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  if (!address || typeof address !== 'object') throw new Error('no address');
  return `http://127.0.0.1:${address.port}`;
}

function buildServer(lines: string[]): Server {
  const router = new Router()
    .get('/items/:id', (ctx) => ok({ id: ctx.params.id, q: ctx.query.get('q') }))
    .post('/echo', async (ctx) => ok(await ctx.body()))
    .get('/boom', () => {
      throw new HttpError(418, 'teapot', 'short and stout');
    });
  const log = createLogger('test', { level: 'info', write: (line) => lines.push(line) });
  return createService({ name: 'test', router, log });
}

test('routes requests with params and query strings', async (t) => {
  const server = buildServer([]);
  t.after(() => server.close());
  const base = await start(server);

  const res = await fetch(`${base}/items/abc?q=hello`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { id: 'abc', q: 'hello' });
});

test('returns JSON errors for unknown routes, wrong methods and HttpErrors', async (t) => {
  const server = buildServer([]);
  t.after(() => server.close());
  const base = await start(server);

  assert.equal((await fetch(`${base}/nope`)).status, 404);
  assert.equal((await fetch(`${base}/items/1`, { method: 'POST' })).status, 405);

  const res = await fetch(`${base}/boom`);
  assert.equal(res.status, 418);
  assert.deepEqual(await res.json(), { error: 'teapot', message: 'short and stout' });
});

test('rejects malformed JSON bodies', async (t) => {
  const server = buildServer([]);
  t.after(() => server.close());
  const base = await start(server);

  const res = await fetch(`${base}/echo`, { method: 'POST', body: '{not json' });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, 'invalid_json');
});

test('echoes an incoming x-request-id and logs it', async (t) => {
  const lines: string[] = [];
  const server = buildServer(lines);
  t.after(() => server.close());
  const base = await start(server);

  const res = await fetch(`${base}/items/1`, { headers: { 'x-request-id': 'req-123' } });
  assert.equal(res.headers.get('x-request-id'), 'req-123');

  const entry = lines.map((l) => JSON.parse(l)).find((e) => e.msg === 'request');
  assert.equal(entry.requestId, 'req-123');
  assert.equal(entry.path, '/items/1');
  assert.equal(entry.status, 200);
});

test('generates a request id when none is provided', async (t) => {
  const server = buildServer([]);
  t.after(() => server.close());
  const base = await start(server);

  const res = await fetch(`${base}/items/1`);
  assert.match(res.headers.get('x-request-id') ?? '', /^[0-9a-f-]{36}$/);
});

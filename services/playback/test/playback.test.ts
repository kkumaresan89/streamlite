import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createLogger } from '../../../packages/shared/src/index.ts';
import { json, listenEphemeral, silentLogger } from '../../../packages/shared/src/testing.ts';
import { createAccountsApp } from '../../accounts/src/app.ts';
import { createCatalogApp } from '../../catalog/src/app.ts';
import { createPlaybackApp } from '../src/app.ts';

const catalogLines: string[] = [];
const catalog = createCatalogApp(
  { port: 0, dbPath: ':memory:', testHooks: true, latencyMs: '0' },
  createLogger('catalog', { level: 'info', write: (line) => catalogLines.push(line) }),
);
const accounts = createAccountsApp({ port: 0, dbPath: ':memory:', testHooks: true }, silentLogger);
let playback: ReturnType<typeof createPlaybackApp>;
let base = '';
let accountsBase = '';

interface Viewer {
  token: string;
  adultId: string;
  kidsId: string;
}

let userCount = 0;

async function createViewer(): Promise<Viewer> {
  userCount += 1;
  const res = await fetch(`${accountsBase}/__test/seed`, {
    method: 'POST',
    body: JSON.stringify({
      users: [
        {
          email: `family${userCount}@example.com`,
          password: 'correct-horse',
          profiles: [{ name: 'Kids', kind: 'kids' }],
        },
      ],
    }),
  });
  const [user] = (await json(res)).users;
  return { token: user.token, adultId: user.profiles[0].id, kidsId: user.profiles[1].id };
}

function call(method: string, path: string, token?: string, body?: unknown, headers: Record<string, string> = {}) {
  return fetch(`${base}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

before(async () => {
  const catalogBase = await listenEphemeral(catalog.server);
  accountsBase = await listenEphemeral(accounts.server);
  playback = createPlaybackApp(
    {
      port: 0,
      dbPath: ':memory:',
      testHooks: true,
      catalogUrl: catalogBase,
      accountsUrl: accountsBase,
      catalogTimeoutMs: 1000,
    },
    silentLogger,
  );
  base = await listenEphemeral(playback.server);
});

after(() => {
  playback.server.close();
  catalog.server.close();
  accounts.server.close();
});

describe('starting playback', () => {
  test('an adult profile can play an R rated movie', async () => {
    const viewer = await createViewer();
    const res = await call('POST', '/sessions', viewer.token, { profileId: viewer.adultId, titleId: 'coldwater' });
    assert.equal(res.status, 201);
    const session = await json(res);
    assert.equal(session.titleName, 'Coldwater');
    assert.equal(session.durationSec, 115 * 60);
    assert.equal(session.positionSec, 0);
    assert.ok(session.sessionId);
  });

  test('a kids profile cannot play an R rated movie', async () => {
    const viewer = await createViewer();
    const res = await call('POST', '/sessions', viewer.token, { profileId: viewer.kidsId, titleId: 'coldwater' });
    assert.equal(res.status, 403);
    assert.equal((await json(res)).error, 'not_entitled');
  });

  test('a kids profile cannot play a TV-MA episode', async () => {
    const viewer = await createViewer();
    const res = await call('POST', '/sessions', viewer.token, {
      profileId: viewer.kidsId,
      titleId: 'night-ledger',
      episodeId: 'night-ledger-s1e1',
    });
    assert.equal(res.status, 403);
  });

  test('a kids profile can play a G rated episode', async () => {
    const viewer = await createViewer();
    const res = await call('POST', '/sessions', viewer.token, {
      profileId: viewer.kidsId,
      titleId: 'backyard-rangers',
      episodeId: 'backyard-rangers-s1e3',
    });
    assert.equal(res.status, 201);
    const session = await json(res);
    assert.equal(session.episodeName, 'S1:E3 Owl Watch');
    assert.equal(session.durationSec, 22 * 60);
  });

  test('a series needs an episode', async () => {
    const viewer = await createViewer();
    const res = await call('POST', '/sessions', viewer.token, { profileId: viewer.adultId, titleId: 'orbit-station' });
    assert.equal(res.status, 400);
    assert.equal((await json(res)).error, 'episode_required');
  });

  test('an episode must belong to the requested title', async () => {
    const viewer = await createViewer();
    const res = await call('POST', '/sessions', viewer.token, {
      profileId: viewer.adultId,
      titleId: 'kitchen-kings',
      episodeId: 'orbit-station-s1e1',
    });
    assert.equal(res.status, 400);
  });

  test('unknown titles return 404', async () => {
    const viewer = await createViewer();
    const res = await call('POST', '/sessions', viewer.token, { profileId: viewer.adultId, titleId: 'nope' });
    assert.equal(res.status, 404);
  });

  test('requires a bearer token', async () => {
    const viewer = await createViewer();
    const res = await call('POST', '/sessions', undefined, { profileId: viewer.adultId, titleId: 'coldwater' });
    assert.equal(res.status, 401);
  });

  test('forwards x-request-id to catalog', async () => {
    const viewer = await createViewer();
    const requestId = `test-${Date.now()}`;
    const res = await call(
      'POST',
      '/sessions',
      viewer.token,
      { profileId: viewer.adultId, titleId: 'velocity-run' },
      { 'x-request-id': requestId },
    );
    assert.equal(res.status, 201);
    assert.equal(res.headers.get('x-request-id'), requestId);
    const logged = catalogLines.map((l) => JSON.parse(l)).filter((e) => e.requestId === requestId);
    assert.ok(logged.some((e) => e.path === '/titles/velocity-run'));
  });
});

describe('progress and Continue Watching', () => {
  test('a heartbeat puts the title in Continue Watching and playback resumes from it', async () => {
    const viewer = await createViewer();
    const start = await json(
      await call('POST', '/sessions', viewer.token, { profileId: viewer.adultId, titleId: 'the-harbor-line' }),
    );

    const beat = await call('POST', `/sessions/${start.sessionId}/heartbeat`, viewer.token, { positionSec: 90 });
    assert.equal(beat.status, 200);
    assert.equal((await json(beat)).positionSec, 90);

    const cw = await json(await call('GET', `/continue-watching?profileId=${viewer.adultId}`, viewer.token));
    assert.deepEqual(
      cw.items.map((i: { titleId: string }) => i.titleId),
      ['the-harbor-line'],
    );
    assert.equal(cw.items[0].positionSec, 90);

    const again = await json(
      await call('POST', '/sessions', viewer.token, { profileId: viewer.adultId, titleId: 'the-harbor-line' }),
    );
    assert.equal(again.positionSec, 90);
  });

  test('a completed title leaves Continue Watching', async () => {
    const viewer = await createViewer();
    const start = await json(
      await call('POST', '/sessions', viewer.token, { profileId: viewer.adultId, titleId: 'deep-signal' }),
    );
    await call('POST', `/sessions/${start.sessionId}/heartbeat`, viewer.token, { positionSec: 30 });
    const done = await call('POST', `/sessions/${start.sessionId}/complete`, viewer.token);
    assert.equal(done.status, 200);
    assert.equal((await json(done)).completed, true);

    const cw = await json(await call('GET', `/continue-watching?profileId=${viewer.adultId}`, viewer.token));
    assert.deepEqual(cw.items, []);
  });

  test('heartbeat validates positionSec', async () => {
    const viewer = await createViewer();
    const start = await json(
      await call('POST', '/sessions', viewer.token, { profileId: viewer.adultId, titleId: 'deep-signal' }),
    );
    const res = await call('POST', `/sessions/${start.sessionId}/heartbeat`, viewer.token, { positionSec: 'ten' });
    assert.equal(res.status, 400);
  });

  test("another user cannot send heartbeats for someone else's session", async () => {
    const owner = await createViewer();
    const stranger = await createViewer();
    const start = await json(
      await call('POST', '/sessions', owner.token, { profileId: owner.adultId, titleId: 'deep-signal' }),
    );
    const res = await call('POST', `/sessions/${start.sessionId}/heartbeat`, stranger.token, { positionSec: 10 });
    assert.equal(res.status, 404);
  });

  test('unknown sessions return 404', async () => {
    const viewer = await createViewer();
    const res = await call('POST', '/sessions/does-not-exist/heartbeat', viewer.token, { positionSec: 10 });
    assert.equal(res.status, 404);
  });
});

describe('test hooks', () => {
  test('seeded progress shows up in Continue Watching and reset clears it', async () => {
    const viewer = await createViewer();
    const seeded = await call('POST', '/__test/seed', undefined, {
      progress: [{ profileId: viewer.adultId, titleId: 'coldwater', titleName: 'Coldwater', positionSec: 60, durationSec: 6900 }],
    });
    assert.equal(seeded.status, 200);

    const cw = await json(await call('GET', `/continue-watching?profileId=${viewer.adultId}`, viewer.token));
    assert.equal(cw.items.length, 1);

    await call('POST', '/__test/reset');
    const after = await json(await call('GET', `/continue-watching?profileId=${viewer.adultId}`, viewer.token));
    assert.deepEqual(after.items, []);
  });
});

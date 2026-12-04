import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { json, listenEphemeral, silentLogger } from '../../../packages/shared/src/testing.ts';
import { createAccountsApp } from '../src/app.ts';

const app = createAccountsApp({ port: 0, dbPath: ':memory:', testHooks: true }, silentLogger);
let base = '';
let counter = 0;

before(async () => {
  base = await listenEphemeral(app.server);
});
after(() => app.server.close());

function post(path: string, body: unknown, token?: string): Promise<Response> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  return fetch(`${base}${path}`, { method: 'POST', headers, body: JSON.stringify(body) });
}

function get(path: string, token?: string): Promise<Response> {
  return fetch(`${base}${path}`, { headers: token ? { authorization: `Bearer ${token}` } : {} });
}

async function register() {
  counter += 1;
  const email = `viewer${counter}@example.com`;
  const res = await post('/register', { email, password: 'correct-horse', name: `Viewer ${counter}` });
  assert.equal(res.status, 201);
  const body = await json(res);
  return { email, token: body.token as string, profileId: body.profiles[0].id as string, body };
}

describe('auth', () => {
  test('register returns a token, the user and a default adult profile', async () => {
    const { body, email } = await register();
    assert.match(body.token, /^[0-9a-f]{48}$/);
    assert.equal(body.user.email, email);
    assert.equal(body.profiles.length, 1);
    assert.equal(body.profiles[0].kind, 'adult');
    assert.equal(body.profiles[0].maxRating, 'TV-MA');
  });

  test('register rejects a duplicate email', async () => {
    const { email } = await register();
    const res = await post('/register', { email, password: 'correct-horse' });
    assert.equal(res.status, 409);
  });

  test('register validates email and password', async () => {
    assert.equal((await post('/register', { email: 'nope', password: 'correct-horse' })).status, 400);
    assert.equal((await post('/register', { email: 'short@example.com', password: 'abc' })).status, 400);
    assert.equal((await post('/register', { password: 'correct-horse' })).status, 400);
  });

  test('login with valid credentials returns a working token', async () => {
    const { email } = await register();
    const res = await post('/login', { email, password: 'correct-horse' });
    assert.equal(res.status, 200);
    const { token } = await json(res);
    const me = await json(await get('/me', token));
    assert.equal(me.user.email, email);
  });

  test('login with a wrong password is rejected', async () => {
    const { email } = await register();
    const res = await post('/login', { email, password: 'wrong-password' });
    assert.equal(res.status, 401);
    assert.equal((await json(res)).error, 'invalid_credentials');
  });

  test('GET /me requires a valid token', async () => {
    assert.equal((await get('/me')).status, 401);
    assert.equal((await get('/me', 'not-a-token')).status, 401);
  });

  test('logout revokes the token', async () => {
    const { token } = await register();
    assert.equal((await post('/logout', {}, token)).status, 204);
    assert.equal((await get('/me', token)).status, 401);
  });
});

describe('profiles', () => {
  test('a kids profile is capped at PG', async () => {
    const { token } = await register();
    const res = await post('/profiles', { name: 'Kiddo', kind: 'kids' }, token);
    assert.equal(res.status, 201);
    const profile = await json(res);
    assert.equal(profile.kind, 'kids');
    assert.equal(profile.maxRating, 'PG');

    const list = await json(await get('/profiles', token));
    assert.equal(list.profiles.length, 2);
  });

  test('rejects an unknown profile kind', async () => {
    const { token } = await register();
    const res = await post('/profiles', { name: 'Robot', kind: 'robot' }, token);
    assert.equal(res.status, 400);
  });

  test("a user cannot read another user's profile", async () => {
    const alice = await register();
    const bob = await register();
    const res = await get(`/profiles/${alice.profileId}`, bob.token);
    assert.equal(res.status, 404);
  });
});

describe('watchlist', () => {
  test('add, list and remove a title', async () => {
    const { token, profileId } = await register();

    const added = await post(`/profiles/${profileId}/watchlist`, { titleId: 'coldwater' }, token);
    assert.equal(added.status, 201);

    const list = await json(await get(`/profiles/${profileId}/watchlist`, token));
    assert.deepEqual(
      list.items.map((i: { titleId: string }) => i.titleId),
      ['coldwater'],
    );

    const removed = await fetch(`${base}/profiles/${profileId}/watchlist/coldwater`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(removed.status, 204);

    const after = await json(await get(`/profiles/${profileId}/watchlist`, token));
    assert.deepEqual(after.items, []);
  });

  test('requires a titleId', async () => {
    const { token, profileId } = await register();
    const res = await post(`/profiles/${profileId}/watchlist`, {}, token);
    assert.equal(res.status, 400);
  });
});

describe('test hooks', () => {
  test('seed creates users with profiles and returns tokens', async () => {
    const res = await post('/__test/seed', {
      users: [{ email: 'seeded@example.com', password: 'correct-horse', profiles: [{ name: 'Kids', kind: 'kids' }] }],
    });
    assert.equal(res.status, 200);
    const [seeded] = (await json(res)).users;
    assert.equal(seeded.profiles.length, 2);
    assert.equal((await get('/me', seeded.token)).status, 200);
  });

  test('reset removes all users', async () => {
    const { token } = await register();
    assert.equal((await post('/__test/reset', {})).status, 200);
    assert.equal((await get('/me', token)).status, 401);
  });
});

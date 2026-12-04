import type { DatabaseSync } from 'node:sqlite';
import { created, HttpError, noContent, ok, requireString } from '../../../packages/shared/src/index.ts';
import type { Context, Router } from '../../../packages/shared/src/index.ts';
import { createProfile, listProfiles, requireUser, toProfile } from './auth.ts';
import type { Profile, ProfileKind } from './auth.ts';

const MAX_PROFILES = 5;

export interface WatchlistItem {
  titleId: string;
  addedAt: string;
}

function requireOwnProfile(db: DatabaseSync, ctx: Context): Profile {
  const user = requireUser(db, ctx);
  const row = db.prepare('SELECT * FROM profiles WHERE id = ?').get(ctx.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!row || row.user_id !== user.id) {
    throw new HttpError(404, 'profile_not_found', `No profile with id ${ctx.params.id}`);
  }
  return toProfile(row);
}

function listWatchlist(db: DatabaseSync, profileId: string): WatchlistItem[] {
  const rows = db
    .prepare('SELECT title_id, added_at FROM watchlist WHERE profile_id = ? ORDER BY added_at DESC, id DESC')
    .all(profileId) as { title_id: string; added_at: string }[];
  return rows.map((r) => ({ titleId: r.title_id, addedAt: r.added_at }));
}

export function registerProfileRoutes(router: Router, db: DatabaseSync): void {
  router.get('/profiles', (ctx) => {
    const user = requireUser(db, ctx);
    return ok({ profiles: listProfiles(db, user.id) });
  });

  router.post('/profiles', async (ctx) => {
    const user = requireUser(db, ctx);
    const body = await ctx.body();
    const name = requireString(body, 'name').trim();
    const kind = ((body as { kind?: string }).kind ?? 'adult') as ProfileKind;
    if (kind !== 'adult' && kind !== 'kids') {
      throw new HttpError(400, 'validation_error', '"kind" must be "adult" or "kids"');
    }
    if (listProfiles(db, user.id).length >= MAX_PROFILES) {
      throw new HttpError(409, 'profile_limit', `An account can have at most ${MAX_PROFILES} profiles`);
    }
    return created(createProfile(db, user.id, name, kind));
  });

  router.get('/profiles/:id', (ctx) => ok(requireOwnProfile(db, ctx)));

  router.get('/profiles/:id/watchlist', (ctx) => {
    const profile = requireOwnProfile(db, ctx);
    return ok({ profileId: profile.id, items: listWatchlist(db, profile.id) });
  });

  router.post('/profiles/:id/watchlist', async (ctx) => {
    const profile = requireOwnProfile(db, ctx);
    const titleId = requireString(await ctx.body(), 'titleId');
    const addedAt = new Date().toISOString();
    db.prepare('INSERT INTO watchlist (profile_id, title_id, added_at) VALUES (?, ?, ?)').run(
      profile.id,
      titleId,
      addedAt,
    );
    return created({ titleId, addedAt });
  });

  router.delete('/profiles/:id/watchlist/:titleId', (ctx) => {
    const profile = requireOwnProfile(db, ctx);
    db.prepare('DELETE FROM watchlist WHERE profile_id = ? AND title_id = ?').run(profile.id, ctx.params.titleId);
    return noContent();
  });
}

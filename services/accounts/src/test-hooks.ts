import type { DatabaseSync } from 'node:sqlite';
import { HttpError, ok } from '../../../packages/shared/src/index.ts';
import type { Router } from '../../../packages/shared/src/index.ts';
import { createProfile, createUser, issueToken, listProfiles } from './auth.ts';
import type { ProfileKind } from './auth.ts';
import { clearAll } from './db.ts';

interface SeedUser {
  email: string;
  password: string;
  name?: string;
  profiles?: { name: string; kind?: ProfileKind }[];
  watchlist?: string[];
}

export function registerTestHooks(router: Router, db: DatabaseSync): void {
  router.post('/__test/reset', () => {
    clearAll(db);
    return ok({ status: 'reset' });
  });

  router.post('/__test/seed', async (ctx) => {
    const body = (await ctx.body()) as { users?: SeedUser[] };
    const users = body.users ?? [];
    const result = users.map((input) => {
      if (!input.email || !input.password) {
        throw new HttpError(400, 'validation_error', 'seeded users need an email and a password');
      }
      const user = createUser(db, input.email, input.password, input.name ?? input.email.split('@')[0]);
      for (const profile of input.profiles ?? []) createProfile(db, user.id, profile.name, profile.kind ?? 'adult');
      const profiles = listProfiles(db, user.id);
      for (const titleId of input.watchlist ?? []) {
        db.prepare('INSERT INTO watchlist (profile_id, title_id, added_at) VALUES (?, ?, ?)').run(
          profiles[0].id,
          titleId,
          new Date().toISOString(),
        );
      }
      return { user, token: issueToken(db, user.id), profiles };
    });
    return ok({ status: 'seeded', users: result });
  });
}

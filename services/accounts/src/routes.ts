import type { DatabaseSync } from 'node:sqlite';
import {
  bearerToken,
  created,
  HttpError,
  noContent,
  ok,
  optionalString,
  requireString,
  Router,
} from '../../../packages/shared/src/index.ts';
import type { AccountsConfig } from './config.ts';
import { registerProfileRoutes } from './profiles.ts';
import { registerTestHooks } from './test-hooks.ts';
import { authenticate, createUser, issueToken, listProfiles, requireUser } from './auth.ts';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

export function buildRouter(db: DatabaseSync, config: AccountsConfig): Router {
  const router = new Router();

  router.get('/health', () => ok({ status: 'ok', service: 'accounts' }));

  router.post('/register', async (ctx) => {
    const body = await ctx.body();
    const email = requireString(body, 'email');
    const password = requireString(body, 'password');
    const name = optionalString(body, 'name') ?? email.split('@')[0];
    if (!EMAIL_PATTERN.test(email.trim())) throw new HttpError(400, 'validation_error', 'Email looks invalid');
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new HttpError(400, 'validation_error', `Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
    }
    const user = createUser(db, email, password, name);
    const token = issueToken(db, user.id);
    ctx.log.info('user registered', { userId: user.id });
    return created({ token, user, profiles: listProfiles(db, user.id) });
  });

  router.post('/login', async (ctx) => {
    const body = await ctx.body();
    const user = authenticate(db, requireString(body, 'email'), requireString(body, 'password'));
    const token = issueToken(db, user.id);
    return ok({ token, user, profiles: listProfiles(db, user.id) });
  });

  router.post('/logout', (ctx) => {
    const token = bearerToken(ctx.req);
    if (token) db.prepare('DELETE FROM tokens WHERE token = ?').run(token);
    return noContent();
  });

  router.get('/me', (ctx) => {
    const user = requireUser(db, ctx);
    return ok({ user, profiles: listProfiles(db, user.id) });
  });

  registerProfileRoutes(router, db);
  if (config.testHooks) registerTestHooks(router, db);

  return router;
}

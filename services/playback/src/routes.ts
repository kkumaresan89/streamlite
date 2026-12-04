import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  bearerToken,
  created,
  HttpError,
  isAllowed,
  ok,
  optionalString,
  requireString,
  Router,
} from '../../../packages/shared/src/index.ts';
import type { Context } from '../../../packages/shared/src/index.ts';
import type { AccountsClient, CatalogClient } from './clients.ts';
import type { PlaybackConfig } from './config.ts';
import { continueWatching, getProgress, markComplete, recordPosition, upsertProgress } from './progress.ts';
import type { Progress } from './progress.ts';
import { registerTestHooks } from './test-hooks.ts';

export const HEARTBEAT_INTERVAL_SEC = 5;

export interface Deps {
  db: DatabaseSync;
  accounts: AccountsClient;
  catalog: CatalogClient;
  config: PlaybackConfig;
}

export function requireToken(ctx: Context): string {
  const token = bearerToken(ctx.req);
  if (!token) throw new HttpError(401, 'unauthorized', 'Missing bearer token');
  return token;
}

interface SessionRow {
  id: string;
  profile_id: string;
  title_id: string;
  episode_id: string | null;
  duration_sec: number;
}

async function requireSession(deps: Deps, ctx: Context): Promise<SessionRow> {
  const token = requireToken(ctx);
  const session = deps.db.prepare('SELECT * FROM sessions WHERE id = ?').get(ctx.params.id) as SessionRow | undefined;
  if (!session) throw new HttpError(404, 'session_not_found', `No session with id ${ctx.params.id}`);
  await deps.accounts.getProfile(session.profile_id, token, ctx.requestId);
  return session;
}

function progressView(p: Progress) {
  return {
    titleId: p.titleId,
    episodeId: p.episodeId,
    titleName: p.titleName,
    episodeName: p.episodeName,
    positionSec: p.positionSec,
    durationSec: p.durationSec,
    progress: p.durationSec > 0 ? Number((p.positionSec / p.durationSec).toFixed(3)) : 0,
    completed: p.completed,
    updatedAt: p.updatedAt,
  };
}

export function buildRouter(deps: Deps): Router {
  const { db, accounts, catalog, config } = deps;
  const router = new Router();

  router.get('/health', () => ok({ status: 'ok', service: 'playback' }));

  router.post('/sessions', async (ctx) => {
    const token = requireToken(ctx);
    const body = await ctx.body();
    const profileId = requireString(body, 'profileId');
    const titleId = requireString(body, 'titleId');
    const episodeId = optionalString(body, 'episodeId');

    const profile = await accounts.getProfile(profileId, token, ctx.requestId);
    const playable = await catalog.getPlayable(titleId, episodeId, ctx.requestId, ctx.log);

    if (!isAllowed(playable.rating, profile.maxRating)) {
      ctx.log.info('playback denied', { profileId, titleId, rating: playable.rating, maxRating: profile.maxRating });
      throw new HttpError(403, 'not_entitled', `This profile cannot play ${playable.rating} titles`);
    }

    const previous = getProgress(db, profileId, titleId);
    const resumeAt =
      previous && !previous.completed && previous.episodeId === playable.episodeId ? previous.positionSec : 0;

    const sessionId = randomUUID();
    db.prepare(
      'INSERT INTO sessions (id, profile_id, title_id, episode_id, duration_sec, started_at) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(sessionId, profileId, titleId, playable.episodeId, playable.durationSec, new Date().toISOString());
    upsertProgress(db, { profileId, ...playable, positionSec: resumeAt, completed: false });

    ctx.log.info('playback started', { sessionId, profileId, titleId, episodeId: playable.episodeId });
    return created({
      sessionId,
      titleId,
      episodeId: playable.episodeId,
      titleName: playable.titleName,
      episodeName: playable.episodeName,
      durationSec: playable.durationSec,
      positionSec: resumeAt,
      heartbeatIntervalSec: HEARTBEAT_INTERVAL_SEC,
    });
  });

  router.post('/sessions/:id/heartbeat', async (ctx) => {
    const session = await requireSession(deps, ctx);
    const positionSec = ((await ctx.body()) as { positionSec?: unknown }).positionSec;
    if (typeof positionSec !== 'number' || !Number.isFinite(positionSec)) {
      throw new HttpError(400, 'validation_error', '"positionSec" must be a number');
    }
    const progress = recordPosition(db, session.profile_id, session.title_id, positionSec);
    return ok(progressView(progress));
  });

  router.post('/sessions/:id/complete', async (ctx) => {
    const session = await requireSession(deps, ctx);
    const progress = markComplete(db, session.profile_id, session.title_id);
    ctx.log.info('playback completed', { sessionId: session.id, titleId: session.title_id });
    return ok(progressView(progress));
  });

  router.get('/continue-watching', async (ctx) => {
    const token = requireToken(ctx);
    const profileId = ctx.query.get('profileId');
    if (!profileId) throw new HttpError(400, 'validation_error', '"profileId" is required');
    await accounts.getProfile(profileId, token, ctx.requestId);
    return ok({ profileId, items: continueWatching(db, profileId).map(progressView) });
  });

  if (config.testHooks) registerTestHooks(router, db);

  return router;
}

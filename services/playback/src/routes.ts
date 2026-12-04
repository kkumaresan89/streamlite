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
import { getProgress, upsertProgress } from './progress.ts';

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

export function buildRouter(deps: Deps): Router {
  const { db, accounts, catalog } = deps;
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

  return router;
}

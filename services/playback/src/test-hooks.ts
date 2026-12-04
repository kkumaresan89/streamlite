import type { DatabaseSync } from 'node:sqlite';
import { HttpError, ok } from '../../../packages/shared/src/index.ts';
import type { Router } from '../../../packages/shared/src/index.ts';
import { clearAll } from './db.ts';
import { upsertProgress } from './progress.ts';
import type { Progress } from './progress.ts';

export function registerTestHooks(router: Router, db: DatabaseSync): void {
  router.post('/__test/reset', () => {
    clearAll(db);
    return ok({ status: 'reset' });
  });

  router.post('/__test/seed', async (ctx) => {
    const body = (await ctx.body()) as { progress?: Partial<Progress>[] };
    const items = body.progress ?? [];
    for (const item of items) {
      if (!item.profileId || !item.titleId || !item.durationSec) {
        throw new HttpError(400, 'validation_error', 'progress needs profileId, titleId and durationSec');
      }
      upsertProgress(db, {
        profileId: item.profileId,
        titleId: item.titleId,
        episodeId: item.episodeId ?? null,
        titleName: item.titleName ?? item.titleId,
        episodeName: item.episodeName ?? null,
        positionSec: item.positionSec ?? 0,
        durationSec: item.durationSec,
        completed: item.completed ?? false,
      });
    }
    return ok({ status: 'seeded', progress: items.length });
  });
}

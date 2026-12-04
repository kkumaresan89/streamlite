import type { Server } from 'node:http';
import type { DatabaseSync } from 'node:sqlite';
import { createLogger, createService } from '../../../packages/shared/src/index.ts';
import type { Logger } from '../../../packages/shared/src/index.ts';
import { AccountsClient, CatalogClient } from './clients.ts';
import type { PlaybackConfig } from './config.ts';
import { openDb } from './db.ts';
import { buildRouter } from './routes.ts';

export interface PlaybackApp {
  server: Server;
  db: DatabaseSync;
  log: Logger;
}

export function createPlaybackApp(config: PlaybackConfig, log = createLogger('playback')): PlaybackApp {
  const db = openDb(config.dbPath);
  const accounts = new AccountsClient(config.accountsUrl);
  const catalog = new CatalogClient(config.catalogUrl, config.catalogTimeoutMs);
  const router = buildRouter({ db, accounts, catalog, config });
  const server = createService({ name: 'playback', router, log });
  server.on('close', () => db.close());
  return { server, db, log };
}

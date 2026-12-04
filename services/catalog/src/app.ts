import type { Server } from 'node:http';
import type { DatabaseSync } from 'node:sqlite';
import { createLogger, createService } from '../../../packages/shared/src/index.ts';
import type { Logger } from '../../../packages/shared/src/index.ts';
import type { CatalogConfig } from './config.ts';
import { openDb, seed } from './db.ts';
import { latencyMiddleware } from './latency.ts';
import { buildRouter } from './routes.ts';
import { seedData } from './seed-data.ts';

export interface CatalogApp {
  server: Server;
  db: DatabaseSync;
  log: Logger;
}

export function createCatalogApp(config: CatalogConfig, log = createLogger('catalog')): CatalogApp {
  const db = openDb(config.dbPath);
  const count = db.prepare('SELECT COUNT(*) AS n FROM titles').get() as { n: number };
  if (count.n === 0) seed(db, seedData);

  const router = buildRouter(db, config);
  const server = createService({ name: 'catalog', router, log, before: latencyMiddleware(config.latencyMs) });
  server.on('close', () => db.close());
  return { server, db, log };
}

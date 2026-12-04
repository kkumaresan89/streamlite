import type { Server } from 'node:http';
import type { DatabaseSync } from 'node:sqlite';
import { createLogger, createService } from '../../../packages/shared/src/index.ts';
import type { Logger } from '../../../packages/shared/src/index.ts';
import type { AccountsConfig } from './config.ts';
import { openDb } from './db.ts';
import { buildRouter } from './routes.ts';

export interface AccountsApp {
  server: Server;
  db: DatabaseSync;
  log: Logger;
}

export function createAccountsApp(config: AccountsConfig, log = createLogger('accounts')): AccountsApp {
  const db = openDb(config.dbPath);
  const router = buildRouter(db, config);
  const server = createService({ name: 'accounts', router, log });
  server.on('close', () => db.close());
  return { server, db, log };
}

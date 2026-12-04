import { envFlag, envInt } from '../../../packages/shared/src/index.ts';

export interface PlaybackConfig {
  port: number;
  dbPath: string;
  testHooks: boolean;
  catalogUrl: string;
  accountsUrl: string;
  catalogTimeoutMs: number;
}

export function loadConfig(): PlaybackConfig {
  return {
    port: envInt('PORT', 4003),
    dbPath: process.env.DB_PATH ?? ':memory:',
    testHooks: envFlag('TEST_HOOKS'),
    catalogUrl: process.env.CATALOG_URL ?? 'http://localhost:4001',
    accountsUrl: process.env.ACCOUNTS_URL ?? 'http://localhost:4002',
    catalogTimeoutMs: envInt('CATALOG_TIMEOUT_MS', 1000),
  };
}

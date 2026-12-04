import { envFlag, envInt } from '../../../packages/shared/src/index.ts';

export interface CatalogConfig {
  port: number;
  dbPath: string;
  testHooks: boolean;
  latencyMs: string;
}

export function loadConfig(): CatalogConfig {
  return {
    port: envInt('PORT', 4001),
    dbPath: process.env.DB_PATH ?? ':memory:',
    testHooks: envFlag('TEST_HOOKS'),
    latencyMs: process.env.CATALOG_LATENCY_MS ?? '0',
  };
}

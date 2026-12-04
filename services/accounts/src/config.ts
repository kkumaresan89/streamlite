import { envFlag, envInt } from '../../../packages/shared/src/index.ts';

export interface AccountsConfig {
  port: number;
  dbPath: string;
  testHooks: boolean;
}

export function loadConfig(): AccountsConfig {
  return {
    port: envInt('PORT', 4002),
    dbPath: process.env.DB_PATH ?? ':memory:',
    testHooks: envFlag('TEST_HOOKS'),
  };
}

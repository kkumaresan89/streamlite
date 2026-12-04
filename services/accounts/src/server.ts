import { listen, shutdownOnSignal } from '../../../packages/shared/src/index.ts';
import { createAccountsApp } from './app.ts';
import { loadConfig } from './config.ts';

const config = loadConfig();
const { server, log } = createAccountsApp(config);

await listen(server, config.port, log);
log.info('config', { testHooks: config.testHooks, dbPath: config.dbPath });
shutdownOnSignal(server, log);

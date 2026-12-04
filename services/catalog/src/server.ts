import { listen, shutdownOnSignal } from '../../../packages/shared/src/index.ts';
import { createCatalogApp } from './app.ts';
import { loadConfig } from './config.ts';

const config = loadConfig();
const { server, log } = createCatalogApp(config);

await listen(server, config.port, log);
log.info('config', { testHooks: config.testHooks, latencyMs: config.latencyMs, dbPath: config.dbPath });
shutdownOnSignal(server, log);

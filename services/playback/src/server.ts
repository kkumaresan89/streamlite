import { listen, shutdownOnSignal } from '../../../packages/shared/src/index.ts';
import { createPlaybackApp } from './app.ts';
import { loadConfig } from './config.ts';

const config = loadConfig();
const { server, log } = createPlaybackApp(config);

await listen(server, config.port, log);
log.info('config', {
  testHooks: config.testHooks,
  catalogUrl: config.catalogUrl,
  accountsUrl: config.accountsUrl,
  catalogTimeoutMs: config.catalogTimeoutMs,
});
shutdownOnSignal(server, log);

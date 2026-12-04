import type { Server } from 'node:http';
import { createLogger } from './logger.ts';

export const silentLogger = createLogger('test', { level: 'silent' });

export async function listenEphemeral(server: Server): Promise<string> {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address !== 'object') throw new Error('server has no address');
  return `http://127.0.0.1:${address.port}`;
}

export async function json<T = any>(res: Response): Promise<T> {
  return (await res.json()) as T;
}

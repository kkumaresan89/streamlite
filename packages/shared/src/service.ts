import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import type { Logger } from './logger.ts';
import type { Context, Router } from './router.ts';
import { createContext } from './router.ts';
import { HttpError } from './http.ts';
import type { Reply } from './http.ts';

export const REQUEST_ID_HEADER = 'x-request-id';

export interface ServiceOptions {
  name: string;
  router: Router;
  log: Logger;
  before?: (ctx: Context) => Promise<void> | void;
}

function incomingRequestId(req: IncomingMessage): string {
  const value = req.headers[REQUEST_ID_HEADER];
  const id = Array.isArray(value) ? value[0] : value;
  return id && id.length <= 128 ? id : randomUUID();
}

function send(res: ServerResponse, reply: Reply): void {
  const status = reply.status ?? 200;
  const headers: Record<string, string> = { ...reply.headers };
  if (reply.body === undefined || status === 204) {
    res.writeHead(status, headers);
    res.end();
    return;
  }
  if (typeof reply.body === 'string' && headers['content-type']) {
    res.writeHead(status, headers);
    res.end(reply.body);
    return;
  }
  headers['content-type'] = 'application/json; charset=utf-8';
  res.writeHead(status, headers);
  res.end(JSON.stringify(reply.body));
}

function errorReply(err: unknown): Reply {
  if (err instanceof HttpError) {
    const body: Record<string, unknown> = { error: err.code, message: err.message };
    if (err.details !== undefined) body.details = err.details;
    return { status: err.status, body };
  }
  return { status: 500, body: { error: 'internal_error', message: 'Something went wrong' } };
}

export function createService(options: ServiceOptions): Server {
  const { router, log } = options;

  return createServer(async (req, res) => {
    const started = performance.now();
    const requestId = incomingRequestId(req);
    const reqLog = log.child({ requestId });
    const url = new URL(req.url ?? '/', 'http://localhost');
    const method = req.method ?? 'GET';

    res.setHeader(REQUEST_ID_HEADER, requestId);
    res.setHeader('access-control-allow-origin', '*');
    res.setHeader('access-control-allow-headers', 'authorization, content-type, x-request-id');
    res.setHeader('access-control-allow-methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('access-control-expose-headers', 'x-request-id');

    let reply: Reply;
    try {
      if (method === 'OPTIONS') {
        reply = { status: 204 };
      } else {
        const match = router.match(method, url.pathname);
        if (match === undefined) throw new HttpError(404, 'not_found', `No route for ${url.pathname}`);
        if (match === 'method_not_allowed') throw new HttpError(405, 'method_not_allowed');
        const ctx = createContext(req, res, url, match.params, requestId, reqLog);
        if (options.before) await options.before(ctx);
        reply = (await match.handler(ctx)) ?? { status: 204 };
      }
    } catch (err) {
      reply = errorReply(err);
      if (!(err instanceof HttpError) || err.status >= 500) {
        reqLog.error('unhandled error', { err: err instanceof Error ? err.stack : String(err) });
      }
    }

    send(res, reply);
    reqLog.info('request', {
      method,
      path: url.pathname,
      status: reply.status ?? 200,
      durationMs: Math.round(performance.now() - started),
    });
  });
}

export function listen(server: Server, port: number, log: Logger): Promise<number> {
  return new Promise((resolve) => {
    server.listen(port, () => {
      const address = server.address();
      const actual = typeof address === 'object' && address ? address.port : port;
      log.info('listening', { port: actual });
      resolve(actual);
    });
  });
}

export function shutdownOnSignal(server: Server, log: Logger): void {
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      log.info('shutting down', { signal });
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 2000).unref();
    });
  }
}

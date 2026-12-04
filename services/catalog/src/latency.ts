import { setTimeout as sleep } from 'node:timers/promises';
import type { Context } from '../../../packages/shared/src/index.ts';

export interface LatencyRange {
  min: number;
  max: number;
}

export function parseLatency(spec: string): LatencyRange {
  const parts = spec.split('-').map((p) => Number.parseInt(p.trim(), 10));
  if (parts.some((n) => !Number.isFinite(n) || n < 0) || parts.length > 2) {
    throw new Error(`Invalid latency "${spec}", expected "<ms>" or "<min>-<max>"`);
  }
  const [min, max = min] = parts;
  return min <= max ? { min, max } : { min: max, max: min };
}

export function pickDelay(range: LatencyRange, random: () => number = Math.random): number {
  return Math.round(range.min + random() * (range.max - range.min));
}

const EXEMPT_PREFIXES = ['/health', '/__test'];

export function latencyMiddleware(spec: string): (ctx: Context) => Promise<void> {
  const range = parseLatency(spec);
  return async (ctx) => {
    if (range.max === 0) return;
    if (EXEMPT_PREFIXES.some((prefix) => ctx.path.startsWith(prefix))) return;
    const delay = pickDelay(range);
    ctx.log.debug('injected latency', { delayMs: delay });
    await sleep(delay);
  };
}

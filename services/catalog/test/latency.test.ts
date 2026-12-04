import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLatency, pickDelay } from '../src/latency.ts';

test('parseLatency accepts a fixed value', () => {
  assert.deepEqual(parseLatency('250'), { min: 250, max: 250 });
});

test('parseLatency accepts a range', () => {
  assert.deepEqual(parseLatency('0-1200'), { min: 0, max: 1200 });
  assert.deepEqual(parseLatency('900-100'), { min: 100, max: 900 });
});

test('parseLatency rejects garbage', () => {
  assert.throws(() => parseLatency('fast'));
  assert.throws(() => parseLatency('1-2-3'));
});

test('pickDelay stays inside the range', () => {
  const range = { min: 100, max: 200 };
  assert.equal(pickDelay(range, () => 0), 100);
  assert.equal(pickDelay(range, () => 0.999999), 200);
  for (let i = 0; i < 100; i++) {
    const delay = pickDelay(range);
    assert.ok(delay >= 100 && delay <= 200);
  }
});

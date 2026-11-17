import test from 'node:test';
import assert from 'node:assert/strict';
import { RateLimiter } from '../src/modules/auth/rate-limiter.mjs';

test('rate limiter rejects attempts beyond the configured limit', () => {
  let time = 0;
  const limiter = new RateLimiter({ limit: 2, windowMs: 1000, now: () => time });
  limiter.check('ip');
  limiter.check('ip');
  assert.throws(() => limiter.check('ip'), /Too many attempts/);
  time = 1001;
  assert.doesNotThrow(() => limiter.check('ip'));
});

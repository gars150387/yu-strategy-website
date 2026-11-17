import test from 'node:test';
import assert from 'node:assert/strict';
import { subscriptionGrantsAccess } from '../src/modules/billing/access-policy.mjs';

const now = '2026-11-17T00:00:00.000Z';

test('active and past_due subscriptions retain access until period end', () => {
  const end = '2026-12-01T00:00:00.000Z';
  assert.equal(subscriptionGrantsAccess({ status: 'active', current_period_end: end }, now), true);
  assert.equal(subscriptionGrantsAccess({ status: 'past_due', current_period_end: end }, now), true);
});

test('cancelled or expired subscriptions do not grant access', () => {
  assert.equal(subscriptionGrantsAccess({ status: 'canceled', current_period_end: '2026-12-01T00:00:00.000Z' }, now), false);
  assert.equal(subscriptionGrantsAccess({ status: 'active', current_period_end: '2026-11-16T23:59:59.999Z' }, now), false);
});

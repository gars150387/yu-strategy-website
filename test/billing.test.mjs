import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@libsql/client';
import { migrate } from '../src/lib/db.mjs';
import { BillingService, planCatalog } from '../src/modules/billing/service.mjs';
import { processStripeEvent } from '../src/modules/billing/webhook.mjs';
import { newId } from '../src/lib/id.mjs';

class FakeStripe {
  constructor() {
    this.calls = [];
    this.subscriptionValues = new Map();
    this.customers = { create: async (input) => {
      this.calls.push(['customers.create', input]);
      return { id: `cus_${this.calls.length}` };
    } };
    this.checkout = { sessions: { create: async (input) => {
      this.calls.push(['checkout.sessions.create', input]);
      return { id: 'cs_test', url: 'https://stripe.test/checkout' };
    } } };
    this.billingPortal = { sessions: { create: async (input) => {
      this.calls.push(['billingPortal.sessions.create', input]);
      return { url: 'https://stripe.test/portal' };
    } } };
    this.subscriptions = { retrieve: async (id) => this.subscriptionValues.get(id) };
  }
}

async function fixture() {
  const db = createClient({ url: ':memory:' });
  await migrate(db);
  const stripe = new FakeStripe();
  const now = '2026-11-17T00:00:00.000Z';
  const userId = newId();
  await db.execute({ sql: `INSERT INTO users (id,name,email,password_hash,role,created_at,updated_at) VALUES (?,?,?,?,?,?,?)`, args: [userId, 'Ana', 'ana@example.com', 'hash', 'member', now, now] });
  const monthly = newId();
  await db.execute({ sql: `INSERT INTO membership_plans (id,name,description,stripe_product_id,stripe_price_id,billing_interval,features,is_active,created_at) VALUES (?,?,?,?,?,?,?,?,?)`, args: [monthly, 'Monthly', 'Monthly accompaniment', 'prod_m', 'price_m', 'month', '[]', 1, now] });
  const billing = new BillingService({ db, stripe, appUrl: 'https://example.test' });
  return { db, stripe, billing, userId, monthly };
}

test('catalog exposes approved USD prices', () => {
  assert.deepEqual(planCatalog().map((plan) => [plan.interval, plan.amount]), [['month', 6599], ['year', 65990]]);
});

test('checkout creates a server-side session and does not activate access', async () => {
  const { db, billing, userId, monthly } = await fixture();
  const result = await billing.createCheckout(userId, 'ana@example.com', monthly);
  assert.equal(result.url, 'https://stripe.test/checkout');
  assert.equal(await billing.hasAccess(userId, '2026-11-17T00:00:00.000Z'), false);
  const calls = await db.execute({ sql: 'SELECT COUNT(*) AS count FROM subscriptions', args: [] });
  assert.equal(calls.rows[0].count, 0);
  const input = billing.stripe.calls.find(([name]) => name === 'checkout.sessions.create')[1];
  assert.equal(input.subscription_data.trial_period_days, 0);
  assert.equal(input.subscription_data.proration_behavior, 'create_prorations');
  assert.equal(input.subscription_data.metadata.user_id, userId);
});

test('verified webhook activates membership and duplicate events are ignored', async () => {
  const { db, stripe, billing, userId, monthly } = await fixture();
  const subscription = { id: 'sub_test', object: 'subscription', customer: 'cus_test', status: 'active', current_period_start: 1794864000, current_period_end: 1797456000, cancel_at_period_end: false, items: { data: [{ price: { id: 'price_m' } }] }, metadata: { user_id: userId, plan_id: monthly } };
  stripe.subscriptionValues.set('sub_test', subscription);
  const event = { id: 'evt_1', type: 'customer.subscription.created', data: { object: subscription } };
  const first = await processStripeEvent({ db, event, billing });
  const duplicate = await processStripeEvent({ db, event, billing });
  assert.equal(first.processed, true);
  assert.equal(duplicate.duplicate, true);
  assert.equal(await billing.hasAccess(userId, '2026-11-17T00:00:00.000Z'), true);
});

test('cancelled period ending removes access', async () => {
  const { db, stripe, billing, userId, monthly } = await fixture();
  const subscription = { id: 'sub_cancel', object: 'subscription', customer: 'cus_cancel', status: 'canceled', current_period_start: 1794864000, current_period_end: 1797456000, cancel_at_period_end: true, items: { data: [{ price: { id: 'price_m' } }] }, metadata: { user_id: userId, plan_id: monthly } };
  stripe.subscriptionValues.set('sub_cancel', subscription);
  await processStripeEvent({ db, event: { id: 'evt_cancel', type: 'customer.subscription.deleted', data: { object: subscription } }, billing });
  assert.equal(await billing.hasAccess(userId, '2026-11-17T00:00:00.000Z'), false);
});

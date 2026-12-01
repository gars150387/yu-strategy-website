import test from 'node:test';
import assert from 'node:assert/strict';
import { createBillingRouteContext } from '../src/modules/billing/routes.test-context.mjs';
import { checkoutRoute, portalRoute, subscriptionRoute } from '../src/modules/billing/routes.mjs';

test('checkout route requires an authenticated session and returns a Stripe URL', async () => {
  const { context, token } = await createBillingRouteContext();
  const unauthenticated = await checkoutRoute(context, new Request('https://example.test/api/checkout', { method: 'POST', headers: { cookie: '' }, body: JSON.stringify({ planId: 'monthly' }) }));
  assert.equal(unauthenticated.status, 401);
  const authenticated = await checkoutRoute(context, new Request('https://example.test/api/checkout', { method: 'POST', headers: { cookie: `ytbs_session=${token}`, origin: 'https://example.test' }, body: JSON.stringify({ planId: 'monthly' }) }));
  assert.equal(authenticated.status, 200);
  assert.equal((await authenticated.json()).url, 'https://stripe.test/checkout');
});

test('portal and subscription routes require authentication', async () => {
  const { context, token } = await createBillingRouteContext();
  const headers = { cookie: `ytbs_session=${token}`, origin: 'https://example.test' };
  const portal = await portalRoute(context, new Request('https://example.test/api/portal', { method: 'POST', headers, body: '{}' }));
  assert.equal(portal.status, 400);
  const subscription = await subscriptionRoute(context, new Request('https://example.test/api/subscription', { method: 'GET', headers }));
  assert.equal(subscription.status, 200);
  assert.equal((await subscription.json()).hasAccess, false);
});

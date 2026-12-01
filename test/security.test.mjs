import test from 'node:test';
import assert from 'node:assert/strict';
import { createBillingRouteContext } from '../src/modules/billing/routes.test-context.mjs';
import { checkoutRoute } from '../src/modules/billing/routes.mjs';

test('cookie-authenticated billing mutations reject a cross-origin request', async () => {
  const { context, token } = await createBillingRouteContext();
  const response = await checkoutRoute(context, new Request('https://example.test/api/billing/checkout', {
    method: 'POST',
    headers: { cookie: `ytbs_session=${token}`, origin: 'https://attacker.test' },
    body: JSON.stringify({ planId: 'monthly' })
  }));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, 'Invalid request origin');
});

import { getAppContext } from '../../src/lib/context.mjs';
import { checkoutRoute, portalRoute, plansRoute, subscriptionRoute, webhookRoute } from '../../src/modules/billing/routes.mjs';

export default async (request) => {
  const context = getAppContext();
  const path = new URL(request.url).pathname;
  if (path === '/api/billing/checkout') return checkoutRoute(context, request);
  if (path === '/api/billing/portal') return portalRoute(context, request);
  if (path === '/api/billing/plans') return plansRoute(context, request);
  if (path === '/api/billing/subscription') return subscriptionRoute(context, request);
  if (path === '/api/billing/webhook') return webhookRoute(context, request);
  return new Response('Not found', { status: 404 });
};

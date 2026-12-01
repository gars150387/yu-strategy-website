import { errorResponse, jsonResponse } from '../../lib/http.mjs';
import { requireUserRoute } from '../../lib/authorize.mjs';
import { processStripeEvent } from './webhook.mjs';
import { requireSameOrigin } from '../../lib/env.mjs';

function requireMutationOrigin(context, request) {
  requireSameOrigin(request, context.appUrl);
}

export async function checkoutRoute(context, request) {
  const auth = await requireUserRoute(context, request);
  if (auth.error) return auth.error;
  try {
    requireMutationOrigin(context, request);
    const body = await request.json();
    const result = await context.billing.createCheckout(auth.user.id, auth.user.email, String(body.planId ?? ''));
    return jsonResponse({ ok: true, ...result });
  } catch (error) {
    return errorResponse(error.message, 400);
  }
}

export async function portalRoute(context, request) {
  const auth = await requireUserRoute(context, request);
  if (auth.error) return auth.error;
  try {
    requireMutationOrigin(context, request);
    const subscription = await context.billing.getSubscription(auth.user.id);
    if (!subscription?.stripe_customer_id) throw new Error('No billing profile available');
    return jsonResponse({ ok: true, ...(await context.billing.createPortal(auth.user.id, subscription.stripe_customer_id)) });
  } catch (error) {
    return errorResponse(error.message, 400);
  }
}

export async function subscriptionRoute(context, request) {
  const auth = await requireUserRoute(context, request);
  if (auth.error) return auth.error;
  const subscription = await context.billing.getSubscription(auth.user.id);
  return jsonResponse({ ok: true, subscription, hasAccess: await context.billing.hasAccess(auth.user.id) });
}

export async function plansRoute(context, request) {
  const auth = await requireUserRoute(context, request);
  if (auth.error) return auth.error;
  return jsonResponse({ ok: true, plans: await context.billing.listPlans() });
}

export async function webhookRoute(context, request) {
  if (request.method !== 'POST') return errorResponse('Method not allowed', 405);
  try {
    const raw = await request.text();
    const signature = request.headers.get('stripe-signature');
    const event = context.stripe.webhooks.constructEvent(raw, signature, context.requiredEnv('STRIPE_WEBHOOK_SECRET'));
    const result = await processStripeEvent({ db: context.db, event, billing: context.billing });
    return jsonResponse({ ok: true, ...result });
  } catch (error) {
    return errorResponse(error.message, 400);
  }
}

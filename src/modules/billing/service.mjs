import { newId } from '../../lib/id.mjs';
import { isoNow } from '../../lib/time.mjs';
import { subscriptionGrantsAccess } from './access-policy.mjs';

const MONTHLY = { interval: 'month', amount: 6599, currency: 'usd' };
const ANNUAL = { interval: 'year', amount: 65990, currency: 'usd' };

export class BillingService {
  constructor({ db, stripe, appUrl }) {
    this.db = db;
    this.stripe = stripe;
    this.appUrl = appUrl;
  }

  async createCheckout(userId, userEmail, planId) {
    const plan = await this.getPlan(planId);
    if (!plan?.is_active) throw new Error('Plan unavailable');
    const customer = await this.stripe.customers.create({ email: userEmail, metadata: { user_id: userId } });
    const session = await this.stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customer.id,
      line_items: [{ price: plan.stripe_price_id, quantity: 1 }],
      billing_address_collection: 'required',
      success_url: `${this.appUrl}/members/dashboard?checkout=success`,
      cancel_url: `${this.appUrl}/members/dashboard?checkout=cancelled`,
      subscription_data: {
        trial_period_days: 0,
        payment_behavior: 'default_incomplete',
        proration_behavior: 'create_prorations',
        metadata: { user_id: userId, plan_id: plan.id }
      },
      metadata: { user_id: userId, plan_id: plan.id }
    });
    return { url: session.url, sessionId: session.id };
  }

  async createPortal(userId, stripeCustomerId, returnUrl = `${this.appUrl}/members/dashboard`) {
    const user = await this.db.execute({ sql: 'SELECT id FROM users WHERE id = ?', args: [userId] });
    if (!user.rows?.length) throw new Error('Unknown customer');
    const session = await this.stripe.billingPortal.sessions.create({ customer: stripeCustomerId, return_url: returnUrl });
    return { url: session.url };
  }

  async getPlan(id) {
    const row = await this.db.execute({ sql: 'SELECT * FROM membership_plans WHERE id = ?', args: [id] });
    return row.rows?.[0] ?? null;
  }

  async listPlans() {
    const rows = await this.db.execute({ sql: 'SELECT * FROM membership_plans WHERE is_active = 1 ORDER BY billing_interval', args: [] });
    return rows.rows ?? [];
  }

  async syncSubscription(subscription) {
    const metadata = subscription.metadata ?? {};
    const userId = metadata.user_id;
    const planId = metadata.plan_id;
    if (!userId || !planId) throw new Error('Subscription metadata is incomplete');
    const priceId = subscription.items?.data?.[0]?.price?.id;
    const plan = await this.db.execute({ sql: 'SELECT id FROM membership_plans WHERE stripe_price_id = ?', args: [priceId] });
    const resolvedPlanId = plan.rows?.[0]?.id ?? planId;
    const timestamp = isoNow();
    const existing = await this.db.execute({ sql: 'SELECT id FROM subscriptions WHERE stripe_subscription_id = ?', args: [subscription.id] });
    const periodStart = unixSeconds(subscription.current_period_start);
    const periodEnd = unixSeconds(subscription.current_period_end);
    const values = [userId, resolvedPlanId, subscription.customer, subscription.id, subscription.status, periodStart, periodEnd, subscription.cancel_at_period_end ? 1 : 0, timestamp];
    if (existing.rows?.length) {
      await this.db.execute({ sql: `UPDATE subscriptions SET user_id = ?, plan_id = ?, stripe_customer_id = ?, status = ?, current_period_start = ?, current_period_end = ?, cancel_at_period_end = ?, updated_at = ? WHERE stripe_subscription_id = ?`, args: [...values.slice(0, 8), subscription.id] });
    } else {
      await this.db.execute({ sql: `INSERT INTO subscriptions (id,user_id,plan_id,stripe_customer_id,stripe_subscription_id,status,current_period_start,current_period_end,cancel_at_period_end,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`, args: [newId(), ...values, timestamp] });
    }
  }

  async hasAccess(userId, nowIso = isoNow()) {
    const row = await this.db.execute({ sql: `SELECT * FROM subscriptions WHERE user_id = ? AND status IN ('trialing','active','past_due') AND (current_period_end IS NULL OR current_period_end > ?)`, args: [userId, nowIso] });
    return row.rows?.some((subscription) => subscriptionGrantsAccess(subscription, nowIso)) ?? false;
  }

  async getSubscription(userId) {
    const row = await this.db.execute({ sql: 'SELECT * FROM subscriptions WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1', args: [userId] });
    return row.rows?.[0] ?? null;
  }
}

function unixSeconds(value) {
  if (!value) return null;
  return new Date(Number(value) * 1000).toISOString();
}

export function planCatalog() {
  return [
    { id: 'monthly', name: 'Monthly accompaniment', amount: MONTHLY.amount, currency: MONTHLY.currency, interval: MONTHLY.interval },
    { id: 'annual', name: 'Annual accompaniment', amount: ANNUAL.amount, currency: ANNUAL.currency, interval: ANNUAL.interval }
  ];
}

import { newId } from '../../lib/id.mjs';
import { isoNow } from '../../lib/time.mjs';

export class AdminService {
  constructor({ db, meetings, billing }) {
    this.db = db;
    this.meetings = meetings;
    this.billing = billing;
  }

  async listMembers() {
    const rows = await this.db.execute({ sql: `SELECT u.id,u.name,u.email,u.role,s.status,s.current_period_end,s.cancel_at_period_end FROM users u LEFT JOIN subscriptions s ON s.user_id = u.id WHERE u.role = 'member' ORDER BY u.created_at DESC`, args: [] });
    return rows.rows ?? [];
  }

  async listPlans() { return this.billing.listPlans(); }

  async createPlan(adminId, input) {
    if (!input.stripeProductId || !input.stripePriceId) throw new Error('Stripe product and price IDs are required');
    const id = newId();
    await this.db.execute({ sql: `INSERT INTO membership_plans (id,name,description,stripe_product_id,stripe_price_id,billing_interval,features,is_active,created_at) VALUES (?,?,?,?,?,?,?,?,?)`, args: [id, input.name, input.description, input.stripeProductId, input.stripePriceId, input.billingInterval, JSON.stringify(input.features ?? []), input.isActive ? 1 : 0, isoNow()] });
    return { id };
  }

  async revokeSessions(userId) {
    await this.db.execute({ sql: 'UPDATE auth_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', args: [isoNow(), userId] });
  }
}

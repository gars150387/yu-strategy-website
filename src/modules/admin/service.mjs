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

  async listPlans() {
    const rows = await this.db.execute({ sql: 'SELECT * FROM membership_plans ORDER BY created_at DESC', args: [] });
    return rows.rows ?? [];
  }

  async createPlan(adminId, input) {
    if (!input.stripeProductId || !input.stripePriceId) throw new Error('Stripe product and price IDs are required');
    const id = newId();
    await this.db.execute({ sql: `INSERT INTO membership_plans (id,name,description,stripe_product_id,stripe_price_id,billing_interval,features,is_active,created_at) VALUES (?,?,?,?,?,?,?,?,?)`, args: [id, input.name, input.description, input.stripeProductId, input.stripePriceId, input.billingInterval, JSON.stringify(input.features ?? []), input.isActive === false ? 0 : 1, isoNow()] });
    await this.audit(adminId, 'plan.created', { planId: id });
    return { id };
  }

  async revokeSessions(adminId, userId) {
    await this.db.execute({ sql: 'UPDATE auth_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', args: [isoNow(), userId] });
    await this.audit(adminId, 'member.sessions_revoked', { userId });
  }

  async listMeetings() {
    const rows = await this.db.execute({ sql: 'SELECT * FROM zoom_meetings ORDER BY start_time DESC', args: [] });
    return rows.rows ?? [];
  }

  async createMeeting(adminId, input) {
    if (!input.title || !input.startIso || !input.durationMinutes || !input.timezone) throw new Error('Meeting details are required');
    const meeting = await this.meetings.createMeeting(adminId, input);
    await this.audit(adminId, 'meeting.created', { meetingId: meeting.id });
    return meeting;
  }

  async grantMeeting(adminId, meetingId, input) {
    if (!input.userId && !input.planId) throw new Error('A member or plan is required');
    await this.meetings.grantAccess(meetingId, { userId: input.userId || null, planId: input.planId || null });
    await this.audit(adminId, 'meeting.access_granted', { meetingId, userId: input.userId || null, planId: input.planId || null });
  }

  async listResources() {
    const rows = await this.db.execute({ sql: `SELECT r.*, p.name AS plan_name FROM resources r JOIN membership_plans p ON p.id = r.plan_id ORDER BY r.created_at DESC`, args: [] });
    return rows.rows ?? [];
  }

  async createResource(adminId, input) {
    if (!input.title || !input.resourceUrl || !input.resourceType || !input.planId) throw new Error('Resource details are required');
    const id = newId();
    await this.db.execute({ sql: 'INSERT INTO resources (id,title,description,resource_type,resource_url,plan_id,created_at) VALUES (?,?,?,?,?,?,?)', args: [id, input.title, input.description ?? '', input.resourceType, input.resourceUrl, input.planId, isoNow()] });
    await this.audit(adminId, 'resource.created', { resourceId: id, planId: input.planId });
    return { id };
  }

  async listBillingEvents() {
    const rows = await this.db.execute({ sql: 'SELECT * FROM stripe_webhook_events ORDER BY created_at DESC LIMIT 100', args: [] });
    return rows.rows ?? [];
  }

  async listAuditEvents() {
    const rows = await this.db.execute({ sql: `SELECT a.*, u.email AS actor_email FROM audit_events a LEFT JOIN users u ON u.id = a.actor_user_id ORDER BY a.created_at DESC LIMIT 100`, args: [] });
    return rows.rows ?? [];
  }

  async audit(actorUserId, action, metadata) {
    await this.db.execute({ sql: 'INSERT INTO audit_events (id,actor_user_id,action,metadata,created_at) VALUES (?,?,?,?,?)', args: [newId(), actorUserId, action, JSON.stringify(metadata), isoNow()] });
  }
}

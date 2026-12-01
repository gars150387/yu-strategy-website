import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@libsql/client';
import { migrate } from '../src/lib/db.mjs';
import { MeetingService } from '../src/modules/meetings/service.mjs';
import { newId } from '../src/lib/id.mjs';

class FakeZoom {
  constructor() {
    this.calls = [];
  }

  async createMeeting(input) {
    this.calls.push(['create', input]);
    return { id: 'zoom-1', join_url: 'https://zoom.us/j/zoom-1' };
  }

  async updateMeeting(id, input) {
    this.calls.push(['update', id, input]);
    return { id };
  }

  async cancelMeeting(id) {
    this.calls.push(['cancel', id]);
    return { cancelled: true };
  }
}

async function fixture(startIso = new Date().toISOString()) {
  const db = createClient({ url: ':memory:' });
  await migrate(db);
  const now = '2026-11-17T00:00:00.000Z';
  const userId = newId();
  const planId = newId();
  await db.execute({ sql: `INSERT INTO users (id,name,email,password_hash,role,created_at,updated_at) VALUES (?,?,?,?,?,?,?)`, args: [userId, 'Ana', 'ana@example.com', 'hash', 'member', now, now] });
  await db.execute({ sql: `INSERT INTO membership_plans (id,name,description,stripe_product_id,stripe_price_id,billing_interval,features,is_active,created_at) VALUES (?,?,?,?,?,?,?,?,?)`, args: [planId, 'Monthly', 'Monthly', 'prod', 'price', 'month', '[]', 1, now] });
  await db.execute({ sql: `INSERT INTO subscriptions (id,user_id,plan_id,stripe_customer_id,stripe_subscription_id,status,current_period_start,current_period_end,cancel_at_period_end,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`, args: [newId(), userId, planId, 'cus', 'sub', 'active', now, '2026-12-01T00:00:00.000Z', 0, now, now] });
  const zoom = new FakeZoom();
  const meetings = new MeetingService({ db, zoom });
  const meeting = await meetings.createMeeting(userId, { title: 'Coaching', description: 'Review', startIso, durationMinutes: 60, timezone: 'UTC' });
  await meetings.grantAccess(meeting.id, { planId });
  return { db, zoom, meetings, userId, planId, meeting, startIso };
}

test('creates and updates an authorized Zoom meeting', async () => {
  const { zoom, meetings, userId, meeting } = await fixture();
  const updated = await meetings.updateMeeting(meeting.id, userId, { title: 'Updated', description: 'Updated review', startIso: '2026-11-17T11:00:00.000Z', durationMinutes: 45, timezone: 'UTC' });
  assert.equal(updated.title, 'Updated');
  assert.equal(zoom.calls.filter(([name]) => name === 'create').length, 1);
  assert.equal(zoom.calls.filter(([name]) => name === 'update').length, 1);
});

test('rejects join for unauthorized user and allows plan grant in window', async () => {
  const { meetings, userId, meeting, startIso } = await fixture();
  const unauthorized = { id: newId() };
  await assert.rejects(meetings.joinMeeting(meeting.id, unauthorized, async () => true), /denied/);
  const result = await meetings.joinMeeting(meeting.id, { id: userId }, async () => true);
  assert.equal(result.externalUrl, 'https://zoom.us/j/zoom-1');
  assert.ok(Date.parse(startIso) > 0);
});

test('rejects join outside meeting window', async () => {
  const { meetings, userId, meeting } = await fixture(new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString());
  await assert.rejects(meetings.joinMeeting(meeting.id, { id: userId }, async () => true), /not open/);
});

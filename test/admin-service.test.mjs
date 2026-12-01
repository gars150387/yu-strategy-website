import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@libsql/client';
import { migrate } from '../src/lib/db.mjs';
import { AdminService } from '../src/modules/admin/service.mjs';
import { SessionStore } from '../src/lib/session-store.mjs';
import { AuthService } from '../src/modules/auth/service.mjs';

test('admin lists members and revokes sessions server-side', async () => {
  const db = createClient({ url: ':memory:' });
  await migrate(db);
  const now = '2026-11-17T00:00:00.000Z';
  await db.execute({ sql: `INSERT INTO users (id,name,email,password_hash,role,created_at,updated_at) VALUES (?,?,?,?,?,?,?)`, args: ['admin-1', 'Admin', 'admin@example.com', 'hash', 'admin', now, now] });
  await db.execute({ sql: `INSERT INTO users (id,name,email,password_hash,role,created_at,updated_at) VALUES (?,?,?,?,?,?,?)`, args: ['u1', 'Member', 'member@example.com', 'hash', 'member', now, now] });
  const sessions = new SessionStore({ db, secret: 'test-secret-'.repeat(4) });
  const auth = new AuthService({ db, sessions });
  const { token } = await sessions.start('u1', {});
  const service = new AdminService({ db, meetings: {}, billing: {} });
  assert.equal((await service.listMembers())[0].email, 'member@example.com');
  await service.revokeSessions('admin-1', 'u1');
  assert.equal(await auth.requireSession(token), null);
});

test('admin records audited plan, meeting access and resource changes', async () => {
  const db = createClient({ url: ':memory:' });
  await migrate(db);
  const now = '2026-11-19T00:00:00.000Z';
  await db.execute({ sql: `INSERT INTO users (id,name,email,password_hash,role,created_at,updated_at) VALUES (?,?,?,?,?,?,?)`, args: ['admin', 'Admin', 'admin@example.com', 'hash', 'admin', now, now] });
  const meetings = {
    async createMeeting() { return { id: 'meeting-1' }; },
    async grantAccess(id, input) { assert.equal(id, 'meeting-1'); assert.equal(input.planId, 'plan-1'); }
  };
  const service = new AdminService({ db, meetings, billing: {} });
  const plan = await service.createPlan('admin', { name: 'Plan', description: 'Description', stripeProductId: 'prod-1', stripePriceId: 'price-1', billingInterval: 'month' });
  await db.execute({ sql: 'UPDATE membership_plans SET id = ? WHERE id = ?', args: ['plan-1', plan.id] });
  await service.createMeeting('admin', { title: 'Session', startIso: now, durationMinutes: 60, timezone: 'UTC' });
  await service.grantMeeting('admin', 'meeting-1', { planId: 'plan-1' });
  await service.createResource('admin', { title: 'Guide', resourceUrl: 'https://example.test/guide', resourceType: 'link', planId: 'plan-1' });
  assert.equal((await service.listResources()).length, 1);
  assert.equal((await service.listAuditEvents()).length, 4);
});

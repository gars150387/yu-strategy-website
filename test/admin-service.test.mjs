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
  await db.execute({ sql: `INSERT INTO users (id,name,email,password_hash,role,created_at,updated_at) VALUES (?,?,?,?,?,?,?)`, args: ['u1', 'Member', 'member@example.com', 'hash', 'member', now, now] });
  const sessions = new SessionStore({ db, secret: 'test-secret-'.repeat(4) });
  const auth = new AuthService({ db, sessions });
  const { token } = await sessions.start('u1', {});
  const service = new AdminService({ db, meetings: {}, billing: {} });
  assert.equal((await service.listMembers())[0].email, 'member@example.com');
  await service.revokeSessions('u1');
  assert.equal(await auth.requireSession(token), null);
});

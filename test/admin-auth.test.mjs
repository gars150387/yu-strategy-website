import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@libsql/client';
import { migrate } from '../src/lib/db.mjs';
import { SessionStore } from '../src/lib/session-store.mjs';
import { AuthService } from '../src/modules/auth/service.mjs';
import { requireAdminRoute } from '../src/lib/authorize.mjs';

test('member session is rejected from admin-only authorization', async () => {
  const db = createClient({ url: ':memory:' });
  await migrate(db);
  const sessions = new SessionStore({ db, secret: 'test-secret-'.repeat(4) });
  const auth = new AuthService({ db, sessions });
  await auth.register({ name: 'Member', email: 'member@example.com', password: 'correct horse battery staple' });
  const { session } = await auth.login({ email: 'member@example.com', password: 'correct horse battery staple' }, {});
  const request = new Request('https://example.test/api/admin/members', { headers: { cookie: `ytbs_session=${session.token}` } });
  const result = await requireAdminRoute({ auth, sessions }, request);
  assert.equal(result.error.status, 403);
});

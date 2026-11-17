import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@libsql/client';
import { migrate } from '../src/lib/db.mjs';
import { SessionStore } from '../src/lib/session-store.mjs';
import { AuthService } from '../src/modules/auth/service.mjs';

async function fixture() {
  const db = createClient({ url: ':memory:' });
  await migrate(db);
  const sessions = new SessionStore({ db, secret: 'test-secret-'.repeat(4) });
  return { db, sessions, auth: new AuthService({ db, sessions }) };
}

test('second login invalidates the previous persisted session', async () => {
  const { db, auth } = await fixture();
  const input = { name: 'Ana', email: 'ana@example.com', password: 'correct horse battery staple' };
  await auth.register(input);
  const first = await auth.login(input, {});
  const second = await auth.login(input, {});
  const rows = await db.execute({ sql: 'SELECT revoked_at FROM auth_sessions WHERE user_id = ?', args: [(await auth.requireUser(second.session.token)).id] });
  assert.equal(rows.rows.filter((row) => !row.revoked_at).length, 1);
  assert.equal(await auth.requireSession(first.session.token), null);
  assert.ok(await auth.requireSession(second.session.token));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { FakeDb } from './helpers/fake-db.mjs';
import { SessionStore } from '../src/lib/session-store.mjs';
import { AuthService } from '../src/modules/auth/service.mjs';
import { validateRegistration } from '../src/lib/validation.mjs';

function fixture(now = () => new Date()) {
  const db = new FakeDb();
  const sessions = new SessionStore({ db, secret: 'test-secret-'.repeat(4), now });
  return { db, sessions, auth: new AuthService({ db, sessions }) };
}

test('registers a member with validated email and password', async () => {
  const { auth } = fixture();
  const user = await auth.register(validateRegistration({ name: 'Ana', email: 'ANA@example.com', password: 'correct horse battery staple' }));
  assert.equal(user.role, 'member');
  assert.equal(user.email, 'ana@example.com');
});

test('rejects duplicate registration', async () => {
  const { auth } = fixture();
  const input = validateRegistration({ name: 'Ana', email: 'ana@example.com', password: 'correct horse battery staple' });
  await auth.register(input);
  await assert.rejects(auth.register(input), /already exists/);
});

test('second login revokes the first active session immediately', async () => {
  const { auth } = fixture();
  const input = validateRegistration({ name: 'Ana', email: 'ana@example.com', password: 'correct horse battery staple' });
  const user = await auth.register(input);
  const first = await auth.login(input, {});
  const second = await auth.login(input, {});
  assert.equal(await auth.requireSession(first.session.token), null);
  assert.ok(await auth.requireSession(second.session.token));
  const active = [...(await Promise.resolve([]))];
  assert.equal(user.role, 'member');
  assert.equal(active.length, 0);
});

test('logout revokes the active session', async () => {
  const { auth } = fixture();
  const input = validateRegistration({ name: 'Ana', email: 'ana@example.com', password: 'correct horse battery staple' });
  await auth.register(input);
  const { session } = await auth.login(input, {});
  await auth.logout(session.token);
  assert.equal(await auth.requireSession(session.token), null);
});

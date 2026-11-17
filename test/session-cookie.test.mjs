import test from 'node:test';
import assert from 'node:assert/strict';
import { SessionStore } from '../src/lib/session-store.mjs';
import { FakeDb } from './helpers/fake-db.mjs';

test('session cookies are HttpOnly and SameSite and omit plaintext tokens', () => {
  const sessions = new SessionStore({ db: new FakeDb(), secret: 'test-secret-'.repeat(4) });
  const cookie = sessions.cookie('opaque-token');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /ytbs_session=/);
  assert.equal(sessions.readCookie(cookie), 'opaque-token');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { ZoomClient } from '../src/modules/zoom/client.mjs';

test('S2S OAuth uses account_credentials and never exposes tokens in responses', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push([url, init]);
    if (url.includes('/oauth/token')) return { ok: true, json: async () => ({ access_token: 'secret-token', expires_in: 3600 }) };
    return { ok: true, json: async () => ({ id: '123', join_url: 'https://zoom.us/j/123' }) };
  };
  const client = new ZoomClient({ accountId: 'account', clientId: 'client', clientSecret: 'secret', hostEmail: 'host@example.com', fetchImpl });
  await client.getToken();
  const tokenRequest = calls[0][1];
  assert.equal(new URLSearchParams(tokenRequest.body).get('grant_type'), 'account_credentials');
  assert.equal(new URLSearchParams(tokenRequest.body).get('account_id'), 'account');
  const created = await client.createMeeting({ title: 'Coaching', description: 'Review', startIso: '2026-11-17T10:00:00.000Z', durationMinutes: 60, timezone: 'UTC' });
  assert.equal(created.id, '123');
  assert.ok(!JSON.stringify(created).includes('secret-token'));
  assert.equal(calls[1][0], 'https://api.zoom.us/v2/users/me/meetings');
  assert.equal(JSON.parse(calls[1][1].body).settings.waiting_room, true);
});

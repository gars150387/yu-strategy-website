import { createClient } from '@libsql/client';
import { migrate } from '../../lib/db.mjs';
import { SessionStore } from '../../lib/session-store.mjs';
import { AuthService } from '../auth/service.mjs';
import { BillingService } from './service.mjs';
import { newId } from '../../lib/id.mjs';

export async function createBillingRouteContext() {
  const db = createClient({ url: ':memory:' });
  await migrate(db);
  const now = '2026-11-17T00:00:00.000Z';
  const userId = newId();
  await db.execute({ sql: `INSERT INTO users (id,name,email,password_hash,role,created_at,updated_at) VALUES (?,?,?,?,?,?,?)`, args: [userId, 'Ana', 'ana@example.com', 'hash', 'member', now, now] });
  await db.execute({ sql: `INSERT INTO membership_plans (id,name,description,stripe_product_id,stripe_price_id,billing_interval,features,is_active,created_at) VALUES (?,?,?,?,?,?,?,?,?)`, args: ['monthly', 'Monthly', 'Monthly accompaniment', 'prod_m', 'price_m', 'month', '[]', 1, now] });
  const stripe = {
    customers: { create: async () => ({ id: 'cus_test' }) },
    checkout: { sessions: { create: async () => ({ id: 'cs_test', url: 'https://stripe.test/checkout' }) } },
    billingPortal: { sessions: { create: async () => ({ url: 'https://stripe.test/portal' }) } }
  };
  const sessions = new SessionStore({ db, secret: 'test-secret-'.repeat(4) });
  const auth = new AuthService({ db, sessions });
  const billing = new BillingService({ db, stripe, appUrl: 'https://example.test' });
  const { token } = await sessions.start(userId, {});
  const context = { db, sessions, auth, billing, stripe, appUrl: 'https://example.test', requiredEnv: (name) => name };
  return { context, token, userId };
}

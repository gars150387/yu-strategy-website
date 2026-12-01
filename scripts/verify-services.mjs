import Stripe from 'stripe';
import { createClient } from '@libsql/client';
import { requiredEnv } from '../src/lib/env.mjs';
import { ZoomClient } from '../src/modules/zoom/client.mjs';

const live = process.argv.includes('--live');
const required = ['APP_URL', 'SESSION_SECRET', 'TURSO_DATABASE_URL', 'TURSO_AUTH_TOKEN', 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'ZOOM_ACCOUNT_ID', 'ZOOM_CLIENT_ID', 'ZOOM_CLIENT_SECRET', 'ZOOM_HOST_EMAIL'];
for (const name of required) requiredEnv(name);
const appUrl = new URL(process.env.APP_URL);
if (appUrl.protocol !== 'https:' && live) throw new Error('APP_URL must use HTTPS for a live verification');
if (!process.env.STRIPE_SECRET_KEY.startsWith('sk_test_')) throw new Error('Use a Stripe test-mode secret key until production approval');
console.log('Environment configuration is complete.');
if (!live) {
  console.log('Run with --live to verify Turso, Stripe, and Zoom credentials.');
  process.exit(0);
}

const db = createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN });
await db.execute('SELECT 1');
console.log('Turso connection verified.');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
await stripe.accounts.retrieve();
console.log('Stripe test-mode credentials verified.');

const zoom = new ZoomClient({
  accountId: process.env.ZOOM_ACCOUNT_ID,
  clientId: process.env.ZOOM_CLIENT_ID,
  clientSecret: process.env.ZOOM_CLIENT_SECRET,
  hostEmail: process.env.ZOOM_HOST_EMAIL
});
await zoom.getToken();
console.log('Zoom Server-to-Server OAuth verified.');

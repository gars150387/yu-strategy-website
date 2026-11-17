import { createDbClient } from './db.mjs';
import { SessionStore } from './session-store.mjs';
import { AuthService } from '../modules/auth/service.mjs';
import { RateLimiter } from '../modules/auth/rate-limiter.mjs';
import { BillingService } from '../modules/billing/service.mjs';
import { ZoomClient } from '../modules/zoom/client.mjs';
import { MeetingService } from '../modules/meetings/service.mjs';
import { ResourceService } from '../modules/resources/service.mjs';
import { AdminService } from '../modules/admin/service.mjs';
import Stripe from 'stripe';
import { requiredEnv } from './env.mjs';

let context;

export function getAppContext() {
  if (!context) {
    const db = createDbClient();
    const stripe = new Stripe(requiredEnv('STRIPE_SECRET_KEY'));
    const sessions = new SessionStore({ db, secret: requiredEnv('SESSION_SECRET') });
    const billing = new BillingService({ db, stripe, appUrl: requiredEnv('APP_URL') });
    const zoom = new ZoomClient({ accountId: requiredEnv('ZOOM_ACCOUNT_ID'), clientId: requiredEnv('ZOOM_CLIENT_ID'), clientSecret: requiredEnv('ZOOM_CLIENT_SECRET'), hostEmail: process.env.ZOOM_HOST_EMAIL ?? '' });
    const meetings = new MeetingService({ db, zoom });
    const resources = new ResourceService({ db });
    const admin = new AdminService({ db, meetings, billing });
    context = { db, stripe, sessions, auth: new AuthService({ db, sessions }), billing, zoom, meetings, resources, admin, limiter: new RateLimiter(), requiredEnv };
  }
  return context;
}

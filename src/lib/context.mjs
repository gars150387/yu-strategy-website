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
import { requiredEnv, requiredUrl } from './env.mjs';

let context;

export function getAppContext() {
  if (!context) {
    const db = createDbClient();
    const appUrl = requiredUrl('APP_URL').toString().replace(/\/$/, '');
    const sessions = new SessionStore({ db, secret: requiredEnv('SESSION_SECRET') });
    context = { db, sessions, auth: new AuthService({ db, sessions }), limiter: new RateLimiter(), requiredEnv, appUrl };
    Object.defineProperties(context, {
      stripe: { get: () => new Stripe(requiredEnv('STRIPE_SECRET_KEY')) },
      billing: { get: () => new BillingService({ db, stripe: context.stripe, appUrl }) },
      zoom: { get: () => new ZoomClient({ accountId: requiredEnv('ZOOM_ACCOUNT_ID'), clientId: requiredEnv('ZOOM_CLIENT_ID'), clientSecret: requiredEnv('ZOOM_CLIENT_SECRET'), hostEmail: requiredEnv('ZOOM_HOST_EMAIL') }) },
      meetings: { get: () => new MeetingService({ db, zoom: context.zoom }) },
      resources: { get: () => new ResourceService({ db }) },
      admin: { get: () => new AdminService({ db, meetings: context.meetings, billing: context.billing }) }
    });
  }
  return context;
}

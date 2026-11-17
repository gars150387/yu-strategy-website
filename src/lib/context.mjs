import { createDbClient } from './db.mjs';
import { SessionStore } from './session-store.mjs';
import { AuthService } from '../modules/auth/service.mjs';
import { RateLimiter } from '../modules/auth/rate-limiter.mjs';
import { BillingService } from '../modules/billing/service.mjs';
import Stripe from 'stripe';
import { requiredEnv } from './env.mjs';

let context;

export function getAppContext() {
  if (!context) {
    const db = createDbClient();
    const stripe = new Stripe(requiredEnv('STRIPE_SECRET_KEY'));
    const sessions = new SessionStore({ db, secret: requiredEnv('SESSION_SECRET') });
    const billing = new BillingService({ db, stripe, appUrl: requiredEnv('APP_URL') });
    context = { db, stripe, sessions, auth: new AuthService({ db, sessions }), billing, limiter: new RateLimiter(), requiredEnv };
  }
  return context;
}

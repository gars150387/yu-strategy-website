import { createDbClient } from './db.mjs';
import { SessionStore } from './session-store.mjs';
import { AuthService } from '../modules/auth/service.mjs';
import { RateLimiter } from '../modules/auth/rate-limiter.mjs';
import { requiredEnv } from './env.mjs';

let context;

export function getAppContext() {
  if (!context) {
    const db = createDbClient();
    const sessions = new SessionStore({ db, secret: requiredEnv('SESSION_SECRET') });
    context = {
      db,
      sessions,
      auth: new AuthService({ db, sessions }),
      limiter: new RateLimiter(),
      requiredEnv
    };
  }
  return context;
}

import { createHash } from 'node:crypto';
import { newId } from './id.mjs';
import { createSessionToken } from './hash.mjs';

const TOKEN_COOKIE = 'ytbs_session';
const ABSOLUTE_TTL_MS = 24 * 60 * 60 * 1000;
const INACTIVITY_TTL_MS = 2 * 60 * 60 * 1000;

export class SessionStore {
  constructor({ db, secret, now = () => new Date() }) {
    if (!secret || secret.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters');
    this.db = db;
    this.secret = secret;
    this.now = now;
  }

  async start(userId, metadata = {}) {
    const { token, tokenHash } = createSessionToken(this.secret);
    const timestamp = this.now().toISOString();
    await this.db.execute({ sql: 'UPDATE auth_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', args: [timestamp, userId] });
    try {
      await this.db.execute({
        sql: `INSERT INTO auth_sessions (id,user_id,token_hash,created_at,last_activity_at,expires_at,revoked_at,ip_address,user_agent)
              VALUES (?,?,?,?,?,?,?,?,?)`,
        args: [newId(), userId, tokenHash, timestamp, timestamp, new Date(this.now().getTime() + ABSOLUTE_TTL_MS).toISOString(), null, metadata.ipAddress ?? null, metadata.userAgent ?? null]
      });
    } catch (error) {
      if (String(error?.code ?? error?.message).includes('UNIQUE')) {
        await this.db.execute({ sql: 'UPDATE auth_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', args: [timestamp, userId] });
        await this.db.execute({
          sql: `INSERT INTO auth_sessions (id,user_id,token_hash,created_at,last_activity_at,expires_at,revoked_at,ip_address,user_agent)
                VALUES (?,?,?,?,?,?,?,?,?)`,
          args: [newId(), userId, tokenHash, timestamp, timestamp, new Date(this.now().getTime() + ABSOLUTE_TTL_MS).toISOString(), null, metadata.ipAddress ?? null, metadata.userAgent ?? null]
        });
      } else throw error;
    }
    return { token, expiresAt: this.now().toISOString() };
  }

  async resolve(token) {
    if (!token) return null;
    const tokenHash = hashToken(token, this.secret);
    const row = await this.db.execute({ sql: 'SELECT * FROM auth_sessions WHERE token_hash = ?', args: [tokenHash] });
    const session = row.rows?.[0];
    if (!session || session.revoked_at || Date.parse(session.expires_at) <= this.now().getTime()) return null;
    if (this.now().getTime() - Date.parse(session.last_activity_at) > INACTIVITY_TTL_MS) {
      await this.revokeByToken(token);
      return null;
    }
    await this.db.execute({ sql: 'UPDATE auth_sessions SET last_activity_at = ? WHERE id = ?', args: [this.now().toISOString(), session.id] });
    return { id: session.id, userId: session.user_id, expiresAt: session.expires_at };
  }

  async revokeByToken(token) {
    await this.db.execute({ sql: 'UPDATE auth_sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL', args: [this.now().toISOString(), hashToken(token, this.secret)] });
  }

  async revokeAll(userId) {
    await this.db.execute({ sql: 'UPDATE auth_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', args: [this.now().toISOString(), userId] });
  }

  cookie(token) {
    const attrs = [`${TOKEN_COOKIE}=${token}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${Math.floor(INACTIVITY_TTL_MS / 1000)}`];
    if (process.env.NODE_ENV === 'production') attrs.push('Secure');
    return attrs.join('; ');
  }

  clearCookie() {
    return `${TOKEN_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;
  }

  readCookie(header) {
    const match = String(header ?? '').split('; ').map((part) => part.split('=')).find(([key]) => key === TOKEN_COOKIE);
    return match?.[1] ? decodeURIComponent(match[1]) : null;
  }
}

function hashToken(token, secret) {
  return createHash('sha256').update(`${token}:${createHash('sha256').update(`${secret}:${token}`).digest('hex')}`).digest('hex');
}

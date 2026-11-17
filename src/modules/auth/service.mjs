import { newId } from '../../lib/id.mjs';
import { hashPassword, verifyPassword } from '../../lib/password.mjs';
import { isoNow } from '../../lib/time.mjs';

export class AuthService {
  constructor({ db, sessions }) {
    this.db = db;
    this.sessions = sessions;
  }

  async register(input) {
    const existing = await this.db.execute({ sql: 'SELECT id FROM users WHERE email = ?', args: [input.email] });
    if (existing.rows?.length) throw new Error('An account with this email already exists');
    const id = newId();
    const timestamp = isoNow();
    await this.db.execute({
      sql: `INSERT INTO users (id,name,email,password_hash,role,created_at,updated_at) VALUES (?,?,?,?,?,?,?)`,
      args: [id, input.name, input.email, await hashPassword(input.password), 'member', timestamp, timestamp]
    });
    return { id, name: input.name, email: input.email, role: 'member' };
  }

  async login(input, metadata) {
    const row = await this.db.execute({ sql: 'SELECT * FROM users WHERE email = ?', args: [String(input.email ?? '').trim().toLowerCase()] });
    const user = row.rows?.[0];
    if (!user || !(await verifyPassword(String(input.password ?? ''), user.password_hash))) throw new Error('Invalid email or password');
    const session = await this.sessions.start(user.id, metadata);
    return { user: publicUser(user), session };
  }

  async logout(token) {
    if (token) await this.sessions.revokeByToken(token);
  }

  async requireSession(token) {
    return this.sessions.resolve(token);
  }

  async requireUser(token) {
    const session = await this.requireSession(token);
    if (!session) return null;
    const row = await this.db.execute({ sql: 'SELECT * FROM users WHERE id = ?', args: [session.userId] });
    return row.rows?.[0] ? { ...publicUser(row.rows[0]), sessionId: session.id } : null;
  }

  async revoke(userId) {
    await this.sessions.revokeAll(userId);
  }
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

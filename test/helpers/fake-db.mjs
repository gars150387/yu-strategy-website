export class FakeDb {
  constructor() {
    this.users = new Map();
    this.sessions = new Map();
  }

  async execute({ sql, args = [] }) {
    if (sql.includes('INSERT INTO users')) {
      this.users.set(args[0], { id: args[0], name: args[1], email: args[2], password_hash: args[3], role: args[4], created_at: args[5], updated_at: args[6] });
      return { rows: [] };
    }
    if (sql.includes('SELECT id FROM users')) {
      const user = [...this.users.values()].find((item) => item.email.toLowerCase() === String(args[0]).toLowerCase());
      return { rows: user ? [{ id: user.id }] : [] };
    }
    if (sql.includes('SELECT * FROM users WHERE email')) {
      const user = [...this.users.values()].find((item) => item.email.toLowerCase() === String(args[0]).toLowerCase());
      return { rows: user ? [user] : [] };
    }
    if (sql.includes('SELECT * FROM users WHERE id')) {
      return { rows: this.users.has(args[0]) ? [this.users.get(args[0])] : [] };
    }
    if (sql.includes('UPDATE auth_sessions SET revoked_at')) {
      if (sql.includes('WHERE token_hash')) {
        for (const session of this.sessions.values()) if (session.token_hash === args[1] && !session.revoked_at) session.revoked_at = args[0];
      } else {
        for (const session of this.sessions.values()) if (session.user_id === args[1] && !session.revoked_at) session.revoked_at = args[0];
      }
      return { rows: [] };
    }
    if (sql.includes('UPDATE auth_sessions SET last_activity_at')) {
      const session = this.sessions.get(args[1]);
      if (session) session.last_activity_at = args[0];
      return { rows: [] };
    }
    if (sql.includes('INSERT INTO auth_sessions')) {
      this.sessions.set(args[0], { id: args[0], user_id: args[1], token_hash: args[2], created_at: args[3], last_activity_at: args[4], expires_at: args[5], revoked_at: args[6], ip_address: args[7], user_agent: args[8] });
      return { rows: [] };
    }
    if (sql.includes('SELECT * FROM auth_sessions WHERE token_hash')) {
      const session = [...this.sessions.values()].find((item) => item.token_hash === args[0]);
      return { rows: session ? [session] : [] };
    }
    throw new Error(`Unsupported SQL in test: ${sql}`);
  }

  async transaction(_mode, callback) {
    return callback((operation) => this.execute(operation));
  }
}

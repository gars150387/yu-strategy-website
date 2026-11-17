import { createClient } from '@libsql/client';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function createDbClient() {
  const url = process.env.TURSO_DATABASE_URL ?? 'file:local.db';
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!authToken && url.startsWith('file:')) return createClient({ url });
  if (!authToken) throw new Error('TURSO_AUTH_TOKEN is required for remote Turso connections');
  return createClient({ url, authToken });
}

export async function migrate(db) {
  const path = join(dirname(fileURLToPath(import.meta.url)), '..', 'migrations', '001_initial.sql');
  const sql = await readFile(path, 'utf8');
  for (const statement of sql.split(';').map((part) => part.trim()).filter(Boolean)) await db.executeMultiple(`${statement};`);
}

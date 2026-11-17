import { createClient } from '@libsql/client';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const databaseUrl = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
if (!databaseUrl || !authToken) throw new Error('TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are required');

const client = createClient({ url: databaseUrl, authToken });
const migrationPath = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'migrations', '001_initial.sql');
const sql = await readFile(migrationPath, 'utf8');
for (const statement of sql.split(';').map((part) => part.trim()).filter(Boolean)) {
  await client.executeMultiple(`${statement};`);
}
console.log('Migrations applied');

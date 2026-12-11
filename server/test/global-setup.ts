import { execFileSync } from 'node:child_process';
import pg from 'pg';
import { assertTestDatabase } from './test-database.js';

/** Creates the test database if needed and brings it up to date with the migrations. */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL ?? 'postgresql://bdg:bdg@localhost:5433/bdg_test';
  const name = assertTestDatabase(url);

  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: adminUrl.href });
  await admin.connect();
  try {
    const existing = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    // The name cannot be a bind parameter; assertTestDatabase limits it to [a-z0-9_].
    if (existing.rowCount === 0) await admin.query(`CREATE DATABASE "${name}"`);
  } finally {
    await admin.end();
  }

  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'inherit',
  });
}

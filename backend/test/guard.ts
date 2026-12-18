/**
 * Safety gate for the destructive end-to-end tests. Import this FIRST, before anything
 * that reaches for `src/db.js`.
 *
 * `bot.e2e.ts` empties production_jobs, orders_orderitem, orders_order and bot_staff with
 * unfiltered `deleteMany()` calls; both suites also create quotes and edit a product's
 * price. On 2026-12-18 that was run against the live Neon database and destroyed two
 * orders, the staff allow-list and a product price.
 *
 * The fix is to take DATABASE_URL out of the picture: the tests run against
 * SCRATCH_DATABASE_URL, or they refuse to start. Pointing that at the API's own database
 * is rejected too, so a copied-and-pasted production URL cannot slip through.
 */
// Loaded here, not just in src/config.ts, so SCRATCH_DATABASE_URL can live in .env rather
// than only on the command line. dotenv never overwrites a variable that is already set,
// so the DATABASE_URL assignment at the bottom of this file still wins.
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const die = (...lines: string[]): never => {
  console.error('\n  Refusing to run the destructive tests.\n');
  for (const line of lines) console.error(`  ${line}`);
  console.error('');
  process.exit(1);
};

const scratch = (process.env.SCRATCH_DATABASE_URL ?? '').trim();
if (!scratch) {
  die(
    'SCRATCH_DATABASE_URL is not set.',
    '',
    'These tests EMPTY the orders, order items, production jobs and bot staff tables,',
    'and overwrite a product price. They must never see a real database.',
    '',
    'Create a throwaway Neon branch, then:',
    '  SCRATCH_DATABASE_URL="postgresql://..." npm run db:push',
    '  SCRATCH_DATABASE_URL="postgresql://..." npm run db:seed',
    '  SCRATCH_DATABASE_URL="postgresql://..." npm test',
  );
}

/** Neon serves one database on both `host` and `host-pooler`; compare them as one. */
const identity = (url: string): string => {
  try {
    const u = new URL(url);
    return `${u.hostname.replace('-pooler', '')}${u.pathname}`.toLowerCase();
  } catch {
    return '';
  }
};

const envFile = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.env');
const configured = fs.existsSync(envFile)
  ? (fs.readFileSync(envFile, 'utf8').match(/^[^\S\r\n]*DATABASE_URL[^\S\r\n]*=[^\S\r\n]*"?([^"\r\n]+)"?/m)?.[1] ?? '').trim()
  : '';

if (!identity(scratch)) die(`SCRATCH_DATABASE_URL is not a valid connection string: ${scratch.slice(0, 40)}...`);

if (configured && identity(scratch) === identity(configured)) {
  die(
    'SCRATCH_DATABASE_URL points at the same database the API uses (backend/.env).',
    `  ${identity(scratch)}`,
    '',
    'Branch it in Neon and use the branch URL instead.',
  );
}

// From here on the suites see only the scratch database, whatever .env says.
process.env.DATABASE_URL = scratch;
console.log(`[guard] destructive tests -> ${identity(scratch)}\n`);

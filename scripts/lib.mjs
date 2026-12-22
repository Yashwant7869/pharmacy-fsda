/** Helpers for the maintenance scripts. */
import { execFileSync } from 'node:child_process';
import { pbkdf2Sync, randomBytes } from 'node:crypto';

export const DATABASE = 'up-fsda-db';

/** Same format as lib/server/password.ts: pbkdf2$100000$salt$hash */
export function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = pbkdf2Sync(password, salt, 100_000, 32, 'sha256');
  return `pbkdf2$100000$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export function sql(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') return String(value);
  return `'${String(value).replace(/'/g, "''")}'`;
}

/** Runs SQL on the local or remote D1 database and returns each statement's rows. */
export function runSql(command, { remote = false, persistTo } = {}) {
  const args = ['wrangler', 'd1', 'execute', DATABASE, remote ? '--remote' : '--local', '--yes', '--json', '--command', command];
  if (persistTo) args.push('--persist-to', persistTo);
  const output = execFileSync('npx', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  // Skip any "[wrangler:warn]" lines before the JSON array.
  const start = output.search(/^\[\s*\{/m);
  return JSON.parse(output.slice(start)).map((result) => result.results);
}

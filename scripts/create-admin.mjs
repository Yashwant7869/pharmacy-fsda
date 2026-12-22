#!/usr/bin/env node
/**
 * Creates a super admin, or resets an existing one's password.
 *
 *   npm run create-admin -- --remote --email you@example.com [--phone 9876543210]
 *
 * Prints a temporary password that must be changed at first login. Set
 * ADMIN_PASSWORD to choose it instead.
 */
import { randomInt } from 'node:crypto';
import { parseArgs } from 'node:util';
import { hashPassword, runSql, sql } from './lib.mjs';

const { values } = parseArgs({
  options: {
    email: { type: 'string' },
    phone: { type: 'string' },
    local: { type: 'boolean', default: false },
    remote: { type: 'boolean', default: false },
    'persist-to': { type: 'string' },
  },
});

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (values.local === values.remote) fail('Choose exactly one of --local or --remote');
const email = values.email?.trim().toLowerCase() || null;
const phone = values.phone?.replace(/[\s-]/g, '').replace(/^\+91/, '') || null;
if (!email && !phone) fail('Give --email and/or --phone');
if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fail('That email address is not valid');
if (phone && !/^[6-9]\d{9}$/.test(phone)) fail('The phone must be a 10-digit Indian mobile number');

const chosen = process.env.ADMIN_PASSWORD;
if (chosen && (chosen.length < 10 || !/[A-Za-z]/.test(chosen) || !/\d/.test(chosen))) {
  fail('ADMIN_PASSWORD needs at least 10 characters with letters and numbers');
}
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
const password = chosen || `${Array.from({ length: 14 }, () => alphabet[randomInt(alphabet.length)]).join('')}7a`;
const hash = sql(hashPassword(password));

const match = [email && `email = ${sql(email)}`, phone && `phone = ${sql(phone)}`].filter(Boolean).join(' OR ');
const options = { remote: values.remote, persistTo: values['persist-to'] };

const [existing] = runSql(`SELECT id, role FROM users WHERE ${match}`, options);
if (existing.some((user) => user.role !== 'superadmin')) fail('That email or phone belongs to a pharmacy owner account');
if (existing.length > 1) fail('The email and phone belong to two different accounts');

runSql(
  existing.length
    ? `UPDATE users SET password_hash = ${hash}, must_change_password = 1, failed_logins = 0, locked_until = NULL
         WHERE id = ${Number(existing[0].id)};
       DELETE FROM sessions WHERE user_id = ${Number(existing[0].id)};`
    : `INSERT INTO users (email, phone, password_hash, role, must_change_password)
         VALUES (${sql(email)}, ${sql(phone)}, ${hash}, 'superadmin', 1);`,
  options,
);

console.log(`\n${existing.length ? 'Reset' : 'Created'} super admin ${email ?? phone} (${values.remote ? 'remote' : 'local'}).`);
if (!chosen) console.log(`Temporary password: ${password}`);
console.log('Sign in at /superadmin/login and choose a new password.\n');

/**
 * PBKDF2-SHA256 password hashing on Web Crypto.
 * Format: pbkdf2$<iterations>$<salt base64>$<hash base64>
 */

/** The most Cloudflare Workers allows for PBKDF2 in one request. */
export const ITERATIONS = 100_000;

/** Hashes created by the first version of the app: SHA-256(password + fixed salt). */
const LEGACY_SALT = '_fsda_salt_2026';

/** Verified against when an account does not exist, so responses take equal time. */
export const DUMMY_HASH = 'pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';

const encoder = new TextEncoder();

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations },
    key,
    256,
  );
  return new Uint8Array(bits);
}

function equal(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt, ITERATIONS);
  return `pbkdf2$${ITERATIONS}$${toBase64(salt)}$${toBase64(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<{ ok: boolean; needsRehash: boolean }> {
  const [scheme, iterations, salt, hash] = stored.split('$');
  if (scheme === 'pbkdf2' && iterations && salt && hash) {
    const rounds = Number(iterations);
    const ok = equal(await derive(password, fromBase64(salt), rounds), fromBase64(hash));
    return { ok, needsRehash: ok && rounds < ITERATIONS };
  }
  if (/^[0-9a-f]{64}$/.test(stored)) {
    const ok = equal(encoder.encode(await sha256Hex(password + LEGACY_SALT)), encoder.encode(stored));
    return { ok, needsRehash: ok };
  }
  return { ok: false, needsRehash: false };
}

/** A random temporary password without look-alike characters. */
export function generatePassword(length = 12): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const limit = 256 - (256 % alphabet.length);
  for (;;) {
    let password = '';
    while (password.length < length) {
      for (const byte of crypto.getRandomValues(new Uint8Array(length * 2))) {
        if (byte < limit && password.length < length) password += alphabet[byte % alphabet.length];
      }
    }
    if (/[A-Za-z]/.test(password) && /\d/.test(password)) return password;
  }
}

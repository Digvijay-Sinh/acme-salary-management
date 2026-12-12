import { randomBytes, scrypt, scryptSync, timingSafeEqual } from 'crypto';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;
const SALT_BYTES = 16;

interface ParsedScryptHash {
  N: number;
  r: number;
  p: number;
  salt: Buffer;
  hash: Buffer;
}

function formatScryptHash(N: number, r: number, p: number, salt: Buffer, derivedKey: Buffer): string {
  return `$scrypt$N=${N},r=${r},p=${p}$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
}

function parseScryptHash(storedHash: string): ParsedScryptHash | null {
  const parts = storedHash.split('$');
  // Expected: ['', 'scrypt', 'N=...,r=...,p=...', '<saltHex>', '<hashHex>']
  if (parts.length !== 5 || parts[0] !== '' || parts[1] !== 'scrypt') {
    return null;
  }

  const paramMatch = /^N=(\d+),r=(\d+),p=(\d+)$/.exec(parts[2]);
  if (!paramMatch) {
    return null;
  }

  const N = Number(paramMatch[1]);
  const r = Number(paramMatch[2]);
  const p = Number(paramMatch[3]);
  if (!Number.isSafeInteger(N) || N <= 1 || !Number.isSafeInteger(r) || r <= 0 || !Number.isSafeInteger(p) || p <= 0) {
    return null;
  }

  const saltHex = parts[3];
  const hashHex = parts[4];
  if (!/^[0-9a-f]+$/i.test(saltHex) || !/^[0-9a-f]+$/i.test(hashHex) || saltHex.length % 2 !== 0 || hashHex.length % 2 !== 0) {
    return null;
  }

  const salt = Buffer.from(saltHex, 'hex');
  const hash = Buffer.from(hashHex, 'hex');
  if (salt.length === 0 || hash.length === 0) {
    return null;
  }

  return { N, r, p, salt, hash };
}

function scryptAsync(
  password: string,
  salt: Buffer,
  keylen: number,
  options: { N: number; r: number; p: number }
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keylen, options, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(derivedKey);
    });
  });
}

/**
 * Hash a plaintext password using Node's built-in crypto.scrypt.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const derivedKey = await scryptAsync(password, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return formatScryptHash(SCRYPT_N, SCRYPT_R, SCRYPT_P, salt, derivedKey);
}

/**
 * Synchronously hash a plaintext password using Node's built-in crypto.scryptSync.
 */
export function hashPasswordSync(password: string): string {
  const salt = randomBytes(SALT_BYTES);
  const derivedKey = scryptSync(password, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return formatScryptHash(SCRYPT_N, SCRYPT_R, SCRYPT_P, salt, derivedKey);
}

/**
 * Verify a plaintext password against a stored $scrypt$ hash using constant-time comparison.
 */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parsed = parseScryptHash(storedHash);
  if (!parsed) {
    return false;
  }

  const derivedKey = await scryptAsync(password, parsed.salt, parsed.hash.length, {
    N: parsed.N,
    r: parsed.r,
    p: parsed.p,
  });

  if (derivedKey.length !== parsed.hash.length) {
    return false;
  }

  return timingSafeEqual(derivedKey, parsed.hash);
}

import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

const SCRYPT_PREFIX = 'scrypt$';
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;

function scryptAsync(password, salt, keyLen, options) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keyLen, options, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

/**
 * Hash a password using Node's native C++ crypto.scrypt (runs asynchronously
 * on the libuv thread pool — non-blocking and substantially faster than pure-JS bcryptjs).
 */
export async function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scryptAsync(plainPassword, salt, KEY_LEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return `${SCRYPT_PREFIX}${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derived.toString('hex')}`;
}

/**
 * Verify a plaintext password against either a native scrypt hash or a legacy
 * bcryptjs hash ($2a$/$2b$/$2y$). Returns { valid, needsUpgrade }.
 */
export async function verifyPassword(plainPassword, storedHash) {
  if (typeof plainPassword !== 'string' || typeof storedHash !== 'string' || !storedHash) {
    return { valid: false, needsUpgrade: false };
  }

  if (storedHash.startsWith(SCRYPT_PREFIX)) {
    const parts = storedHash.split('$');
    if (parts.length !== 6) return { valid: false, needsUpgrade: false };
    const [, nStr, rStr, pStr, salt, expectedHex] = parts;
    const N = Number(nStr);
    const r = Number(rStr);
    const p = Number(pStr);
    if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p) || !salt || !expectedHex) {
      return { valid: false, needsUpgrade: false };
    }
    try {
      const expected = Buffer.from(expectedHex, 'hex');
      const derived = await scryptAsync(plainPassword, salt, expected.length, { N, r, p });
      const valid = derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
      return { valid, needsUpgrade: false };
    } catch {
      return { valid: false, needsUpgrade: false };
    }
  }

  const valid = await bcrypt.compare(plainPassword, storedHash);
  return { valid, needsUpgrade: valid };
}

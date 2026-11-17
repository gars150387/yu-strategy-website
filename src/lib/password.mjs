import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const SCRYPT_KEY_LENGTH = 32;

export async function hashPassword(password) {
  validatePassword(password);
  const salt = randomBytes(16);
  const key = await new Promise((resolve, reject) => {
    scrypt(password, salt, SCRYPT_KEY_LENGTH, (error, derived) => error ? reject(error) : resolve(derived));
  });
  return `scrypt$16$${salt.toString('hex')}$${key.toString('hex')}`;
}

export async function verifyPassword(password, encoded) {
  try {
    const [algorithm, saltLength, saltHex, keyHex] = encoded.split('$');
    if (algorithm !== 'scrypt') return false;
    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(keyHex, 'hex');
    const actual = await new Promise((resolve, reject) => {
      scrypt(password, salt, expected.length, (error, derived) => error ? reject(error) : resolve(derived));
    });
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
    throw new Error('Password must be between 12 and 128 characters');
  }
}

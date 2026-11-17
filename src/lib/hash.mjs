import { createHash, randomBytes } from 'node:crypto';

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function createSessionToken(secret) {
  const token = randomBytes(32).toString('base64url');
  const signature = sha256(`${secret}:${token}`);
  return { token, tokenHash: sha256(`${token}:${signature}`) };
}

export function verifySessionToken(token, tokenHash, secret) {
  if (!token || !tokenHash) return false;
  return timingSafeEqualHash(tokenHash, sha256(`${token}:${sha256(`${secret}:${token}`)}`));
}

function timingSafeEqualHash(a, b) {
  const left = Buffer.from(a, 'utf8');
  const right = Buffer.from(b, 'utf8');
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) difference |= left[index] ^ right[index];
  return difference === 0;
}

// Password hashing and signed session tokens, built on node:crypto only.
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { Role } from '../shared/types';

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 32).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = scryptSync(password, salt, expected.length);
  return timingSafeEqual(actual, expected);
}

export interface TokenPayload { sub: string; role: Role; exp: number }

const sign = (data: string, secret: string) => createHmac('sha256', secret).update(data).digest('base64url');

/** Creates a token `<payload>.<signature>`, valid for `ttlSeconds`. */
export function signToken(user: { id: string; role: Role }, secret: string, ttlSeconds = 60 * 60 * 12): string {
  const payload: TokenPayload = { sub: user.id, role: user.role, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${data}.${sign(data, secret)}`;
}

/** Returns the payload if the signature is valid and the token has not expired, otherwise null. */
export function verifyToken(token: string, secret: string): TokenPayload | null {
  const [data, signature] = token.split('.');
  if (!data || !signature) return null;
  const expected = Buffer.from(sign(data, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString()) as TokenPayload;
    return payload.exp > Date.now() / 1000 ? payload : null;
  } catch {
    return null;
  }
}

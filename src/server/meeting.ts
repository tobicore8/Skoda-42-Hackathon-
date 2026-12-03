// Meeting verification: a signed QR payload and a 6-digit fallback code for every user. Pure functions.
// The QR is stable (printed on a profile), the code changes every minute and is accepted for about 2 minutes.
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { MeetingRole, StoredUser } from './storage';

export const QR_PREFIX = 'SKODA-MEET';
const CODE_STEP_MS = 60_000;
const CODE_STEPS_ACCEPTED = 2; // current and previous minute

const hmac = (secret: string, data: string) => createHmac('sha256', secret).update(data).digest();

export function qrPayload(userId: string, secret: string): string {
  return `${QR_PREFIX}:${userId}:${hmac(secret, `qr:${userId}`).toString('base64url').slice(0, 22)}`;
}

/** Returns the user id when the payload is well formed and its signature is valid. */
export function verifyQr(payload: string, secret: string): string | null {
  const match = /^SKODA-MEET:([^:]+):([A-Za-z0-9_-]{22})$/.exec(payload.trim());
  if (!match) return null;
  const expected = Buffer.from(qrPayload(match[1], secret));
  const given = Buffer.from(payload.trim());
  return expected.length === given.length && timingSafeEqual(expected, given) ? match[1] : null;
}

function codeFor(userId: string, secret: string, step: number): string {
  const n = hmac(secret, `code:${userId}:${step}`).readUInt32BE(0) % 1_000_000;
  return String(n).padStart(6, '0');
}

export function currentCode(userId: string, secret: string, now = Date.now()): { code: string; expiresAt: string } {
  const step = Math.floor(now / CODE_STEP_MS);
  return { code: codeFor(userId, secret, step), expiresAt: new Date((step + CODE_STEPS_ACCEPTED) * CODE_STEP_MS).toISOString() };
}

/** Finds which candidate shows this code right now. Null when none does. */
export function findByCode(code: string, candidates: StoredUser[], secret: string, now = Date.now()): StoredUser | null {
  const step = Math.floor(now / CODE_STEP_MS);
  const wanted = code.trim();
  if (!/^\d{6}$/.test(wanted)) return null;
  for (const user of candidates) {
    for (let i = 0; i < CODE_STEPS_ACCEPTED; i++) {
      if (codeFor(user.id, secret, step - i) === wanted) return user;
    }
  }
  return null;
}

/** Whether `other` may confirm a meeting that needs `withRole`. Nobody confirms their own meeting. */
export function canConfirm(withRole: MeetingRole, me: { id: string }, other: StoredUser): boolean {
  if (other.id === me.id) return false;
  if (withRole === 'peer') return other.role === 'leader';
  return other.meetingRoles?.includes(withRole) ?? false;
}

import { describe, expect, it } from 'vitest';
import { canConfirm, currentCode, findByCode, qrPayload, verifyQr } from './meeting';
import type { StoredUser } from './storage';

const user = (id: string, role: StoredUser['role'], meetingRoles?: StoredUser['meetingRoles']): StoredUser =>
  ({ id, role, displayName: id, username: id, passwordHash: 'x', ...(meetingRoles ? { meetingRoles } : {}) });
const secret = 'test-secret';

describe('QR payload', () => {
  it('has the agreed format and verifies', () => {
    const payload = qrPayload('user-hr', secret);
    expect(payload).toMatch(/^SKODA-MEET:user-hr:[A-Za-z0-9_-]{22}$/);
    expect(verifyQr(payload, secret)).toBe('user-hr');
  });

  it('rejects a forged id, another secret and garbage', () => {
    const payload = qrPayload('user-hr', secret);
    expect(verifyQr(payload.replace('user-hr', 'user-admin'), secret)).toBeNull();
    expect(verifyQr(payload, 'other-secret')).toBeNull();
    expect(verifyQr('hello', secret)).toBeNull();
  });
});

describe('6-digit code', () => {
  const hr = user('user-hr', 'hr', ['hrbp']);
  const t0 = Date.parse('2026-12-03T10:00:30Z');

  it('is 6 digits and found for the right user', () => {
    const { code } = currentCode(hr.id, secret, t0);
    expect(code).toMatch(/^\d{6}$/);
    expect(findByCode(code, [user('a', 'leader'), hr], secret, t0)).toBe(hr);
  });

  it('is accepted for about 2 minutes and then expires', () => {
    const { code } = currentCode(hr.id, secret, t0);
    expect(findByCode(code, [hr], secret, t0 + 60_000)).toBe(hr);
    expect(findByCode(code, [hr], secret, t0 + 150_000)).toBeNull();
  });

  it('rejects wrong or malformed codes', () => {
    expect(findByCode('000000x', [hr], secret, t0)).toBeNull();
    expect(findByCode('12345', [hr], secret, t0)).toBeNull();
  });
});

describe('canConfirm', () => {
  const me = { id: 'user-leader' };
  it('checks the meeting role and never accepts yourself', () => {
    expect(canConfirm('hrbp', me, user('user-hr', 'hr', ['hrbp']))).toBe(true);
    expect(canConfirm('hrbp', me, user('user-manager', 'manager', ['manager']))).toBe(false);
    expect(canConfirm('hrbp', me, user('user-leader', 'leader', ['hrbp']))).toBe(false);
  });

  it('accepts any other leader as a peer', () => {
    expect(canConfirm('peer', me, user('user-mentor', 'leader'))).toBe(true);
    expect(canConfirm('peer', me, user('user-hr', 'hr'))).toBe(false);
  });
});

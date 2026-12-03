import { describe, expect, it } from 'vitest';
import { hashPassword, signToken, verifyPassword, verifyToken } from './auth';

describe('passwords', () => {
  it('verifies the right password and rejects a wrong one', () => {
    const stored = hashPassword('changeme');
    expect(verifyPassword('changeme', stored)).toBe(true);
    expect(verifyPassword('wrong', stored)).toBe(false);
  });

  it('salts every hash', () => {
    expect(hashPassword('same')).not.toBe(hashPassword('same'));
  });
});

describe('tokens', () => {
  const user = { id: 'user-hr', role: 'hr' as const };

  it('round-trips id and role', () => {
    expect(verifyToken(signToken(user, 'secret'), 'secret')).toMatchObject({ sub: 'user-hr', role: 'hr' });
  });

  it('rejects a token signed with another secret', () => {
    expect(verifyToken(signToken(user, 'secret'), 'other')).toBeNull();
  });

  it('rejects a tampered payload', () => {
    const [, signature] = signToken(user, 'secret').split('.');
    const forged = Buffer.from(JSON.stringify({ sub: 'user-hr', role: 'admin', exp: 9e9 })).toString('base64url');
    expect(verifyToken(`${forged}.${signature}`, 'secret')).toBeNull();
  });

  it('rejects an expired token', () => {
    expect(verifyToken(signToken(user, 'secret', -1), 'secret')).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { roleHome } from './role';

describe('role home', () => {
  it.each([
    ['leader', 'journey'],
    ['hr', 'hr-dashboard'],
    ['manager', 'management-dashboard'],
    ['admin', 'admin'],
  ] as const)('routes %s users to %s', (role, expected) => {
    expect(roleHome(role)).toBe(expected);
  });
});

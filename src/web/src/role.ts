import type { Role } from '../../shared/types';

export type RoleHome = 'journey' | 'hr-dashboard' | 'management-dashboard' | 'admin';

export function roleHome(role: Role): RoleHome {
  switch (role) {
    case 'leader':
      return 'journey';
    case 'hr':
      return 'hr-dashboard';
    case 'manager':
      return 'management-dashboard';
    case 'admin':
      return 'admin';
  }
}

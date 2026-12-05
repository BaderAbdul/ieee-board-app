import type { UserProfile } from './hooks';

export function isApproved(profile?: Pick<UserProfile, 'role'> | null) {
  return profile?.role === 'admin' || profile?.role === 'manager' || profile?.role === 'member';
}

export function canManage(profile?: Pick<UserProfile, 'role'> | null) {
  return profile?.role === 'admin' || profile?.role === 'manager';
}

export function isAssignedTo(
  item: { owner?: string; owners?: string[] },
  name?: string | null,
) {
  return Boolean(name && (item.owner === name || item.owners?.includes(name)));
}

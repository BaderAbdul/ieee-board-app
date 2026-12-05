import { UserProfile } from './hooks';

export type AudienceType = 'public' | 'leaders' | 'department' | 'users' | 'project';

export interface AudienceConfig {
  type: AudienceType;
  departmentIds?: string[]; // Used if type === 'department'
  targetRole?: 'all' | 'leaders' | 'members'; // Used if type === 'department'
  userIds?: string[]; // Used if type === 'users'
  userNames?: string[]; // Alternative used if type === 'users'
  projectId?: string; // Used if type === 'project'
  projectOwnerIds?: string[]; // Used if type === 'project'
}

/**
 * Resolves an audience configuration into a list of specific user IDs.
 * If the audience is 'public', returns ['all'] to indicate everyone.
 */
export function resolveAudience(config: AudienceConfig, allUsers: UserProfile[]): string[] {
  if (config.type === 'public') {
    return ['all'];
  }

  if (config.type === 'users') {
    let ids = config.userIds ? [...config.userIds] : [];
    if (config.userNames && config.userNames.length > 0) {
      const nameIds = allUsers.filter(u => config.userNames!.includes(u.name)).map(u => u.id);
      ids = [...ids, ...nameIds];
    }
    return Array.from(new Set(ids));
  }

  if (config.type === 'leaders') {
    return allUsers
      .filter(u => u.role === 'admin' || u.role === 'manager' || u.position.toLowerCase().includes('chair') || u.position.toLowerCase().includes('رئيس') || u.position.toLowerCase().includes('leader'))
      .map(u => u.id);
  }

  if (config.type === 'department') {
    const targetDepts = config.departmentIds || [];
    if (targetDepts.length === 0) return [];

    let matchedUsers = allUsers.filter(u => {
      // Check if user is in any of the target departments
      const userDepts: string[] = [];
      if (u.area) userDepts.push(u.area);
      if (u.areas) userDepts.push(...u.areas);

      return targetDepts.some(dept => userDepts.includes(dept));
    });

    if (config.targetRole === 'leaders') {
       matchedUsers = matchedUsers.filter(u => u.role === 'admin' || u.role === 'manager' || u.position.toLowerCase().includes('chair') || u.position.toLowerCase().includes('رئيس') || u.position.toLowerCase().includes('leader'));
    } else if (config.targetRole === 'members') {
       matchedUsers = matchedUsers.filter(u => !(u.role === 'admin' || u.role === 'manager' || u.position.toLowerCase().includes('chair') || u.position.toLowerCase().includes('رئيس') || u.position.toLowerCase().includes('leader')));
    }

    return matchedUsers.map(u => u.id);
  }

  if (config.type === 'project') {
    // For projects, we want to notify the owners
    return config.projectOwnerIds || [];
  }

  return [];
}

import type { Department, PointTransaction, UserProfile } from './hooks';

export interface RankedMember {
  member: UserProfile;
  points: number;
  rank: number;
  tied: boolean;
}
export interface DepartmentLeaderboard {
  key: string;
  name: string;
  members: RankedMember[];
}

export function buildDepartmentLeaderboards(users: UserProfile[], points: PointTransaction[], departments: Department[]): DepartmentLeaderboard[] {
  const groups = new Map<string, { name: string; totals: Map<string, number> }>();
  for (const department of departments) {
    if (department.showInLeaderboard !== false) groups.set(department.id, { name: department.name, totals: new Map() });
  }
  for (const transaction of points) {
    const amount = Number(transaction.amount);
    if (!Number.isFinite(amount)) continue;
    const department = departments.find(item => item.id === transaction.departmentId || item.name === transaction.departmentId);
    if (department?.showInLeaderboard === false) continue;
    const key = department?.id || transaction.departmentId || '__general__';
    if (!groups.has(key)) groups.set(key, { name: department?.name || transaction.departmentId || 'عام', totals: new Map() });
    const totals = groups.get(key)!.totals;
    totals.set(transaction.userId, (totals.get(transaction.userId) || 0) + amount);
  }
  return [...groups.entries()].map(([key, group]) => {
    const sorted = users.map(member => ({ member, points: group.totals.get(member.id) || 0 }))
      .filter(item => item.points > 0)
      .sort((a, b) => b.points - a.points || (a.member.displayName || a.member.name).localeCompare(b.member.displayName || b.member.name, 'ar') || a.member.id.localeCompare(b.member.id));
    const counts = new Map<number, number>();
    for (const item of sorted) counts.set(item.points, (counts.get(item.points) || 0) + 1);
    let rank = 0;
    const members = sorted.map((item, index) => {
      if (index === 0 || item.points !== sorted[index - 1].points) rank = index + 1;
      return { ...item, rank, tied: counts.get(item.points)! > 1 };
    });
    return { key, name: group.name, members };
  });
}

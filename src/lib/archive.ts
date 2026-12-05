import type { Department, Project, Task } from './hooks';

export type ArchiveType = 'project' | 'task';
export interface ArchiveEntry {
  key: string;
  id: string;
  type: ArchiveType;
  title: string;
  description: string;
  owners: string[];
  departments: { id: string; name: string }[];
  deadline: string;
  status: string;
  createdAt: number;
  projectTitle?: string;
}
export function buildArchiveEntries(tasks: Task[], projects: Project[], departments: Department[]): ArchiveEntry[] {
  const areaList = (ids: string[] | undefined, legacy: string | undefined) => [...new Map([...new Set(ids?.length ? ids : legacy ? [legacy] : [])].map(value => {
    const department = departments.find(item => item.id === value || item.name === value);
    const id = department?.id || value;
    return [id, { id, name: department?.name || value }] as const;
  })).values()];
  return [
    ...projects.filter(item => item.isArchived).map(item => ({
      key: `project:${item.id}`, id: item.id, type: 'project' as const, title: item.title,
      description: item.description || '', owners: item.owners?.length ? item.owners : item.owner ? [item.owner] : [],
      departments: areaList(item.departmentIds, item.department), deadline: item.deadline || '',
      status: item.status, createdAt: item.createdAt?.seconds || 0,
    })),
    ...tasks.filter(item => item.isArchived).map(item => ({
      key: `task:${item.id}`, id: item.id, type: 'task' as const, title: item.title,
      description: item.description || '', owners: item.owners?.length ? item.owners : item.owner ? [item.owner] : [],
      departments: areaList(item.departmentIds, item.department), deadline: item.deadline || '',
      status: item.status, createdAt: item.createdAt?.seconds || 0,
      projectTitle: projects.find(project => project.id === item.projectId || project.title === item.projectId)?.title,
    })),
  ];
}
export interface ArchiveFilters { type: 'all' | ArchiveType; search: string; department: string; sort: 'newest' | 'title' | 'deadline'; }
const normalized = (value: string) => value.normalize('NFKC').replace(/[\u064B-\u065Fـ]/g, '').replace(/[أإآٱ]/g, 'ا').toLocaleLowerCase();
export function filterArchiveEntries(entries: ArchiveEntry[], filters: ArchiveFilters) {
  const query = normalized(filters.search.trim());
  return entries.filter(item => (filters.type === 'all' || item.type === filters.type) &&
    (!filters.department || item.departments.some(department => department.id === filters.department)) &&
    (!query || normalized([item.title, item.description, ...item.owners, ...item.departments.map(department => department.name), item.projectTitle || ''].join(' ')).includes(query)))
    .sort((a, b) => (filters.sort === 'newest' ? b.createdAt - a.createdAt : filters.sort === 'deadline' ? (a.deadline || '9999').localeCompare(b.deadline || '9999') : 0) || a.title.localeCompare(b.title, 'ar') || a.key.localeCompare(b.key));
}

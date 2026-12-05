import { taskLink, projectLink, eventLink } from './links';
import type { CalendarEvent, Project, Task, ProjectTask } from './hooks';

export type CalendarItemType = 'event' | 'task' | 'project' | 'projectTask';

export interface UnifiedCalendarItem {
  id: string;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  type: CalendarItemType;
  color: string;
  source: CalendarEvent | Task | Project | ProjectTask;
  link?: string;
  extendedProps?: {
    description?: string; location?: string; meetingLink?: string;
    visibility?: 'public' | 'leaders' | 'department'; targetDepartments?: string[];
    targetRole?: 'all' | 'leaders' | 'members'; createdByName?: string;
    status?: string; isOverdue?: boolean;
  };
}

export function normalizeEvent(e: CalendarEvent): UnifiedCalendarItem {
  const start = new Date(e.start);
  const end = e.end ? new Date(e.end) : start;
  return {
    id: `event_${e.id}`,
    title: e.title,
    start,
    end,
    allDay: e.allDay,
    type: 'event',
    color: 'blue',
    source: e,
    link: eventLink(e.id),
    extendedProps: {
      description: e.description,
      location: e.location,
      meetingLink: e.meetingLink,
      visibility: e.visibility,
      targetDepartments: e.targetDepartments,
      targetRole: e.targetRole,
      createdByName: e.createdByName
    }
  };
}

export function normalizeTask(t: Task): UnifiedCalendarItem | null {
  if (!t.deadline) return null;
  const deadline = new Date(t.deadline);
  const isOverdue = deadline < new Date() && t.status !== 'Done';
  return {
    id: `task_${t.id}`,
    title: `Task: ${t.title}`,
    start: deadline,
    end: deadline,
    allDay: true,
    type: 'task',
    color: isOverdue ? 'red' : 'orange',
    source: t,
    link: taskLink(t.id),
    extendedProps: {
      description: t.description || `Task status: ${t.status}`,
      location: '',
      meetingLink: '',
      visibility: 'public',
      createdByName: t.createdByName,
      status: t.status,
      isOverdue
    }
  };
}

export function normalizeProject(p: Project): UnifiedCalendarItem | null {
  if (!p.deadline) return null;
  const deadline = new Date(p.deadline);
  return {
    id: `project_${p.id}`,
    title: `Project Deadline: ${p.title}`,
    start: deadline,
    end: deadline,
    allDay: true,
    type: 'project',
    color: 'purple',
    source: p,
    link: projectLink(p.id),
    extendedProps: {
      description: p.description,
      location: '',
      meetingLink: '',
      visibility: 'public',
      createdByName: p.createdByName,
      status: p.status
    }
  };
}

export function normalizeProjectTask(pt: ProjectTask): UnifiedCalendarItem | null {
  if (!pt.deadline) return null;
  const deadline = new Date(pt.deadline);
  return {
    id: `ptask_${pt.id}`,
    title: `Project Task: ${pt.title}`,
    start: deadline,
    end: deadline,
    allDay: true,
    type: 'projectTask',
    color: 'red',
    source: pt,
    link: projectLink(pt.projectId, pt.id),
    extendedProps: {
      description: pt.submissionText || `Task status: ${pt.status}`,
      location: '',
      meetingLink: '',
      visibility: 'public',
      createdByName: pt.createdByName,
      status: pt.status
    }
  };
}

/**
 * Normalizes an array of various items into unified calendar items.
 */
export function buildUnifiedCalendar(
  events: CalendarEvent[],
  tasks: Task[],
  projects: Project[],
  projectTasks: ProjectTask[]
): UnifiedCalendarItem[] {
  const items: UnifiedCalendarItem[] = [];

  events.forEach(e => items.push(normalizeEvent(e)));
  tasks.forEach(t => { const n = normalizeTask(t); if (n) items.push(n); });
  projects.forEach(p => { const n = normalizeProject(p); if (n) items.push(n); });
  projectTasks.forEach(pt => { const n = normalizeProjectTask(pt); if (n) items.push(n); });

  // Sort by start date
  items.sort((a, b) => a.start.getTime() - b.start.getTime());

  return items;
}

/**
 * Helper to get the correct contrast text color given a background color.
 */
export function getContrastYIQ(hexcolor: string){
  if (!hexcolor) return 'black';
  hexcolor = hexcolor.replace("#", "");
  if (hexcolor.length === 3) {
      hexcolor = hexcolor.split('').map(c => c + c).join('');
  }
  if (hexcolor.length !== 6) return 'black';

  const r = parseInt(hexcolor.substring(0,2),16);
  const g = parseInt(hexcolor.substring(2,4),16);
  const b = parseInt(hexcolor.substring(4,6),16);
  const yiq = ((r*299)+(g*587)+(b*114))/1000;
  return (yiq >= 128) ? 'black' : 'white';
}

export function calendarStatus(status: string) {
  switch (status) {
    case 'Done': return { label: 'مكتملة', className: 'bg-emerald-100 text-emerald-700 border-emerald-200' };
    case 'Doing':
    case 'In Progress': return { label: 'قيد التنفيذ', className: 'bg-blue-100 text-blue-700 border-blue-200' };
    case 'Blocked': return { label: 'متوقفة', className: 'bg-red-100 text-red-700 border-red-200' };
    case 'Review': return { label: 'للمراجعة', className: 'bg-purple-100 text-purple-700 border-purple-200' };
    case 'To Do': return { label: 'قيد الانتظار', className: 'bg-slate-100 text-slate-700 border-slate-200' };
    default: return { label: status, className: 'bg-slate-100 text-slate-700 border-slate-200' };
  }
}

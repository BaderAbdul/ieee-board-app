import type { Task } from './hooks';
import { isAssignedTo } from './permissions';

// Date-only deadlines remain current until the end of the user's local day.
export function taskIsOverdue(task: Pick<Task, 'deadline' | 'status'>, now = new Date()) {
  if (!task.deadline || task.status === 'Done') return false;
  const due = new Date(`${task.deadline.slice(0, 10)}T23:59:59.999`);
  return Number.isFinite(due.getTime()) && due.getTime() < now.getTime();
}

export function personalTaskQueue(tasks: Task[], name?: string, now = new Date()) {
  return tasks.filter(task => !task.isArchived && task.status !== 'Done' && isAssignedTo(task, name))
    .sort((a, b) => {
      const urgency = (task: Task) => taskIsOverdue(task, now) ? 0 : task.status === 'Blocked' ? 1 : 2;
      return urgency(a) - urgency(b) ||
        (a.deadline || '9999').localeCompare(b.deadline || '9999') ||
        Number(b.priority === 'High') - Number(a.priority === 'High');
    });
}

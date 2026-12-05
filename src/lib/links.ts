export const taskLink = (id: string) => `/tasks?task=${encodeURIComponent(id)}`;
export const projectLink = (id: string, taskId?: string) =>
  `/projects/details?id=${encodeURIComponent(id)}${taskId ? `&task=${encodeURIComponent(taskId)}` : ''}`;
export const eventLink = (id: string) => `/calendar?event=${encodeURIComponent(id)}`;

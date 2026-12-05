'use client';

import type { Department, Project } from '@/lib/hooks';

import { useState, useMemo, Suspense } from 'react';
import {  Plus, AlertCircle, Clock, CheckCircle2, ShieldAlert, ArrowRight, ArrowLeft, Edit, Filter, LayoutGrid, Calendar as CalendarIcon, Eye, List, ListTodo, User, Star, Search, X } from 'lucide-react';
import { clsx } from 'clsx';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { canManage, isAssignedTo } from '@/lib/permissions';
import { useTasks, Task, useUsers, useDepartments, useProjects } from '@/lib/hooks';
import { AddTaskModal, ConfirmArchiveModal, TaskDetailsModal } from '@/components/Modals';
import { useAuth } from '@/context/AuthContext';
import { PendingApproval } from '@/components/PendingApproval';
import toast from 'react-hot-toast';

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'High': return 'text-red-600 bg-red-50 border-red-200';
    case 'Medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    case 'Low': return 'text-slate-600 bg-slate-50 border-slate-200';
    default: return 'text-slate-600 bg-slate-50 border-slate-200';
  }
};

const statuses = [
  { name: 'To Do', icon: AlertCircle, color: 'text-slate-500', bg: 'bg-slate-50' },
  { name: 'Doing', icon: Clock, color: 'text-blue-500', bg: 'bg-blue-50/50' },
  { name: 'Done', icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-50/50' },
  { name: 'Blocked', icon: ShieldAlert, color: 'text-red-500', bg: 'bg-red-50/50' },
];

const TaskCard = ({ task, departments, projects, onMove, onEdit, currentUserRole, currentUserName }: { task: Task, departments: Department[], projects: Project[], onMove: (id: string, newStatus: Task['status']) => void, onEdit: (task: Task, isDetails?: boolean) => void, currentUserRole: string, currentUserName: string }) => {
  const currentIndex = statuses.findIndex(s => s.name === task.status);
  const isAssignedToMe = (task.owners || []).includes(currentUserName) || task.owner === currentUserName;
  const canEdit = currentUserRole === 'admin' || currentUserRole === 'manager';
  const canUpdateStatus = canEdit || isAssignedToMe;
  const canMoveLeft = currentIndex > 0 && canUpdateStatus;
  const canMoveRight = currentIndex < statuses.length - 1 && canUpdateStatus;

  return (
    <div
      onClick={() => onEdit(task, true)}
      className="task-card bg-white border border-slate-200 transition-shadow group relative flex flex-col cursor-pointer"
    >
      <div className="flex justify-between items-start mb-2">
        <div className="flex flex-wrap items-start gap-2 min-w-0">
          <span className={clsx("text-xs font-bold px-2 py-0.5 md:px-2.5 md:py-1 rounded uppercase tracking-wider", getPriorityColor(task.priority).replace('border', 'border-0'))}>
            {task.priority}
          </span>
          {isAssignedToMe && (
            <span className="text-xs font-bold px-2 py-0.5 md:px-2.5 md:py-1 rounded bg-[#00629B] text-white flex items-center gap-1 shadow-none">
              <Star className="w-3 h-3" />
              مهمتك
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {(currentUserRole === 'admin' || currentUserRole === 'manager') && (
            <button onClick={(e) => { e.stopPropagation(); onEdit(task); }} className="min-w-[44px] min-h-[44px] p-1.5 flex items-center justify-center text-slate-500 hover:text-[#00629B] hover:bg-slate-100 rounded transition-colors" title="تعديل">
              <Edit className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <h4 className="font-extrabold text-slate-900 text-base mb-2 group-hover:text-[#00629B] transition-colors line-clamp-2" dir="rtl"><button type="button" onClick={event => { event.stopPropagation(); onEdit(task, true); }} className="text-right w-full">{task.title}</button></h4>

      {task.description && (
        <p className="text-xs text-slate-500 mb-2.5 line-clamp-2 leading-relaxed" dir="rtl">{task.description}</p>
      )}

      {task.createdByName && (
        <div className="flex items-center gap-1 text-xs text-slate-400 mb-2.5" dir="rtl">
          <User className="w-3 h-3" />
          <span>أنشأها: {task.createdByName}</span>
        </div>
      )}

      {task.deadline && (
        <div className="flex items-center gap-1.5 text-xs font-bold text-orange-700 bg-orange-100/80 px-2 py-1 rounded-md w-fit mb-2">
          <Clock className="w-3.5 h-3.5" />
          <span>{task.deadline}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5 mt-auto pt-2 border-t border-slate-100">
        {task.projectId && (
          <Link
            href={`/projects/details?id=${projects?.find(p => p.id === task.projectId || p.title === task.projectId)?.id || task.projectId}`}
            onClick={(e) => e.stopPropagation()}
            className="w-auto max-w-full inline-flex items-center gap-1 text-xs font-bold bg-slate-100 px-2 py-1 rounded-md hover:bg-slate-200 transition-colors text-slate-700"
            title="المشروع المرتبط"
          >
            📁 <span className="truncate">{projects?.find(p => p.id === task.projectId || p.title === task.projectId)?.title || 'مشروع'}</span>
          </Link>
        )}
        {(task.departmentIds || []).map((deptId, idx) => {
          const dept = departments.find(d => d.id === deptId);
          return (
            <span
              key={idx}
              className="w-auto max-w-full inline-flex px-2 py-1 rounded-md text-xs font-bold truncate"
              style={{
                backgroundColor: dept?.color === 'blue' ? 'var(--department-blue-bg, #dbeafe)' : dept?.color === 'green' ? 'var(--department-green-bg, #dcfce7)' : dept?.color === 'orange' ? 'var(--department-orange-bg, #ffedd5)' : dept?.color === 'red' ? 'var(--department-red-bg, #fee2e2)' : dept?.color === 'pink' ? 'var(--department-pink-bg, #fce7f3)' : dept?.color === 'teal' ? 'var(--department-teal-bg, #ccfbf1)' : 'var(--department-purple-bg, #f3e8ff)',
                color: dept?.color === 'blue' ? 'var(--department-blue-text, #1e40af)' : dept?.color === 'green' ? 'var(--department-green-text, #166534)' : dept?.color === 'orange' ? 'var(--department-orange-text, #9a3412)' : dept?.color === 'red' ? 'var(--department-red-text, #991b1b)' : dept?.color === 'pink' ? 'var(--department-pink-text, #9d174d)' : dept?.color === 'teal' ? 'var(--department-teal-text, #115e59)' : 'var(--department-purple-text, #6b21a8)'
              }}
            >
              {dept?.name || deptId}
            </span>
          );
        })}
      </div>

      <div className="flex justify-between items-center mt-2.5 pt-2.5 border-t border-slate-50 -mb-2 -mx-2 bg-slate-50/50 rounded-b-xl px-2 pb-2 relative">
        {canMoveLeft ? (
          <button onClick={(e) => { e.stopPropagation(); onMove(task.id, statuses[currentIndex - 1].name as Task['status']); }} className="text-slate-400 hover:text-[#00629B] p-1.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-white shadow-sm transition-all" title="نقل للسابقة">
            <ArrowLeft className="w-4 h-4" />
          </button>
        ) : <div className="w-[44px]"></div>}

        <div className="flex -space-x-2 space-x-reverse overflow-hidden flex-1 justify-center" dir="rtl">
          {(task.owners || (task.owner ? [task.owner] : [])).map((owner, idx) => (
            <div key={idx} className="w-6 h-6 md:w-7 md:h-7 rounded-full bg-white flex items-center justify-center text-xs font-bold text-[#00629B] border-2 border-slate-50 shrink-0 shadow-sm relative z-10 hover:z-20 transition-all hover:scale-110" title={owner}>
              {owner?.substring(0, 2).toUpperCase() || 'NA'}
            </div>
          ))}
        </div>

        {canMoveRight ? (
          <button onClick={(e) => { e.stopPropagation(); onMove(task.id, statuses[currentIndex + 1].name as Task['status']); }} className="text-slate-400 hover:text-[#00629B] p-1.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-white shadow-sm transition-all" title="نقل للتالية">
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : <div className="w-[44px]"></div>}
      </div>
    </div>
  );
};

const TaskListView = ({ tasks, departments, projects, onEdit, currentUserRole, currentUserName }: { tasks: Task[], departments: Department[], projects: Project[], onEdit: (task: Task, isDetails?: boolean) => void, onDelete: (task: Task) => void, currentUserRole: string, currentUserName: string }) => {
  return (
    <>
    {/* Desktop View */}
    <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden overflow-x-auto">
      <table className="w-full" dir="rtl">
        <thead className="bg-slate-50 border-b border-slate-200">
          <tr>
            <th className="py-3 px-4 text-xs font-bold text-slate-600 text-right w-1/3">المهمة</th>
            <th className="py-3 px-4 text-xs font-bold text-slate-600 text-center">الحالة</th>
            <th className="py-3 px-4 text-xs font-bold text-slate-600 text-center">الأولوية</th>
            <th className="py-3 px-4 text-xs font-bold text-slate-600 text-center">الموعد</th>
            <th className="py-3 px-4 text-xs font-bold text-slate-600 text-right">المسؤول</th>
            <th className="py-3 px-4 text-xs font-bold text-slate-600 text-center">إجراءات</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tasks.map(task => {
            const isAssignedToMe = (task.owners || []).includes(currentUserName) || task.owner === currentUserName;
            const canEdit = currentUserRole === 'admin' || currentUserRole === 'manager';
            return (
            <tr key={task.id} className="hover:bg-slate-50 transition-colors">
              <td className="py-4 px-4 text-right align-top">
                <div className="font-extrabold text-sm text-slate-900 mb-1 flex items-center gap-2">
                  {task.title}
                  {isAssignedToMe && (
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#00629B] text-white flex items-center gap-1 shadow-none">
                      <Star className="w-3 h-3" /> مهمتك
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 truncate max-w-sm mb-2">{task.description}</div>
                <div className="flex flex-wrap gap-1">
                  {task.projectId && (
                    <span className="w-auto max-w-full inline-flex text-xs font-bold bg-slate-100 px-2 py-1 rounded text-slate-600 truncate">
                      📁 {projects?.find(p => p.id === task.projectId || p.title === task.projectId)?.title || 'مشروع'}
                    </span>
                  )}
                  {(task.departmentIds || []).map((deptId, idx) => {
                    const dept = departments.find(d => d.id === deptId);
                    return (
                      <span
                        key={idx}
                        className="w-auto max-w-full inline-flex text-xs font-bold px-2 py-1 rounded truncate"
                        style={{
                          backgroundColor: dept?.color === 'blue' ? 'var(--department-blue-bg, #dbeafe)' : dept?.color === 'green' ? 'var(--department-green-bg, #dcfce7)' : dept?.color === 'orange' ? 'var(--department-orange-bg, #ffedd5)' : dept?.color === 'red' ? 'var(--department-red-bg, #fee2e2)' : dept?.color === 'pink' ? 'var(--department-pink-bg, #fce7f3)' : dept?.color === 'teal' ? 'var(--department-teal-bg, #ccfbf1)' : 'var(--department-purple-bg, #f3e8ff)',
                          color: dept?.color === 'blue' ? 'var(--department-blue-text, #1e40af)' : dept?.color === 'green' ? 'var(--department-green-text, #166534)' : dept?.color === 'orange' ? 'var(--department-orange-text, #9a3412)' : dept?.color === 'red' ? 'var(--department-red-text, #991b1b)' : dept?.color === 'pink' ? 'var(--department-pink-text, #9d174d)' : dept?.color === 'teal' ? 'var(--department-teal-text, #115e59)' : 'var(--department-purple-text, #6b21a8)'
                        }}
                      >
                        {dept?.name || deptId}
                      </span>
                    );
                  })}
                </div>
              </td>
              <td className="py-4 px-4 text-center align-top">
                <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                  {task.status}
                </span>
              </td>
              <td className="py-4 px-4 text-center align-top">
                <span className={clsx("text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-wider", getPriorityColor(task.priority).replace('border', 'border-0'))}>
                  {task.priority}
                </span>
              </td>
              <td className="py-4 px-4 text-center align-top text-sm font-semibold text-slate-600">
                {task.deadline || '-'}
              </td>
              <td className="py-4 px-4 text-right align-top text-sm font-medium text-slate-700">
                {task.owners ? task.owners.join('، ') : task.owner}
              </td>
              <td className="py-4 px-4 align-top">
                <div className="flex items-center justify-center gap-1.5">
                  <button onClick={() => onEdit(task, true)} className="min-w-[44px] min-h-[44px] p-1.5 text-slate-400 hover:text-[#00629B] bg-slate-100 rounded" title="التفاصيل"><Eye className="w-4 h-4" /></button>
                  {canEdit && (
                    <button onClick={() => onEdit(task)} className="min-w-[44px] min-h-[44px] p-1.5 text-slate-400 hover:text-[#00629B] bg-slate-100 rounded" title="تعديل"><Edit className="w-4 h-4" /></button>
                  )}
                </div>
              </td>
            </tr>
            );
          })}
          {tasks.length === 0 && (
            <tr>
              <td colSpan={6} className="py-8 text-center text-slate-400 text-sm">لا توجد مهام مطابقة</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>

    {/* Mobile View */}
    <div className="md:hidden flex flex-col gap-4">
      {tasks.map(task => (
        <TaskCard key={task.id} task={task} departments={departments} projects={projects} onMove={() => {}} onEdit={onEdit} currentUserRole={currentUserRole} currentUserName={currentUserName} />
      ))}
      {tasks.length === 0 && (
        <div className="py-8 text-center text-slate-400 text-sm bg-white rounded-2xl border border-slate-200">لا توجد مهام مطابقة</div>
      )}
    </div>
    </>
  );
};

const AgendaView = ({ tasks, onEditTask, onAddTask, currentUserRole }: { tasks: Task[], projects: Project[], onEditTask: (t: Task, isDetails?: boolean) => void, onAddTask: () => void, currentUserRole: string, currentUserName: string }) => {
  // Sort tasks by deadline (upcoming first)
  const upcomingTasks = useMemo(() => {
    return tasks
      .filter(t => t.deadline)
      .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime());
  }, [tasks]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 overflow-y-auto" style={{ maxHeight: '70vh' }}>
      <h2 className="text-xl font-bold text-slate-800 mb-6 border-b pb-4" dir="rtl">الأجندة القادمة</h2>
      <div className="space-y-4" dir="rtl">
        {upcomingTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
            <CalendarIcon className="w-12 h-12 mb-4 text-slate-300" />
            <p className="font-semibold mb-1 text-slate-600">لا توجد مهام قادمة</p>
            <p className="text-xs text-slate-500 mb-5">أضف مهام جديدة بمواعيد لتظهر هنا</p>
            {(currentUserRole === 'admin' || currentUserRole === 'manager') && <button onClick={onAddTask} className="px-5 py-2 bg-[#00629B] text-white text-sm font-bold rounded-xl hover:bg-[#005180] transition-colors flex items-center gap-2">
              <Plus className="w-4 h-4" />
              إضافة مهمة للأجندة
            </button>}
          </div>
        ) : (
          upcomingTasks.map(task => {
            const isPast = new Date(task.deadline!) < new Date(new Date().setHours(0,0,0,0));
            const isToday = task.deadline === new Date().toISOString().split('T')[0];
            const canEdit = currentUserRole === 'admin' || currentUserRole === 'manager';
            return (
              <div key={task.id} onClick={() => onEditTask(task, canEdit ? false : true)} className={clsx("flex items-start gap-4 p-4 rounded-xl border cursor-pointer hover:shadow-md transition-all", isPast ? "bg-red-50/30 border-red-100" : isToday ? "bg-blue-50/50 border-blue-200" : "bg-white border-slate-200")}>
                <div className="flex flex-col items-center justify-center min-w-[60px]">
                  <span className={clsx("text-xs font-bold uppercase", isPast ? "text-red-500" : isToday ? "text-[#00629B]" : "text-slate-400")}>
                    {new Date(task.deadline!).toLocaleString('ar-SA', { month: 'short' })}
                  </span>
                  <span className={clsx("text-2xl font-black", isPast ? "text-red-600" : isToday ? "text-[#00629B]" : "text-slate-700")}>
                    {new Date(task.deadline!).getDate()}
                  </span>
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-slate-800 text-lg mb-1">{task.title}</h3>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-500">{task.status}</span>
                    <span className="text-slate-300">•</span>
                    <span className={getPriorityColor(task.priority).replace('bg-', 'text-').split(' ')[0] + " font-bold"}>{task.priority}</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-600">{task.owners ? task.owners.join(', ') : task.owner}</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

function TasksContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const linkedTaskId = searchParams.get('task');
  const { tasks, loading, error, addTask, updateTask, updateTaskStatus } = useTasks();
  const { users } = useUsers();
  const { departments } = useDepartments();
  const { projects, addProject } = useProjects();
  const { user, profile } = useAuth();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [detailsTask, setDetailsTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [selectedOwner, setSelectedOwner] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'board' | 'list' | 'agenda'>('board');

  const linkedTask = tasks.find(task => task.id === linkedTaskId);
  const visibleLinkedTask = linkedTask && (canManage(profile) || isAssignedTo(linkedTask, profile?.name) ||
    (linkedTask.departmentIds || []).some(id => departments.some(d => d.id === id && (profile?.areas || [profile?.area]).includes(d.name))))
    ? linkedTask : undefined;
  const selectedTask = detailsTask ? tasks.find(task => task.id === detailsTask.id) : visibleLinkedTask;
  const closeTaskDetails = () => {
    setDetailsTask(null);
    if (linkedTaskId) router.replace('/tasks', { scroll: false });
  };

  const handleEditTask = (task: Task, isDetails = false) => {
    if (isDetails) {
      setDetailsTask(task);
    } else {
      setEditingTask(task);
    }
  };

  const filteredTasks = useMemo(() => {
    let result = tasks.filter(t => !t.isArchived);

    // Regular members can only see tasks related to their departments or assigned to them
    if (profile?.role === 'member') {
      const userDepts = profile?.areas || (profile?.area ? [profile.area] : []);
      const userDeptIds = departments.filter(d => userDepts.includes(d.name)).map(d => d.id);

      result = result.filter(t =>
        (t.departmentIds || []).some(d => userDeptIds.includes(d)) ||
        (t.departmentIds || []).some(d => userDepts.includes(d)) ||
        (t.owners || []).includes(profile.name) ||
        t.owner === profile.name
      );
    }

    if (selectedOwner !== 'all') {
      result = result.filter(t => (t.owners || []).includes(selectedOwner) || t.owner === selectedOwner);
    }
    if (selectedDepartment !== 'all') {
      result = result.filter(t => (t.departmentIds || []).includes(selectedDepartment));
    }
    if (onlyMine) result = result.filter(task => isAssignedTo(task, profile?.name));
    const term = search.trim().toLocaleLowerCase();
    if (term) result = result.filter(task => [task.title, task.description, task.owner, ...(task.owners || [])]
      .some(value => value?.toLocaleLowerCase().includes(term)));
    return result;
  }, [tasks, selectedOwner, selectedDepartment, profile, departments, search, onlyMine]);

  const handleSave = async (data: Omit<Task, 'id' | 'createdAt'>) => {
    let finalProjectId = data.projectId;

    // Auto-create a new project if the user typed a new project name in the "Other" option
    if (data.projectId && !projects.some(p => p.id === data.projectId || p.title === data.projectId)) {
      try {
        finalProjectId = await addProject({
          title: data.projectId,
          description: 'تم إنشاء هذا المشروع تلقائياً من خلال لوحة المهام.',
          goalIds: [],
          owners: data.owners || [],
          departmentIds: data.departmentIds || [],
          deadline: data.deadline || '',
          progress: 0,
          status: 'yellow',
          category: 'أخرى',
          target: '',
          createdByEmail: user?.email || '',
          createdByName: profile?.name || user?.displayName || 'Unknown',
        });
        toast.success(`تم إنشاء مشروع جديد: ${data.projectId}`);
      } catch (err) {
        console.error("Failed to auto-create project", err);
      }
    }

    if (editingTask) {
      await updateTask(editingTask.id, canManage(profile) ? { ...data, projectId: finalProjectId } : { status: data.status });
      toast.success('تم تحديث المهمة بنجاح');
    } else {
      await addTask({ ...data, projectId: finalProjectId });
      toast.success('تم إضافة المهمة بنجاح');
    }
    setIsModalOpen(false);
    setEditingTask(null);
  };

  const handleDelete = async () => {
    if (deletingTask) {
      await updateTask(deletingTask.id, { isArchived: true });
      toast.success('تم أرشفة المهمة بنجاح');
      setDeletingTask(null);
    }
  };

  if (!profile || profile.role === 'user') return <PendingApproval />;
  if (loading) return <div className="ui-surface p-6" role="status"><h1 className="ui-title mb-3">Tasks Board</h1><p className="ui-description">جاري تحميل المهام...</p></div>;
  if (error) return <div className="ui-surface p-6" role="alert"><h1 className="ui-title mb-3">Tasks Board</h1><p className="ui-description mb-4">{error}</p><button type="button" onClick={() => window.location.reload()} className="ui-button ui-button-secondary">إعادة المحاولة</button></div>;


  return (
    <div className="flex flex-col h-full">
      <div className="ui-page-header mb-6">
        <div>
          <h1 className="ui-title mb-1">Tasks Board</h1>
          <p className="ui-description">إدارة المهام وتتبع الإنجاز</p>
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex flex-wrap items-center gap-1 bg-white rounded-xl p-1 border border-slate-200">
            <button
              aria-pressed={viewMode === 'board'} onClick={() => setViewMode('board')}
              className={clsx("min-h-[44px] flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors", viewMode === 'board' ? 'bg-[#00629B] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50')}
            >
              <LayoutGrid className="w-4 h-4" />
              اللوحة
            </button>
            <button
              aria-pressed={viewMode === 'list'} onClick={() => setViewMode('list')}
              className={clsx("min-h-[44px] flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors", viewMode === 'list' ? 'bg-[#00629B] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50')}
            >
              <List className="w-4 h-4" />
              قائمة
            </button>
            <Link
              href="/calendar"
              className="min-h-[44px] flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors text-slate-600 hover:bg-slate-50"
            >
              <CalendarIcon className="w-4 h-4" />
              التقويم الموحد
            </Link>
            <button
              aria-pressed={viewMode === 'agenda'} onClick={() => setViewMode('agenda')}
              className={clsx("min-h-[44px] flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors", viewMode === 'agenda' ? 'bg-[#00629B] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50')}
            >
              <ListTodo className="w-4 h-4" />
              أجندة
            </button>
          </div>
        </div>
      </div>

      <div className="ui-toolbar mb-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
          <label className="ui-search flex-1 min-w-[180px]" aria-label="البحث في المهام">
            <Search aria-hidden="true" className="w-4 h-4 text-slate-500 shrink-0" />
            <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="ابحث عن مهمة أو مسؤول..." />
          </label>
          <div className="relative flex min-h-[44px] items-center bg-white border border-slate-200 rounded-lg px-3 py-2">
            <Filter className="w-4 h-4 text-slate-400 mr-2" />
            <select aria-label="تصفية حسب المسؤول"
              value={selectedOwner}
              onChange={(e) => setSelectedOwner(e.target.value)}
              className="bg-transparent border-none text-sm font-medium text-slate-700 focus:ring-0 outline-none w-28 md:w-40"
            >
              <option value="all">كل الأعضاء</option>
              {users.map(u => (
                <option key={u.id} value={u.name}>{u.name}</option>
              ))}
            </select>
          </div>

          <div className="relative flex min-h-[44px] items-center bg-white border border-slate-200 rounded-lg px-3 py-2">
            <Filter className="w-4 h-4 text-slate-400 mr-2" />
            <select aria-label="تصفية حسب القسم"
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="bg-transparent border-none text-sm font-medium text-slate-700 focus:ring-0 outline-none w-28 md:w-40"
            >
              <option value="all">كل الأقسام</option>
              {departments.map(dept => (
                <option key={dept.id} value={dept.id}>{dept.name}</option>
              ))}
            </select>
          </div>
        </div>
        {profile?.role !== 'member' && (
          <button onClick={() => setIsModalOpen(true)} className="ui-button ui-button-primary shrink-0">
            <Plus className="w-4 h-4" />
            Add Task
          </button>
        )}
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3" dir="rtl">
        <div className="flex items-center gap-2">
          <button type="button" aria-pressed={onlyMine} onClick={() => setOnlyMine(!onlyMine)} className={`ui-button ${onlyMine ? 'ui-button-primary' : 'ui-button-secondary'}`}><User className="w-4 h-4" />مهامي</button>
          {(search || onlyMine || selectedOwner !== 'all' || selectedDepartment !== 'all') && <button type="button" onClick={() => { setSearch(''); setOnlyMine(false); setSelectedOwner('all'); setSelectedDepartment('all'); }} className="ui-button text-slate-600"><X className="w-4 h-4" />مسح الفلاتر</button>}
        </div>
        <p role="status" className="ui-description">{filteredTasks.length} مهمة معروضة</p>
      </div>

      {viewMode === 'board' && (
        <div className="flex-1 flex overflow-x-auto snap-x snap-mandatory flex-nowrap gap-4 md:grid md:grid-cols-4 md:gap-6 pb-4" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          {statuses.map((status) => (
            <div key={status.name} className={clsx("w-[85vw] max-w-[320px] flex-shrink-0 snap-start md:max-w-none md:w-auto md:shrink md:flex-1 rounded-2xl p-3 md:p-4 border border-slate-200/60 flex flex-col", status.bg)}>
              <div className="sticky top-0 z-10 flex items-center gap-2 mb-3 md:mb-4 px-1 pb-2" style={{ backgroundColor: 'inherit' }}>
                <status.icon className={clsx("w-5 h-5", status.color)} />
                <h3 className="font-bold text-slate-700">{status.name}</h3>
                <span className="ml-auto bg-white/60 text-slate-500 text-xs font-bold px-2 py-0.5 rounded-full">
                  {filteredTasks.filter(t => t.status === status.name).length}
                </span>
              </div>

              <div className="flex-1 pr-1 space-y-3 custom-scrollbar">
                {filteredTasks
                  .filter(t => t.status === status.name)
                  .map(task => (
                    <TaskCard key={task.id} task={task} departments={departments} projects={projects} onMove={updateTaskStatus} onEdit={handleEditTask} currentUserRole={profile?.role || 'user'} currentUserName={profile?.name || ''} />
                  ))}
                {filteredTasks.filter(t => t.status === status.name).length === 0 && (
                  <div className="flex flex-col items-center justify-center py-10 min-h-[150px] text-slate-500 font-medium text-sm border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50" dir="rtl">
                    لا توجد مهام
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {viewMode === 'list' && (
        <TaskListView tasks={filteredTasks} departments={departments} projects={projects} onEdit={handleEditTask} onDelete={setDeletingTask} currentUserRole={profile?.role || 'user'} currentUserName={profile?.name || ''} />
      )}

      {viewMode === 'agenda' && (
        <AgendaView tasks={filteredTasks} projects={projects} onEditTask={handleEditTask} onAddTask={() => setIsModalOpen(true)} currentUserRole={profile?.role || 'user'} currentUserName={profile?.name || ''} />
      )}

      {selectedTask && (
        <TaskDetailsModal
          isOpen={true}
          onClose={closeTaskDetails}
          task={selectedTask}
          users={users}
          departments={departments}
          projects={projects}
          onUpdateTask={updateTask}
          currentUserRole={profile?.role || 'user'}
          currentUserName={profile?.name || ''}
        />
      )}

      {(isModalOpen || editingTask) && (
        <AddTaskModal
          isOpen={true}
          onClose={() => { setIsModalOpen(false); setEditingTask(null); }}
          onSubmit={handleSave}
          initialData={editingTask || undefined}
          onDelete={editingTask ? () => { setDeletingTask(editingTask); setIsModalOpen(false); setEditingTask(null); } : undefined}
        />
      )}

      {deletingTask && (
        <ConfirmArchiveModal
          isOpen={true}
          onClose={() => setDeletingTask(null)}
          onConfirm={handleDelete}
          itemName={deletingTask.title}
        />
      )}
    </div>
  );
}

export default function TasksPage() {
  return <Suspense fallback={<p role="status">جاري التحميل...</p>}><TasksContent /></Suspense>;
}

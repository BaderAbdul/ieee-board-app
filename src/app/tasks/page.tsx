'use client';

import { useState, useMemo, useEffect } from 'react';
import { CheckSquare, Plus, AlertCircle, Clock, CheckCircle2, ShieldAlert, ArrowRight, ArrowLeft, Edit, Trash2, Filter, LayoutGrid, Calendar as CalendarIcon, Eye, List, ListTodo, User, MoreHorizontal, Star } from 'lucide-react';
import { clsx } from 'clsx';
import Link from 'next/link';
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

const TaskCard = ({ task, departments, projects, onMove, onEdit, currentUserRole, currentUserName }: { task: Task, departments: any[], projects: any[], onMove: (id: string, newStatus: Task['status']) => void, onEdit: (task: Task, isDetails?: boolean) => void, currentUserRole: string, currentUserName: string }) => {
  const currentIndex = statuses.findIndex(s => s.name === task.status);
  const [showMoveMenu, setShowMoveMenu] = useState(false);
  const isAssignedToMe = (task.owners || []).includes(currentUserName) || task.owner === currentUserName;
  const canEdit = currentUserRole === 'admin' || currentUserRole === 'leader' || isAssignedToMe;
  const canMoveLeft = currentIndex > 0 && canEdit;
  const canMoveRight = currentIndex < statuses.length - 1 && canEdit;

  return (
    <div 
      onClick={() => onEdit(task, true)}
      className="bg-white p-2 md:p-3 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow group relative flex flex-col cursor-pointer"
    >
      <div className="flex justify-between items-start mb-2">
        <div className="flex flex-col items-start gap-2">
          <span className={clsx("text-[9px] md:text-[10px] font-bold px-2 py-0.5 md:px-2.5 md:py-1 rounded uppercase tracking-wider", getPriorityColor(task.priority).replace('border', 'border-0'))}>
            {task.priority}
          </span>
          {isAssignedToMe && (
            <span className="text-[9px] md:text-[10px] font-bold px-2 py-0.5 md:px-2.5 md:py-1 rounded bg-[#00629B] text-white flex items-center gap-1 shadow-sm animate-pulse">
              <Star className="w-3 h-3" />
              مهمتك
            </span>
          )}
        </div>
        
        <div className="flex items-center gap-0.5 shrink-0">
          <button onClick={(e) => { e.stopPropagation(); onEdit(task, true); }} className="p-1.5 flex items-center justify-center text-slate-400 hover:text-[#00629B] hover:bg-blue-50 rounded transition-colors" title="التفاصيل">
            <Eye className="w-4 h-4" />
          </button>
          {canEdit && (
            <button onClick={(e) => { e.stopPropagation(); onEdit(task); }} className="p-1.5 flex items-center justify-center text-slate-400 hover:text-[#00629B] hover:bg-slate-100 rounded transition-colors" title="تعديل">
              <Edit className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
      
      <h4 className="font-extrabold text-slate-900 text-sm md:text-base mb-1 group-hover:text-[#00629B] transition-colors line-clamp-2" dir="rtl">{task.title}</h4>
      
      {task.description && (
        <p className="text-[10px] md:text-[11px] text-slate-500 mb-2.5 line-clamp-2 leading-relaxed" dir="rtl">{task.description}</p>
      )}
      
      {task.createdByName && (
        <div className="flex items-center gap-1 text-[9px] md:text-[10px] text-slate-400 mb-2.5" dir="rtl">
          <User className="w-3 h-3" />
          <span>أنشأها: {task.createdByName}</span>
        </div>
      )}
      
      {task.deadline && (
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-orange-700 bg-orange-100/80 px-2 py-1 rounded-md w-fit mb-2">
          <Clock className="w-3.5 h-3.5" />
          <span>{task.deadline}</span>
        </div>
      )}
      
      <div className="flex flex-wrap items-center gap-1.5 mt-auto pt-2 border-t border-slate-100">
        {task.projectId && (
          <Link 
            href={`/projects/details?id=${projects?.find(p => p.id === task.projectId || p.title === task.projectId)?.id || task.projectId}`} 
            onClick={(e) => e.stopPropagation()}
            className="w-auto max-w-full inline-flex items-center gap-1 text-[10px] font-bold bg-slate-100 px-2 py-1 rounded-md hover:bg-slate-200 transition-colors text-slate-700" 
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
              className="w-auto max-w-full inline-flex px-2 py-1 rounded-md text-[10px] font-bold truncate"
              style={{ 
                backgroundColor: dept?.color === 'blue' ? '#dbeafe' : dept?.color === 'green' ? '#dcfce7' : dept?.color === 'orange' ? '#ffedd5' : dept?.color === 'red' ? '#fee2e2' : dept?.color === 'pink' ? '#fce7f3' : dept?.color === 'teal' ? '#ccfbf1' : '#f3e8ff',
                color: dept?.color === 'blue' ? '#1e40af' : dept?.color === 'green' ? '#166534' : dept?.color === 'orange' ? '#9a3412' : dept?.color === 'red' ? '#991b1b' : dept?.color === 'pink' ? '#9d174d' : dept?.color === 'teal' ? '#115e59' : '#6b21a8'
              }}
            >
              {dept?.name || deptId}
            </span>
          );
        })}
      </div>

      <div className="flex justify-between items-center mt-2.5 pt-2.5 border-t border-slate-50 -mb-2 -mx-2 bg-slate-50/50 rounded-b-xl px-2 pb-2 relative">
        {canMoveRight ? (
          <button onClick={(e) => { e.stopPropagation(); onMove(task.id, statuses[currentIndex + 1].name as Task['status']); }} className="text-slate-400 hover:text-[#00629B] p-1.5 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg hover:bg-white shadow-sm transition-all" title="نقل للتالية">
            <ArrowLeft className="w-4 h-4" />
          </button>
        ) : <div className="w-[32px]"></div>}
        
        <div className="flex -space-x-2 space-x-reverse overflow-hidden flex-1 justify-center" dir="rtl">
          {(task.owners || (task.owner ? [task.owner] : [])).map((owner, idx) => (
            <div key={idx} className="w-6 h-6 md:w-7 md:h-7 rounded-full bg-white flex items-center justify-center text-[9px] md:text-[10px] font-bold text-[#00629B] border-2 border-slate-50 shrink-0 shadow-sm relative z-10 hover:z-20 transition-all hover:scale-110" title={owner}>
              {owner?.substring(0, 2).toUpperCase() || 'NA'}
            </div>
          ))}
        </div>

        {canMoveLeft ? (
          <button onClick={(e) => { e.stopPropagation(); onMove(task.id, statuses[currentIndex - 1].name as Task['status']); }} className="text-slate-400 hover:text-[#00629B] p-1.5 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg hover:bg-white shadow-sm transition-all" title="نقل للسابقة">
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : <div className="w-[32px]"></div>}
      </div>
    </div>
  );
};

const TaskListView = ({ tasks, departments, projects, onEdit, onDelete, currentUserRole, currentUserName }: { tasks: Task[], departments: any[], projects: any[], onEdit: (task: Task, isDetails?: boolean) => void, onDelete: (task: Task) => void, currentUserRole: string, currentUserName: string }) => {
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
            const canEdit = currentUserRole === 'admin' || currentUserRole === 'leader' || isAssignedToMe;
            return (
            <tr key={task.id} className="hover:bg-slate-50 transition-colors">
              <td className="py-4 px-4 text-right align-top">
                <div className="font-extrabold text-sm text-slate-900 mb-1 flex items-center gap-2">
                  {task.title}
                  {isAssignedToMe && (
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-[#00629B] text-white flex items-center gap-1 shadow-sm animate-pulse">
                      <Star className="w-3 h-3" /> مهمتك
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 truncate max-w-sm mb-2">{task.description}</div>
                <div className="flex flex-wrap gap-1">
                  {task.projectId && (
                    <span className="w-auto max-w-full inline-flex text-[9px] font-bold bg-slate-100 px-2 py-1 rounded text-slate-600 truncate">
                      📁 {projects?.find(p => p.id === task.projectId || p.title === task.projectId)?.title || 'مشروع'}
                    </span>
                  )}
                  {(task.departmentIds || []).map((deptId, idx) => {
                    const dept = departments.find(d => d.id === deptId);
                    return (
                      <span 
                        key={idx} 
                        className="w-auto max-w-full inline-flex text-[9px] font-bold px-2 py-1 rounded truncate"
                        style={{ 
                          backgroundColor: dept?.color === 'blue' ? '#dbeafe' : dept?.color === 'green' ? '#dcfce7' : dept?.color === 'orange' ? '#ffedd5' : dept?.color === 'red' ? '#fee2e2' : dept?.color === 'pink' ? '#fce7f3' : dept?.color === 'teal' ? '#ccfbf1' : '#f3e8ff',
                          color: dept?.color === 'blue' ? '#1e40af' : dept?.color === 'green' ? '#166534' : dept?.color === 'orange' ? '#9a3412' : dept?.color === 'red' ? '#991b1b' : dept?.color === 'pink' ? '#9d174d' : dept?.color === 'teal' ? '#115e59' : '#6b21a8'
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
                  <button onClick={() => onEdit(task, true)} className="p-1.5 text-slate-400 hover:text-[#00629B] bg-slate-100 rounded" title="التفاصيل"><Eye className="w-4 h-4" /></button>
                  {canEdit && (
                    <button onClick={() => onEdit(task)} className="p-1.5 text-slate-400 hover:text-[#00629B] bg-slate-100 rounded" title="تعديل"><Edit className="w-4 h-4" /></button>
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

const AgendaView = ({ tasks, projects, onEditTask, onAddTask, currentUserRole, currentUserName }: { tasks: Task[], projects: any[], onEditTask: (t: Task, isDetails?: boolean) => void, onAddTask: () => void, currentUserRole: string, currentUserName: string }) => {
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
            <button onClick={onAddTask} className="px-5 py-2 bg-[#00629B] text-white text-sm font-bold rounded-xl hover:bg-[#005180] transition-colors flex items-center gap-2">
              <Plus className="w-4 h-4" />
              إضافة مهمة للأجندة
            </button>
          </div>
        ) : (
          upcomingTasks.map(task => {
            const isPast = new Date(task.deadline!) < new Date(new Date().setHours(0,0,0,0));
            const isToday = task.deadline === new Date().toISOString().split('T')[0];
            const isAssignedToMe = (task.owners || []).includes(currentUserName) || task.owner === currentUserName;
            const canEdit = currentUserRole === 'admin' || currentUserRole === 'leader' || isAssignedToMe;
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

const CalendarView = ({ tasks, projects, departments, onEditTask, onAddTask }: { tasks: Task[], projects: any[], departments: any[], onEditTask: (t: Task, isDetails?: boolean) => void, onAddTask: (date: string) => void }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();

  const days = Array.from({ length: 42 }, (_, i) => {
    const dayNumber = i - firstDay + 1;
    if (dayNumber > 0 && dayNumber <= daysInMonth) {
      return new Date(year, month, dayNumber);
    }
    return null;
  });

  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));

  const getItemsForDate = (date: Date) => {
    const dateString = date.toISOString().split('T')[0];
    const dayTasks = tasks.filter(t => t.deadline === dateString);
    const dayProjects = projects.filter(p => p.deadline === dateString && !p.isArchived);
    return { tasks: dayTasks, projects: dayProjects };
  };

  const monthNames = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const dayNames = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col min-h-[500px]">
      <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50/50" dir="rtl">
        <h2 className="text-xl font-bold text-slate-800">
          {monthNames[month]} {year}
        </h2>
        <div className="flex items-center gap-2">
          <button onClick={nextMonth} className="p-2 text-slate-500 hover:text-[#00629B] hover:bg-slate-100 rounded-lg transition-colors">
            <ArrowRight className="w-5 h-5" />
          </button>
          <button onClick={() => setCurrentDate(new Date())} className="px-3 py-1.5 text-sm font-semibold text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-50">
            اليوم
          </button>
          <button onClick={prevMonth} className="p-2 text-slate-500 hover:text-[#00629B] hover:bg-slate-100 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>
      </div>
      <div className="w-full overflow-x-auto overflow-y-hidden custom-scrollbar">
        <div className="min-w-[800px] flex flex-col h-full">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50" dir="rtl">
            {dayNames.map(day => (
              <div key={day} className="py-3 text-center text-sm font-bold text-slate-600">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 flex-1 auto-rows-fr" dir="rtl">
            {days.map((date, i) => {
              if (!date) return <div key={i} className="border-b border-l border-slate-100 bg-slate-50/30 min-h-[100px]"></div>;
              
              const isToday = new Date().toDateString() === date.toDateString();
              const { tasks: dayTasks, projects: dayProjects } = getItemsForDate(date);
              
              return (
                <div key={i} className={clsx("border-b border-l border-slate-100 p-2 min-h-[100px] flex flex-col gap-1 hover:bg-slate-50 transition-colors group", isToday && "bg-blue-50/30")}>
                  <div className="flex justify-between items-start mb-1">
                    <span className={clsx("text-sm font-bold w-7 h-7 flex items-center justify-center rounded-full", isToday ? "bg-[#00629B] text-white" : "text-slate-700")}>
                      {date.getDate()}
                    </span>
                    <button onClick={(e) => { e.stopPropagation(); onAddTask(date.toISOString().split('T')[0]); }} className="text-slate-400 hover:text-[#00629B] p-1 rounded hover:bg-slate-100 transition-colors" title="إضافة مهمة لهذا اليوم">
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="flex flex-col gap-1 overflow-y-auto custom-scrollbar flex-1 max-h-[120px]">
                    {dayProjects.map(p => (
                      <Link key={p.id} href={`/projects/details?id=${p.id}`} className="text-[10px] p-1.5 rounded bg-purple-50 text-purple-700 border border-purple-100 font-semibold truncate hover:bg-purple-100" title={p.title}>
                        📁 {p.title}
                      </Link>
                    ))}
                    {dayTasks.map(t => {
                      const deptId = t.departmentIds?.[0];
                      const dept = deptId ? departments.find(d => d.id === deptId) : null;
                      return (
                        <div key={t.id} onClick={() => onEditTask(t, true)} className="p-1.5 rounded bg-blue-50/50 border border-blue-100 cursor-pointer hover:bg-blue-100 transition-colors flex flex-col gap-1 w-full" title={t.title}>
                          <span className="text-[10px] text-blue-800 font-bold leading-tight line-clamp-2 break-words">✅ {t.title}</span>
                          <div className="flex flex-wrap gap-1">
                            {dept && (
                              <span 
                                className="w-auto max-w-full inline-flex text-[8px] font-bold px-1.5 py-0.5 rounded truncate"
                                style={{ 
                                  backgroundColor: dept?.color === 'blue' ? '#dbeafe' : dept?.color === 'green' ? '#dcfce7' : dept?.color === 'orange' ? '#ffedd5' : dept?.color === 'red' ? '#fee2e2' : dept?.color === 'pink' ? '#fce7f3' : dept?.color === 'teal' ? '#ccfbf1' : '#f3e8ff',
                                  color: dept?.color === 'blue' ? '#1e40af' : dept?.color === 'green' ? '#166534' : dept?.color === 'orange' ? '#9a3412' : dept?.color === 'red' ? '#991b1b' : dept?.color === 'pink' ? '#9d174d' : dept?.color === 'teal' ? '#115e59' : '#6b21a8'
                                }}
                              >
                                {dept.name}
                              </span>
                            )}
                            {t.projectId && (
                              <span className="w-auto max-w-full inline-flex text-[8px] font-bold bg-slate-200 px-1.5 py-0.5 rounded text-slate-700 truncate">
                                📁 {projects?.find(p => p.id === t.projectId || p.title === t.projectId)?.title || 'مشروع'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default function TasksPage() {
  const { tasks, addTask, updateTask, deleteTask, updateTaskStatus } = useTasks();
  const { users } = useUsers();
  const { departments } = useDepartments();
  const { projects } = useProjects();
  const { user, profile } = useAuth();

  if (!profile || profile.role === 'user') {
    return <PendingApproval />;
  }
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [detailsTask, setDetailsTask] = useState<any>(null);
  const [deletingTask, setDeletingTask] = useState<any>(null);
  const [selectedOwner, setSelectedOwner] = useState<string>('all');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'board' | 'list' | 'calendar' | 'agenda'>('board');
  const [showCalendarBanner, setShowCalendarBanner] = useState(false);

  const handleEditTask = (task: Task, isDetails = false) => {
    if (isDetails) {
      setDetailsTask(task);
    } else {
      setEditingTask(task);
    }
  };

  useEffect(() => {
    const hasSeenCalendarBanner = localStorage.getItem('hasSeenCalendarBanner');
    if (!hasSeenCalendarBanner) {
      setShowCalendarBanner(true);
    }
  }, []);

  const dismissBanner = () => {
    setShowCalendarBanner(false);
    localStorage.setItem('hasSeenCalendarBanner', 'true');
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
    return result;
  }, [tasks, selectedOwner, selectedDepartment, profile]);

  const handleSave = async (data: any) => {
    if (editingTask) {
      await updateTask(editingTask.id, data);
      toast.success('تم تحديث المهمة بنجاح');
    } else {
      await addTask(data);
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

  return (
    <div className="flex flex-col h-full bg-slate-50/50">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">Tasks Board</h1>
          <p className="text-slate-500 text-sm">إدارة المهام وتتبع الإنجاز</p>
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex items-center gap-1 bg-white rounded-xl p-1 border border-slate-200">
            <button 
              onClick={() => setViewMode('board')} 
              className={clsx("flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors", viewMode === 'board' ? 'bg-[#00629B] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50')}
            >
              <LayoutGrid className="w-4 h-4" />
              اللوحة
            </button>
            <button 
              onClick={() => setViewMode('list')} 
              className={clsx("flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors", viewMode === 'list' ? 'bg-[#00629B] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50')}
            >
              <List className="w-4 h-4" />
              قائمة
            </button>
            <button 
              onClick={() => setViewMode('calendar')} 
              className={clsx("flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors", viewMode === 'calendar' ? 'bg-[#00629B] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50')}
            >
              <CalendarIcon className="w-4 h-4" />
              تقويم
            </button>
            <button 
              onClick={() => setViewMode('agenda')} 
              className={clsx("flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors", viewMode === 'agenda' ? 'bg-[#00629B] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50')}
            >
              <ListTodo className="w-4 h-4" />
              أجندة
            </button>
          </div>
        </div>
      </div>

      {showCalendarBanner && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className="bg-white p-2 rounded-lg shadow-sm shrink-0">
              <CalendarIcon className="w-5 h-5 text-[#00629B]" />
            </div>
            <div>
              <h3 className="font-bold text-[#00629B] mb-1">عرض جديد للمهام!</h3>
              <p className="text-sm text-blue-800">يمكنك الآن استعراض المهام عبر التقويم للتركيز على المواعيد النهائية والتسليمات.</p>
            </div>
          </div>
          <button onClick={dismissBanner} className="text-blue-400 hover:text-[#00629B] font-bold text-sm bg-white/50 hover:bg-white px-3 py-1 rounded transition-colors">
            حسناً، شكراً
          </button>
        </div>
      )}

      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative flex items-center bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-sm">
            <Filter className="w-4 h-4 text-slate-400 mr-2" />
            <select 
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
          
          <div className="relative flex items-center bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-sm">
            <Filter className="w-4 h-4 text-slate-400 mr-2" />
            <select 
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
          <button onClick={() => setIsModalOpen(true)} className="flex items-center justify-center gap-2 bg-[#00629B] text-white px-4 py-2 min-h-[44px] rounded-xl font-medium hover:bg-[#005180] transition-colors shadow-sm">
            <Plus className="w-4 h-4" />
            Add Task
          </button>
        )}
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

      {viewMode === 'calendar' && (
        <CalendarView tasks={filteredTasks} projects={projects} departments={departments} onEditTask={handleEditTask} onAddTask={(date) => { setEditingTask({ deadline: date } as Task); setIsModalOpen(true); }} />
      )}

      {viewMode === 'agenda' && (
        <AgendaView tasks={filteredTasks} projects={projects} onEditTask={handleEditTask} onAddTask={() => setIsModalOpen(true)} currentUserRole={profile?.role || 'user'} currentUserName={profile?.name || ''} />
      )}

      {detailsTask && (
        <TaskDetailsModal 
          isOpen={true}
          onClose={() => setDetailsTask(null)}
          task={detailsTask}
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
          initialData={editingTask}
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

'use client';

import { Target, Briefcase, CheckCircle2, AlertCircle, Star, Calendar as CalendarIcon, X } from 'lucide-react';
import { clsx } from 'clsx';
import Confetti from 'react-confetti';
import { useWindowSize } from 'react-use';
import { useGoals, useProjects, useTasks, useUsers, useAnnouncements, usePoints, useEvents, useDepartments } from '@/lib/hooks';
import { useAuth } from '@/context/AuthContext';
import { buildUnifiedCalendar } from '@/lib/calendar-utils';
import { PendingApproval } from '@/components/PendingApproval';
import { useState, useSyncExternalStore } from 'react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import Link from 'next/link';
import { NotificationBell } from '@/components/NotificationBell';
import { DashboardFocus } from '@/components/DashboardFocus';
import { Leaderboard } from '@/components/Leaderboard';
import { DialogSurface } from '@/components/DialogSurface';
import { personalTaskQueue, taskIsOverdue } from '@/lib/dashboard';
import { isAssignedTo } from '@/lib/permissions';
import { announcementVisible } from '@/lib/announcements';
import { RecognitionCard } from '@/components/RecognitionCard';

const subscribeMotion = (callback: () => void) => {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  query.addEventListener('change', callback);
  return () => query.removeEventListener('change', callback);
};
const motionSnapshot = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const serverMotionSnapshot = () => true;

export default function CommandCenter() {
  const reduceMotion = useSyncExternalStore(subscribeMotion, motionSnapshot, serverMotionSnapshot);
  const { width, height } = useWindowSize();
  const { user, profile } = useAuth();
  const { goals } = useGoals();
  const { projects, loading: projectsLoading, error: projectsError } = useProjects();
  const { tasks, loading: tasksLoading, error: tasksError } = useTasks();
  const { users } = useUsers();
  const { announcements } = useAnnouncements();
  const { points } = usePoints();
  const { departments } = useDepartments();

  const [isInterventionModalOpen, setIsInterventionModalOpen] = useState(false);

  const { events } = useEvents();

  const isLeader = profile?.role === 'admin' || profile?.role === 'manager' || profile?.position?.includes('رئيس') || profile?.position?.includes('نائب');

  const upcomingEvents = buildUnifiedCalendar(events, tasks.filter(t => !t.isArchived && t.status !== 'Done'), projects.filter(p => !p.isArchived), []).filter(item => {
    if (item.allDay ? item.start.toDateString() !== new Date().toDateString() && item.start < new Date() : item.end < new Date()) return false;
    if (item.type === 'event') {
      const visibility = item.extendedProps?.visibility;
      if (profile?.role === 'admin' || profile?.role === 'manager') return true;
      if (visibility === 'public') return true;
      if (visibility === 'leaders' && isLeader) return true;
      if (visibility === 'department') {
        const userAreas = profile?.areas || (profile?.area ? [profile.area] : []);
        const inDepartment = (item.extendedProps?.targetDepartments || []).some((d: string) => userAreas.includes(d) || departments.some(dept => dept.id === d && userAreas.includes(dept.name)));
        const role = item.extendedProps?.targetRole;
        return inDepartment && (role !== 'leaders' || isLeader) && (role !== 'members' || !isLeader);
      }
      return false;
    }
    return true; // Simple logic for tasks and projects on dashboard
  }).sort((a, b) => a.start.getTime() - b.start.getTime()).slice(0, 3);

  const activeAnnouncements = announcements.filter(announcement => announcementVisible(announcement, profile));
  const recognitionMessages = activeAnnouncements.filter(announcement => announcement.type === 'reward');
  const otherAnnouncements = activeAnnouncements.filter(announcement => announcement.type !== 'reward');
  const myPoints = points.filter(p => p.userId === profile?.id).reduce((sum, p) => sum + Number(p.amount), 0);

  if (profile?.role === 'user') {
    return <PendingApproval />;
  }

  const activeTasks = tasks.filter(t => !t.isArchived);
  const activeTasksCount = activeTasks.length;
  const completedActiveTasks = activeTasks.filter(t => t.status === 'Done').length;
  const taskProgress = activeTasksCount > 0 ? Math.round((completedActiveTasks / activeTasksCount) * 100) : 0;

  const activeProjectsCount = projects.filter(p => !p.isArchived).length;

  const blockedTasksList = tasks.filter(t => t.status === 'Blocked' && !t.isArchived);
  const overdueTasksList = tasks.filter(t => t.status !== 'Done' && t.status !== 'Blocked' && !t.isArchived && taskIsOverdue(t));
  const atRiskProjectsList = projects.filter(p => {
    if (p.isArchived) return false;
    return tasks.some(t => t.projectId === p.id && t.status !== 'Done' && t.status !== 'Blocked' && !t.isArchived && taskIsOverdue(t));
  });

  const totalAtRisk = blockedTasksList.length + overdueTasksList.length + atRiskProjectsList.length;

  const myTasks = tasks.filter(t => !t.isArchived && isAssignedTo(t, profile?.name));
  const myCurrentTasks = personalTaskQueue(tasks, profile?.name).filter(t => !taskIsOverdue(t)).length;
  const myCompletedTasks = myTasks.filter(t => t.status === 'Done').length;
  const myOverdueTasks = myTasks.filter(t => taskIsOverdue(t));

  return (
    <div className="space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* Header & Vision */}
      <div className="dashboard-welcome ui-surface p-5 sm:p-7 relative">
        {/* Mobile Notification Bell */}
        <div className="absolute top-6 left-6 md:hidden">
          <NotificationBell />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex-1" dir="rtl">
            <p className="ui-kicker pl-12 md:pl-0">IEEE QASSIM · FOUNDING BOARD</p>
            <h1 className="ui-title mb-2 pl-12 md:pl-0">
              أهلاً، <span dir="ltr">{(profile?.displayName || user?.displayName || profile?.name)?.split(' ')[0] || 'أيها القائد'}</span>!
            </h1>
            {profile?.areas && profile.areas.length > 0 ? (
              <p className="text-sm font-bold text-[#00629B] mb-2">{profile.areas.join(' و ')}</p>
            ) : profile?.area ? (
              <p className="text-sm font-bold text-[#00629B] mb-2">{profile.area}</p>
            ) : null}
            <p className="text-slate-500 text-sm" dir="ltr">Overview of IEEE Qassim Founding Board progress.</p>
          </div>
          {profile?.role === 'member' && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 flex items-center gap-2.5 shadow-sm shrink-0 self-start">
              <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center shrink-0">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              </div>
              <div dir="rtl">
                <p className="text-xs text-amber-700/80 font-bold tracking-wider mb-0.5">نقاط التقييم</p>
                <p className="text-lg font-black text-amber-600 leading-none">{myPoints}</p>
              </div>
            </div>
          )}
        </div>


      </div>

      {/* Recognition appears directly after the welcome, with the full message. */}
      {!reduceMotion && activeAnnouncements.some(a => a.withConfetti) && (
        <Confetti
          width={width}
          height={height}
          recycle={false}
          numberOfPieces={500}
          gravity={0.2}
          style={{ position: 'fixed', top: 0, left: 0, zIndex: 100 }}
        />
      )}
      {recognitionMessages.length > 0 && (
        <section className="space-y-3" dir="rtl" aria-label="رسائل الشكر والتقدير">
          {recognitionMessages.map(announcement => <RecognitionCard key={announcement.id} announcement={announcement} member={profile} />)}
        </section>
      )}

      <DashboardFocus tasks={tasks} projects={projects} profile={profile}
        loading={tasksLoading || projectsLoading} error={tasksError || projectsError} />

      <div className="flex items-center gap-3" dir="rtl"><h2 className="ui-section-title">نظرة على الفريق</h2><div className="h-px bg-slate-200 flex-1" /></div>

      {/* Main Grid: Metrics Row */}
      {isLeader ? (
        <div className="dashboard-metrics grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4" dir="rtl">
          <div className="glass-card p-5 flex flex-col justify-center items-center text-center">
            <div className="flex items-center justify-center gap-2 text-slate-500 mb-2">
              <Target className="w-4 h-4 text-blue-500" />
              <span className="text-sm font-bold">المهام الحالية</span>
            </div>
            <div className="text-3xl font-black text-slate-900">{activeTasksCount}</div>
          </div>

          <div className="glass-card p-5 flex flex-col justify-center items-center text-center">
            <div className="flex items-center justify-center gap-2 text-slate-500 mb-2">
              <Briefcase className="w-4 h-4 text-indigo-500" />
              <span className="text-sm font-bold">المشاريع</span>
            </div>
            <div className="text-3xl font-black text-slate-900">
              {activeProjectsCount} <span className="text-sm text-slate-500 font-medium">نشطة</span>
            </div>
          </div>

          <div className="glass-card p-5 flex flex-col justify-center items-center text-center">
            <div className="flex items-center justify-center gap-2 text-slate-500 mb-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span className="text-sm font-bold">إنجاز المهام</span>
            </div>
            <div className="text-3xl font-black text-slate-900">{taskProgress}%</div>
          </div>

          <button type="button"
            onClick={() => setIsInterventionModalOpen(true)}
            className={clsx(
            "glass-card p-5 flex flex-col justify-center items-center text-center border cursor-pointer hover:shadow-md transition-all",
            totalAtRisk > 0 ? "bg-red-50/50 border-red-200" : "bg-emerald-50/50 border-emerald-100"
          )}>
            <div className={clsx(
              "flex items-center justify-center gap-2 mb-2 text-sm font-bold",
              totalAtRisk > 0 ? "text-red-500" : "text-emerald-500"
            )}>
              <AlertCircle className="w-4 h-4" />
              <span>تتطلب تدخل</span>
            </div>
            <div className={clsx(
              "text-3xl font-black",
              totalAtRisk > 0 ? "text-red-600" : "text-emerald-600"
            )}>
              {totalAtRisk}
            </div>
          </button>
        </div>
      ) : (
        <div className="dashboard-metrics grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4" dir="rtl">
          <div className="glass-card p-5 flex flex-col justify-center items-center text-center">
            <div className="flex items-center justify-center gap-2 text-slate-500 mb-2">
              <Target className="w-4 h-4 text-blue-500" />
              <span className="text-sm font-bold">مهامي الحالية</span>
            </div>
            <div className="text-3xl font-black text-slate-900">{myCurrentTasks}</div>
          </div>

          <div className="glass-card p-5 flex flex-col justify-center items-center text-center">
            <div className="flex items-center justify-center gap-2 text-slate-500 mb-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span className="text-sm font-bold">مهام منجزة</span>
            </div>
            <div className="text-3xl font-black text-slate-900">{myCompletedTasks}</div>
          </div>

          <div className={clsx(
            "glass-card p-5 flex flex-col justify-center items-center text-center border",
            myOverdueTasks.length > 0 ? "bg-red-50/50 border-red-200" : "bg-white"
          )}>
            <div className={clsx(
              "flex items-center justify-center gap-2 mb-2 text-sm font-bold",
              myOverdueTasks.length > 0 ? "text-red-500" : "text-slate-500"
            )}>
              <AlertCircle className="w-4 h-4" />
              <span>مهام متأخرة</span>
            </div>
            <div className={clsx(
              "text-3xl font-black",
              myOverdueTasks.length > 0 ? "text-red-600" : "text-slate-900"
            )}>
              {myOverdueTasks.length}
            </div>
          </div>

          <div className="glass-card p-5 flex flex-col justify-center items-center text-center">
            <div className="flex items-center justify-center gap-2 text-amber-600 mb-2">
              <Star className="w-4 h-4" />
              <span className="text-sm font-bold">النقاط</span>
            </div>
            <div className="text-3xl font-black text-amber-600">{myPoints}</div>
          </div>
        </div>
      )}

      {/* Upcoming calendar followed by the leaderboard */}
      <div className="space-y-6">

        {/* Upcoming Calendar */}
        <div className="glass-card p-6 flex flex-col" dir="rtl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-[#00629B]" />
              الفعاليات القادمة
            </h2>
            <Link href="/calendar" className="text-[#00629B] text-xs font-semibold hover:underline flex items-center gap-1">
              عرض الكل
            </Link>
          </div>
          <div className="space-y-3 flex-1">
            {upcomingEvents.map((item) => {
              const startDate = item.start;
              const isEventActive = new Date() >= startDate && new Date() <= (item.end || startDate);

              return (
                <Link href={item.link || '/calendar'} key={item.id} className="flex gap-3 p-3 rounded-xl border border-slate-100 bg-white/50 hover:bg-white transition-colors">
                  <div className={clsx(
                    "w-14 rounded-lg flex flex-col items-center justify-center shrink-0 border",
                    isEventActive ? "bg-green-50 border-green-200 text-green-700" :
                    item.type === 'task' ? "bg-orange-50 border-orange-200 text-orange-700" :
                    item.type === 'project' ? "bg-purple-50 border-purple-200 text-purple-700" :
                    "bg-blue-50 border-blue-100 text-[#00629B]"
                  )}>
                    <span className="text-xs font-bold uppercase">{format(startDate, 'MMM')}</span>
                    <span className="text-xl font-black leading-none my-0.5">{format(startDate, 'd')}</span>
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <h3 className="font-bold text-slate-800 text-sm truncate" dir="rtl">{item.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {item.allDay ? 'طوال اليوم' : format(startDate, 'h:mm a')} {item.extendedProps?.location ? `· ${item.extendedProps.location}` : ''}
                    </p>
                  </div>
                </Link>
              );
            })}
            {upcomingEvents.length === 0 && (
              <div className="text-center text-slate-500 py-4 text-sm flex-1 flex items-center justify-center h-full">
                لا يوجد فعاليات أو مهام قادمة.
              </div>
            )}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-start gap-2 text-slate-500 bg-slate-50 rounded-lg p-2">
            <div className="w-4 h-4 rounded-full border border-slate-300 flex items-center justify-center shrink-0 mt-0.5"><span className="text-xs">i</span></div>
            <p className="text-xs leading-tight text-center flex-1">التقويم الموحد يظهر الفعاليات، المهام، والمشاريع.</p>
          </div>
        </div>
        <Leaderboard users={users} points={points} departments={departments} currentUserId={profile?.id} />
      </div>

      {otherAnnouncements.length > 0 && (
        <section className="space-y-3" dir="rtl" aria-label="إعلانات الفريق">
          {otherAnnouncements.map(announcement => <RecognitionCard key={announcement.id} announcement={announcement} member={profile} />)}
        </section>
      )}

      {/* Goals and vision */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start" aria-label="الأهداف والرؤية">
        {/* Quarter goals alongside the vision */}
        <div className="glass-card p-6 flex flex-col" dir="rtl">
          <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Target className="w-5 h-5 text-[#00629B]" />
            أهداف الربع الحالي
          </h2>
          <div className="space-y-3 flex-1">
            {goals.map((goal, index) => (
              <div key={goal.id} className="flex gap-4 p-4 rounded-xl border border-slate-100 bg-white/50 hover:bg-white transition-colors">
                <div className="text-2xl font-bold text-slate-200">{(index + 1).toString().padStart(2, '0')}</div>
                <div>
                  <h3 className="font-semibold text-slate-800 text-sm">{goal.title}</h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2" dir="rtl">{goal.why}</p>
                </div>
              </div>
            ))}
            {goals.length === 0 && (
              <div className="text-center text-slate-500 py-4 text-sm" dir="rtl">
                لا يوجد أهداف حالياً.
              </div>
            )}
          </div>
        </div>
        <details className="ui-surface p-5" dir="rtl">
          <summary className="font-semibold text-sm text-slate-700 cursor-pointer">Our Vision</summary>
          <p className="mt-4 text-sm text-slate-600 leading-relaxed" dir="rtl">
            بناء مجتمع هندسي طلابي قوي يقوده الطلاب، يطوّر مهاراتهم، يربطهم بالفرص، ويصنع أثرًا حقيقيًا.
          </p>
        </details>
      </section>

      {/* Intervention Modal */}
      {isInterventionModalOpen && (
        <DialogSurface label="تتطلب تدخل عاجل" onClose={() => setIsInterventionModalOpen(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl mx-auto max-h-[85vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-500" />
                تتطلب تدخل عاجل
              </h2>
              <button
                aria-label="إغلاق النافذة" onClick={() => setIsInterventionModalOpen(false)}
                className="p-2 hover:bg-slate-200 rounded-lg transition-colors text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-6">
              {blockedTasksList.length > 0 && (
                <div>
                  <h3 className="font-bold text-sm text-slate-700 mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-red-500"></span>
                    مهام معلقة (Blocked)
                  </h3>
                  <div className="space-y-2">
                    {blockedTasksList.map(task => (
                      <Link key={task.id} href={`/tasks?task=${task.id}`} onClick={() => setIsInterventionModalOpen(false)} className="block p-3 border border-slate-200 rounded-lg hover:border-red-300 hover:bg-red-50/50 transition-colors">
                        <div className="font-semibold text-slate-800 text-sm mb-1">{task.title}</div>
                        <div className="text-xs text-slate-500">المسؤول: {task.owner || task.owners?.join(', ') || 'غير محدد'}</div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {overdueTasksList.length > 0 && (
                <div>
                  <h3 className="font-bold text-sm text-slate-700 mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                    مهام متأخرة
                  </h3>
                  <div className="space-y-2">
                    {overdueTasksList.map(task => (
                      <Link key={task.id} href={`/tasks?task=${task.id}`} onClick={() => setIsInterventionModalOpen(false)} className="block p-3 border border-slate-200 rounded-lg hover:border-orange-300 hover:bg-orange-50/50 transition-colors">
                        <div className="font-semibold text-slate-800 text-sm mb-1">{task.title}</div>
                        <div className="text-xs text-slate-500 flex justify-between">
                          <span>المسؤول: {task.owner || task.owners?.join(', ') || 'غير محدد'}</span>
                          <span className="text-red-500 font-medium">تأخرت منذ {format(new Date(task.deadline!), 'd MMM', { locale: ar })}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {atRiskProjectsList.length > 0 && (
                <div>
                  <h3 className="font-bold text-sm text-slate-700 mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
                    مشاريع متعثرة
                  </h3>
                  <div className="space-y-2">
                    {atRiskProjectsList.map(project => (
                      <Link key={project.id} href={`/projects/details?id=${project.id}`} onClick={() => setIsInterventionModalOpen(false)} className="block p-3 border border-slate-200 rounded-lg hover:border-yellow-400 hover:bg-yellow-50/50 transition-colors">
                        <div className="font-semibold text-slate-800 text-sm mb-1">{project.title}</div>
                        <div className="text-xs text-slate-500 flex justify-between items-center">
                          <span>نسبة الإنجاز: {project.progress}%</span>
                          <span className="text-red-500 font-medium flex items-center gap-1">الاستحقاق: <span dir="ltr">{project.deadline}</span></span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {totalAtRisk === 0 && (
                <div className="text-center py-8 text-slate-500 text-sm">
                  <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3 opacity-50" />
                  الحمد لله، لا توجد أي أمور تتطلب تدخلك حالياً!
                </div>
              )}
            </div>
          </div>
        </DialogSurface>
      )}
    </div>
  );
}

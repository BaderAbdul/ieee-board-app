'use client';

import Link from 'next/link';
import { ArrowUpLeft, CheckCircle2, Clock3, Briefcase, ArrowLeft } from 'lucide-react';
import type { Task, Project, UserProfile } from '@/lib/hooks';
import { isAssignedTo } from '@/lib/permissions';
import { personalTaskQueue, taskIsOverdue } from '@/lib/dashboard';
import { taskLink, projectLink } from '@/lib/links';
import { calendarStatus } from '@/lib/calendar-utils';

export function DashboardFocus({ tasks, projects, profile, loading, error }: {
  tasks: Task[]; projects: Project[];
  profile: UserProfile | null; loading: boolean; error: string | null;
}) {
  const queue = personalTaskQueue(tasks, profile?.name);
  const overdue = queue.filter(task => taskIsOverdue(task)).length;
  const myProjects = projects.filter(project => !project.isArchived && isAssignedTo(project, profile?.name));

  if (error) return <section className="ui-surface p-6" dir="rtl" role="alert"><h2 className="ui-section-title mb-2">تعذر تحميل مساحة عملك</h2><p className="ui-description mb-4">{error}</p><button type="button" onClick={() => window.location.reload()} className="ui-button ui-button-secondary">إعادة المحاولة</button></section>;

  return (
    <section className="space-y-5" dir="rtl" aria-labelledby="daily-focus-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="ui-kicker">مساحة عملك</p>
          <h2 id="daily-focus-title" className="text-xl sm:text-2xl font-bold text-slate-900">المطلوب منك اليوم</h2>
          <p className="ui-description mt-1">مهامك المفتوحة، مرتبة حسب الموعد والأولوية.</p>
        </div>
        <Link href="/tasks" className="ui-button ui-button-secondary">كل المهام <ArrowUpLeft className="w-4 h-4" /></Link>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="ui-surface overflow-hidden min-w-0">
          <div className="flex flex-wrap gap-2 items-center justify-between border-b border-slate-100 p-4 sm:px-6">
            <span className="font-semibold text-sm text-slate-700">مهامي المفتوحة <span className="text-slate-500">({queue.length})</span></span>
            {!loading && <span className={`ui-badge ${overdue ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
              {overdue ? `${overdue} متأخرة` : 'لا توجد مهام متأخرة'}
            </span>}
          </div>
          {loading ? <div role="status" className="p-6 text-sm text-slate-600">جاري تحميل مهامك...</div> : queue.length === 0 ? (
            <div className="ui-empty"><CheckCircle2 className="w-9 h-9 text-emerald-600" /><h3>لا توجد مهام مفتوحة عليك</h3><p>ستظهر هنا المهام المسندة لك عند إضافتها.</p><Link href="/tasks" className="ui-text-link">استعراض مهام الفريق <ArrowLeft className="w-4 h-4" /></Link></div>
          ) : <div className="divide-y divide-slate-100">
            {queue.slice(0, 4).map(task => (
              <Link key={task.id} href={taskLink(task.id)} className="focus-task-row group">
                <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${taskIsOverdue(task) || task.status === 'Blocked' ? 'bg-red-500' : 'bg-[#00629B]'}`} />
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 group-hover:text-[#00629B] break-words">{task.title}</h3>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className={`ui-badge ${calendarStatus(task.status).className}`}>{calendarStatus(task.status).label}</span>
                    <span className={`flex items-center gap-1 text-xs ${taskIsOverdue(task) ? 'text-red-700' : 'text-slate-600'}`}><Clock3 className="w-3.5 h-3.5" />{task.deadline || 'بدون موعد محدد'}</span>
                  </div>
                </div>
                <ArrowUpLeft aria-label="فتح المهمة" className="w-4 h-4 shrink-0 text-slate-400 mt-1" />
              </Link>
            ))}
          </div>}
          {!loading && queue.length > 4 && <Link href="/tasks" className="ui-text-link p-4 border-t border-slate-100">عرض بقية المهام ({queue.length - 4}) <ArrowLeft className="w-4 h-4" /></Link>}
        </div>
        <div className="space-y-5 min-w-0">
          <div className="ui-surface p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-3"><h3 className="font-bold text-slate-900 flex items-center gap-2"><Briefcase className="w-5 h-5 text-[#00629B]" />مشاريعي الحالية</h3><Link href="/projects" className="ui-text-link text-xs">عرض الكل</Link></div>
            {loading ? <p role="status" className="ui-description">جاري تحميل المشاريع...</p> : myProjects.length ? <div className="space-y-4">{myProjects.slice(0, 3).map(project => <Link key={project.id} href={projectLink(project.id)} className="block group"><div className="flex justify-between gap-3 text-sm mb-2"><span className="font-semibold text-slate-700 group-hover:text-[#00629B] break-words">{project.title}</span><span className="text-slate-500 shrink-0">{project.progress || 0}%</span></div><div role="progressbar" aria-label={`إنجاز ${project.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.max(0, project.progress || 0))} className="h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full bg-[#00629B]" style={{width:`${Math.min(100, Math.max(0, project.progress || 0))}%`}} /></div></Link>)}</div> : <p className="ui-description">لا توجد مشاريع نشطة مسندة لك حاليًا.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

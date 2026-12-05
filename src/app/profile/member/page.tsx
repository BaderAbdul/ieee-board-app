'use client';

import { useUsers, useTasks, useProjects, usePoints } from '@/lib/hooks';
import {  CheckSquare, Briefcase, Star, ArrowRight } from 'lucide-react';
import { useSearchParams, useRouter } from 'next/navigation';
import {  Suspense } from 'react';
import { isAssignedTo } from '@/lib/permissions';

function ProfileContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const router = useRouter();

  const { users, loading: isLoading } = useUsers();
  const { tasks } = useTasks();
  const { projects } = useProjects();
  const { points } = usePoints();

  const profile = users.find(u => u.id === id);

  if (isLoading) {
    return <div className="p-8 text-center text-slate-500 text-sm" dir="rtl">جاري التحميل...</div>;
  }

  if (!profile) {
    return (
      <div className="p-8 text-center space-y-4" dir="rtl">
        <h2 className="text-xl font-bold text-slate-800">العضو غير موجود</h2>
        <button onClick={() => router.back()} className="text-[#00629B] font-medium hover:underline text-sm">
          العودة للصفحة السابقة
        </button>
      </div>
    );
  }

  const userTasks = tasks.filter(t => isAssignedTo(t, profile.name));
  const userProjects = projects.filter(p => p.owner === profile.name || (p.owners && p.owners.includes(profile.name)));

  const userPoints = points.filter(p => p.userId === profile.id);

  // Calculate points by department
  const departmentBreakdown = userPoints.reduce((acc, p) => {
    const dept = p.departmentId || 'عام';
    acc[dept] = (acc[dept] || 0) + Number(p.amount);
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12" dir="rtl">

      <div className="flex items-center gap-2 mb-4">
        <button onClick={() => router.back()} className="p-2 bg-slate-100 rounded-full hover:bg-slate-200 transition-colors text-slate-600">
          <ArrowRight className="w-5 h-5" />
        </button>
        <span className="text-slate-500 font-medium text-sm">عودة</span>
      </div>

      {/* Profile Header */}
      <div className="bg-white rounded-2xl p-6 md:p-8 border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-blue-400 via-[#00629B] to-emerald-400"></div>

        <div className="text-center md:text-right">
          <h1 className="ui-title text-3xl font-bold text-slate-900 mb-1 flex items-center justify-center md:justify-start gap-3">
            {profile.displayName || profile.name}
          </h1>
          <p className="text-slate-500 mb-3">{profile.email}</p>
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
            <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-bold bg-blue-50 text-[#00629B]">
              {profile.position || 'عضو فريق'}
            </div>
            {(profile.areas && profile.areas.length > 0) ? (
              <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-bold bg-slate-100 text-slate-700">
                {profile.areas.join(' و ')}
              </div>
            ) : profile.area ? (
              <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-bold bg-slate-100 text-slate-700">
                {profile.area}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* User's Tasks */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <CheckSquare className="w-6 h-6 text-[#00629B]" />
            <h2 className="text-xl font-bold text-slate-800">المهام ({userTasks.length})</h2>
          </div>

          <div className="space-y-3">
            {userTasks.length > 0 ? userTasks.map(task => (
              <div key={task.id} className="block bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-semibold text-slate-800">{task.title}</h4>
                  {task.isArchived && <span className="shrink-0 mr-2 rounded bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">مؤرشفة</span>}
                </div>
                <div className="flex justify-between items-center text-xs mt-2">
                  <span className="text-slate-500 bg-slate-50 px-2 py-1 rounded">{task.projectId}</span>
                  <span className={`px-2 py-1 rounded font-medium ${
                    task.status === 'Done' ? 'bg-green-50 text-green-600' :
                    task.status === 'Doing' ? 'bg-blue-50 text-blue-600' :
                    'bg-slate-50 text-slate-600'
                  }`}>{task.status}</span>
                </div>
              </div>
            )) : (
              <div className="bg-slate-50 p-6 rounded-xl text-center text-slate-500 border border-dashed border-slate-200">
                لا توجد مهام مسندة حالياً.
              </div>
            )}
          </div>
        </div>

        {/* User's Projects */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Briefcase className="w-6 h-6 text-[#00629B]" />
            <h2 className="text-xl font-bold text-slate-800">المشاريع ({userProjects.length})</h2>
          </div>

          <div className="space-y-3">
            {userProjects.length > 0 ? userProjects.map(project => (
              <div key={project.id} className="block bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-semibold text-slate-800">{project.title}</h4>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3 mb-2">
                  <div
                    className="bg-[#00629B] h-1.5 rounded-full"
                    style={{ width: `${project.progress}%` }}
                  ></div>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 bg-slate-50 px-2 py-1 rounded">{project.goalId}</span>
                  <span className="text-slate-500 font-medium">{project.deadline}</span>
                </div>
              </div>
            )) : (
              <div className="bg-slate-50 p-6 rounded-xl text-center text-slate-500 border border-dashed border-slate-200">
                لا توجد مشاريع مسندة حالياً.
              </div>
            )}
          </div>
        </div>

        {/* User's Points Log */}
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Star className="w-6 h-6 text-amber-500" />
              <h2 className="text-xl font-bold text-slate-800">النقاط</h2>
            </div>
            <div className="text-xl font-black text-amber-600 bg-amber-50 px-3 py-1 rounded-lg">
              {userPoints.reduce((sum, p) => sum + Number(p.amount), 0)}
            </div>
          </div>

          {/* Department Breakdown */}
          {Object.keys(departmentBreakdown).length > 0 && (
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm mb-4">
              <h3 className="text-sm font-bold text-slate-700 mb-3 border-b border-slate-100 pb-2">رصيد النقاط حسب القسم</h3>
              <div className="space-y-2">
                {Object.entries(departmentBreakdown).map(([dept, pts]) => (
                  <div key={dept} className="flex justify-between items-center text-sm">
                    <span className="text-slate-600 font-medium">{dept}</span>
                    <span className="font-bold text-[#00629B] bg-blue-50 px-2 py-0.5 rounded">{pts}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Points History */}
          <h3 className="text-sm font-bold text-slate-700 mb-2 mt-6">سجل التقييمات</h3>
          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            {userPoints.length > 0 ? userPoints.map(point => (
              <div key={point.id} className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-2">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <span className={`font-bold text-sm px-2 py-0.5 rounded ${Number(point.amount) > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {Number(point.amount) > 0 ? '+' : ''}{point.amount}
                    </span>
                    <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {point.departmentId || 'عام'}
                    </span>
                  </div>
                  {point.createdAt && (
                    <span className="text-[10px] text-slate-400">
                      {new Date(point.createdAt?.seconds * 1000).toLocaleDateString('en-GB')}
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-800 leading-snug">{point.reason}</p>

                <div className="flex items-center justify-between mt-1 pt-2 border-t border-slate-50 text-[10px]">
                  <span className="text-slate-400">من: {point.awardedByName}</span>
                  {point.taskId && (
                    <span className="text-[#00629B] bg-blue-50 px-2 py-0.5 rounded flex items-center gap-1">
                      <CheckSquare className="w-3 h-3" /> مهمة
                    </span>
                  )}
                </div>
              </div>
            )) : (
              <div className="bg-slate-50 p-6 rounded-xl text-center text-slate-500 border border-dashed border-slate-200">
                لا يوجد سجل نقاط حتى الآن.
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

export default function PublicProfilePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500 text-sm" dir="rtl">جاري التحميل...</div>}>
      <ProfileContent />
    </Suspense>
  );
}

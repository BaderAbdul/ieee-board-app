'use client';

import { useAuth } from '@/context/AuthContext';
import { useTasks, useProjects, usePoints, useAnnouncements } from '@/lib/hooks';
import { LogOut, CheckSquare, Briefcase, Edit2, Check, X, Star } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { RecognitionCard } from '@/components/RecognitionCard';
import { matchesAnnouncementAudience } from '@/lib/announcements';
import { updateProfile as updateAuthProfile } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import toast from 'react-hot-toast';
import { isAssignedTo } from '@/lib/permissions';
import { taskLink, projectLink } from '@/lib/links';

export default function ProfilePage() {
  const { user, profile, logout } = useAuth();
  const { tasks } = useTasks();
  const { projects } = useProjects();
  const { announcements, loading: loadingRecognition, error: recognitionError } = useAnnouncements();
  const recognitions = announcements.filter(announcement => announcement.type === 'reward' && matchesAnnouncementAudience(announcement, profile));
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id.startsWith('recognition-')) document.getElementById(id)?.scrollIntoView({ block: 'start' });
  }, [announcements]);

  const userTasks = tasks.filter(t => isAssignedTo(t, profile?.name));
  const userProjects = projects.filter(p => !p.isArchived && isAssignedTo(p, profile?.name));

  const { points } = usePoints();
  const userPoints = points.filter(p => p.userId === profile?.id);

  // Calculate points by department
  const departmentBreakdown = userPoints.reduce((acc, p) => {
    const dept = p.departmentId || 'عام';
    acc[dept] = (acc[dept] || 0) + Number(p.amount);
    return acc;
  }, {} as Record<string, number>);

  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState(user?.displayName || profile?.name || '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveName = async () => {
    if (!newName.trim() || !user) return;
    setIsSaving(true);
    try {
      const finalName = newName.trim();
      await updateDoc(doc(db, 'users', user.uid), { displayName: finalName });
      await updateAuthProfile(user, { displayName: finalName });
      toast.success('تم تحديث اسم العرض بنجاح');
      setIsEditingName(false);
    } catch (error) {
      console.error(error);
      toast.error('حدث خطأ أثناء تحديث الاسم');
    }
    setIsSaving(false);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12" dir="rtl">
      {/* Profile Header */}
      <div className="ui-surface p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#00629B]"></div>

        <div className="text-center md:text-right">
          {isEditingName ? (
            <div className="flex items-center gap-2 mb-2">
              <input
                type="text" aria-label="اسم العرض"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="min-w-0 w-full text-xl sm:text-2xl font-bold text-slate-900 border-b-2 border-[#00629B] focus:outline-none bg-slate-50 px-2 py-1 rounded"
                autoFocus
              />
              <button aria-label="حفظ اسم العرض" onClick={handleSaveName} disabled={isSaving} className="min-w-[44px] min-h-[44px] flex items-center justify-center p-1.5 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors">
                <Check className="w-5 h-5" />
              </button>
              <button aria-label="إلغاء تعديل الاسم" onClick={() => { setIsEditingName(false); setNewName(user?.displayName || profile?.name || ''); }} disabled={isSaving} className="min-w-[44px] min-h-[44px] flex items-center justify-center p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <h1 className="ui-title mb-1 flex items-center justify-center md:justify-start gap-3">
              {user?.displayName || profile?.name || 'User'}
              <button aria-label="تعديل اسم العرض" onClick={() => setIsEditingName(true)} className="text-slate-400 hover:text-[#00629B] transition-colors p-1 min-w-[44px] min-h-[44px] flex items-center justify-center">
                <Edit2 className="w-4 h-4" />
              </button>
            </h1>
          )}
          <p className="text-slate-500 mb-3">{user?.email}</p>
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
            <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-bold bg-blue-50 text-[#00629B]">
              {profile?.position || 'عضو فريق'}
            </div>
            {(profile?.areas && profile.areas.length > 0) ? (
              <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-bold bg-slate-100 text-slate-700">
                {profile.areas.join(' و ')}
              </div>
            ) : profile?.area ? (
              <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-bold bg-slate-100 text-slate-700">
                {profile.area}
              </div>
            ) : null}
          </div>
        </div>

        <button
          onClick={logout}
          className="flex items-center gap-2 px-6 py-3 bg-red-50 text-red-600 font-bold rounded-xl hover:bg-red-100 transition-colors shadow-sm mt-4 md:mt-0"
        >
          <LogOut className="w-5 h-5" />
          تسجيل الخروج
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* User's Tasks */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <CheckSquare className="w-6 h-6 text-[#00629B]" />
            <h2 className="text-xl font-bold text-slate-800">مهامي ({userTasks.length})</h2>
          </div>

          <div className="space-y-3">
            {userTasks.length > 0 ? userTasks.map(task => (
              <Link href={taskLink(task.id)} key={task.id} className="block bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow group">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-semibold text-slate-800 group-hover:text-[#00629B] transition-colors">{task.title}</h4>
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
              </Link>
            )) : (
              <div className="bg-slate-50 p-6 rounded-xl text-center text-slate-500 border border-dashed border-slate-200">
                لا توجد مهام مسندة إليك حالياً.
              </div>
            )}
          </div>
        </div>

        {/* User's Projects */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Briefcase className="w-6 h-6 text-[#00629B]" />
            <h2 className="text-xl font-bold text-slate-800">مشاريعي ({userProjects.length})</h2>
          </div>

          <div className="space-y-3">
            {userProjects.length > 0 ? userProjects.map(project => (
              <Link href={projectLink(project.id)} key={project.id} className="block bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow group">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-semibold text-slate-800 group-hover:text-[#00629B] transition-colors">{project.title}</h4>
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
              </Link>
            )) : (
              <div className="bg-slate-50 p-6 rounded-xl text-center text-slate-500 border border-dashed border-slate-200">
                لا توجد مشاريع مسندة إليك حالياً.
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
      <section className="space-y-4" aria-labelledby="recognition-title">
        <h2 id="recognition-title" className="ui-section-title">رسائل الشكر والشهادات ({recognitions.length})</h2>
        <p className="ui-description">عطاؤك محفوظ هنا. تجد شهاداتك ورسائل التقدير حتى بعد انتهاء عرضها في الرئيسية.</p>
        {recognitionError ? <p role="alert" className="text-red-600">{recognitionError}</p> : loadingRecognition ? <p role="status" className="ui-description">جاري تحميل رسائل التقدير…</p> : recognitions.length ? <div className="grid gap-4 lg:grid-cols-2">{recognitions.map(announcement => <RecognitionCard key={announcement.id} announcement={announcement} member={profile} />)}</div> : <div className="ui-surface p-6 text-center text-sm text-slate-500">ستظهر هنا رسائل الشكر والشهادات التي تصلك من الفريق.</div>}
      </section>

    </div>
  );
}

'use client';

import { useAuth } from '@/context/AuthContext';
import { useTasks, useProjects } from '@/lib/hooks';
import { LogOut, UserCircle, CheckSquare, Briefcase } from 'lucide-react';
import Link from 'next/link';

export default function ProfilePage() {
  const { user, profile, logout } = useAuth();
  const { tasks } = useTasks();
  const { projects } = useProjects();

  const userTasks = tasks.filter(t => t.owner === user?.displayName);
  const userProjects = projects.filter(p => p.owner === user?.displayName);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto" dir="rtl">
      <div className="glass-card p-8 flex flex-col md:flex-row items-center gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-full blur-3xl -z-10 translate-x-1/3 -translate-y-1/3 pointer-events-none"></div>
        
        <div className="w-24 h-24 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center shrink-0 border-4 border-white shadow-lg">
          {user?.photoURL ? (
            <img src={user.photoURL} alt="Avatar" className="w-full h-full object-cover" />
          ) : (
            <UserCircle className="w-12 h-12 text-slate-400" />
          )}
        </div>
        
        <div className="text-center md:text-right flex-1">
          <h1 className="text-3xl font-bold text-slate-900 mb-1">{user?.displayName || 'User'}</h1>
          <p className="text-slate-500 mb-3">{user?.email}</p>
          <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-50 text-[#00629B]">
            {profile?.position || 'عضو فريق'}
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* User's Tasks */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <CheckSquare className="w-6 h-6 text-[#00629B]" />
            <h2 className="text-xl font-bold text-slate-800">مهامي ({userTasks.length})</h2>
          </div>
          
          <div className="space-y-3">
            {userTasks.length > 0 ? userTasks.map(task => (
              <Link href="/tasks" key={task.id} className="block bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow group">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-semibold text-slate-800 group-hover:text-[#00629B] transition-colors">{task.title}</h4>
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
              <Link href="/projects" key={project.id} className="block bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow group">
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
      </div>
    </div>
  );
}

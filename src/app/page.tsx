'use client';

import { Target, Briefcase, CheckCircle2, AlertCircle, Users } from 'lucide-react';
import { clsx } from 'clsx';
import { useGoals, useProjects, useTasks, useUsers } from '@/lib/hooks';
import { useAuth } from '@/context/AuthContext';

const StatusIndicator = ({ status }: { status: string }) => {
  if (status === 'green') return <div className="w-3 h-3 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]"></div>;
  if (status === 'yellow') return <div className="w-3 h-3 rounded-full bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]"></div>;
  return <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]"></div>;
};

export default function CommandCenter() {
  const { user } = useAuth();
  const { goals } = useGoals();
  const { projects } = useProjects();
  const { tasks } = useTasks();
  const { users } = useUsers();

  const completedTasks = tasks.filter(t => t.status === 'Done').length;
  const taskProgress = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;
  const blockedTasks = tasks.filter(t => t.status === 'Blocked').length;
  const atRiskProjects = projects.filter(p => p.status === 'red' || p.status === 'yellow').length;
  const totalAtRisk = blockedTasks + atRiskProjects;

  return (
    <div className="space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header & Vision */}
      <div className="glass-card p-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">
          أهلاً، <span dir="ltr">{user?.displayName?.split(' ')[0] || 'أيها القائد'}</span>!
        </h1>
        <p className="text-slate-500 mb-6">Overview of IEEE Qassim Founding Board progress.</p>
        
        <div className="bg-blue-50/50 border border-blue-100 p-5 rounded-xl">
          <p className="text-xs font-bold text-[#00629B] tracking-wider mb-2 uppercase">Our Vision</p>
          <p className="text-lg text-slate-700 leading-relaxed font-medium" dir="rtl">
            بناء مجتمع هندسي طلابي قوي يقوده الطلاب، يطوّر مهاراتهم، يربطهم بالفرص، ويصنع أثرًا حقيقيًا.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Goals & Projects */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Current Status Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="glass-card p-5 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-slate-500 mb-2">
                <Target className="w-4 h-4" />
                <span className="text-sm font-medium">Goals</span>
              </div>
              <div className="text-3xl font-bold text-slate-900">{goals.length}</div>
            </div>
            
            <div className="glass-card p-5 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-slate-500 mb-2">
                <Briefcase className="w-4 h-4" />
                <span className="text-sm font-medium">Projects</span>
              </div>
              <div className="text-3xl font-bold text-slate-900">{projects.length}</div>
            </div>
            
            <div className="glass-card p-5 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-slate-500 mb-2">
                <CheckCircle2 className="w-4 h-4" />
                <span className="text-sm font-medium">Tasks</span>
              </div>
              <div className="text-3xl font-bold text-slate-900">{taskProgress}%</div>
            </div>
            
            <div className={clsx(
              "glass-card p-5 flex flex-col justify-center border",
              totalAtRisk > 0 ? "bg-red-50/30 border-red-100" : "bg-emerald-50/30 border-emerald-100"
            )}>
              <div className={clsx(
                "flex items-center gap-2 mb-2 text-sm font-medium",
                totalAtRisk > 0 ? "text-red-500" : "text-emerald-500"
              )}>
                <AlertCircle className="w-4 h-4" />
                <span>At Risk</span>
              </div>
              <div className={clsx(
                "text-3xl font-bold",
                totalAtRisk > 0 ? "text-red-600" : "text-emerald-600"
              )}>
                {totalAtRisk}
              </div>
            </div>
          </div>

          {/* This Quarter Goals */}
          <div className="glass-card p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 text-[#00629B]" />
              This Quarter
            </h2>
            <div className="space-y-3">
              {goals.map((goal, index) => (
                <div key={goal.id} className="flex gap-4 p-4 rounded-xl border border-slate-100 bg-white/50 hover:bg-white transition-colors">
                  <div className="text-2xl font-bold text-slate-200">{(index + 1).toString().padStart(2, '0')}</div>
                  <div>
                    <h3 className="font-semibold text-slate-800">{goal.title}</h3>
                    <p className="text-sm text-slate-500 mt-1" dir="rtl">{goal.why}</p>
                  </div>
                </div>
              ))}
              {goals.length === 0 && (
                <div className="text-center text-slate-500 py-4" dir="rtl">
                  لا يوجد أهداف حالياً. ابدأ بإضافة هدف!
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Right Column: Team Pulse */}
        <div className="space-y-8">
          <div className="glass-card p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-[#00629B]" />
              Team Pulse
            </h2>
            
            <div className="space-y-3">
              {users.map((member) => (
                <div key={member.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors">
                  <div>
                    <p className="font-semibold text-sm text-slate-800">{member.name}</p>
                    <p className="text-xs text-slate-500">{member.position} · {member.focus || member.area}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusIndicator status={member.status || 'green'} />
                  </div>
                </div>
              ))}
              {users.length === 0 && (
                <div className="text-center text-slate-400 text-xs py-4" dir="rtl">جاري تحميل الفريق...</div>
              )}
            </div>
            
            <div className="mt-6 pt-4 border-t border-slate-100 flex gap-4 text-xs text-slate-500 justify-center">
              <div className="flex items-center gap-1"><StatusIndicator status="green" /> On Track</div>
              <div className="flex items-center gap-1"><StatusIndicator status="yellow" /> Attention</div>
              <div className="flex items-center gap-1"><StatusIndicator status="red" /> Help</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

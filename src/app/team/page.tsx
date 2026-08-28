'use client';

import { Users, Target, Briefcase, HelpCircle } from 'lucide-react';
import { useUsers, useCheckins, useGoals, useProjects } from '@/lib/hooks';

export default function TeamPage() {
  const { users } = useUsers();
  const { checkins } = useCheckins();
  const { goals } = useGoals();
  const { projects } = useProjects();

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
          <Users className="w-8 h-8 text-[#00629B]" />
          Team
        </h1>
        <p className="text-slate-500" dir="rtl">نظرة عامة على قادة الفريق، مسؤولياتهم، واحتياجاتهم الحالية.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {users.map((member) => {
          const userCheckin = checkins.find(c => c.userEmail === member.email);
          const userGoal = goals.find(g => g.owner === member.name);
          const userProject = projects.find(p => p.owner === member.name);

          return (
            <div key={member.id} className="glass-card p-6 flex flex-col group hover:shadow-md transition-shadow">
              <div className="flex items-center gap-4 mb-4 pb-4 border-b border-slate-100">
                <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-[#00629B] font-bold text-lg border border-blue-100 group-hover:bg-[#00629B] group-hover:text-white transition-colors">
                  {member.position.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{member.position}</h3>
                  <p className="text-sm text-slate-500">{member.name}</p>
                </div>
              </div>
              
              <div className="space-y-4 flex-1 text-sm">
                <div>
                  <p className="text-xs font-bold text-[#00629B] uppercase tracking-wider mb-1">Ownership</p>
                  <p className="text-slate-700 font-medium">{member.area || 'General'}</p>
                </div>
                
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Target className="w-3 h-3" /> Current Goal
                  </p>
                  <p className="text-slate-600 line-clamp-2" dir="rtl">
                    {userGoal ? userGoal.title : 'لا يوجد أهداف حالياً'}
                  </p>
                </div>
                
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Briefcase className="w-3 h-3" /> Current Project
                  </p>
                  <p className="text-slate-600 line-clamp-1" dir="rtl">
                    {userProject ? userProject.title : 'لا يوجد مشاريع حالياً'}
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100">
                <p className="text-xs font-bold text-yellow-600 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <HelpCircle className="w-3.5 h-3.5" /> What I Need
                </p>
                <div className="bg-yellow-50/50 p-3 rounded-lg border border-yellow-100/50 text-sm text-slate-700" dir="rtl">
                  {userCheckin?.needs || 'لا شيء حالياً'}
                </div>
              </div>
            </div>
          );
        })}
        {users.length === 0 && (
          <div className="col-span-full py-16 flex flex-col items-center justify-center">
            <div className="w-12 h-12 border-4 border-blue-100 rounded-full mb-4 relative">
              <div className="w-12 h-12 border-4 border-[#00629B] rounded-full border-t-transparent animate-spin absolute -top-1 -left-1"></div>
            </div>
            <p className="text-slate-500 font-bold" dir="rtl">جاري تحميل أعضاء الفريق...</p>
          </div>
        )}
      </div>
    </div>
  );
}

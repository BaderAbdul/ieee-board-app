'use client';

import type { UserProfile } from '@/lib/hooks';

import { useState } from 'react';
import { Users, Target, Briefcase, HelpCircle, ChevronDown, ChevronUp, Star, CheckSquare } from 'lucide-react';
import { useUsers, useCheckins, useGoals, useProjects, useDepartments, useTasks, usePoints } from '@/lib/hooks';
import clsx from 'clsx';
import Link from 'next/link';

export default function TeamPage() {
  const { users } = useUsers();
  const { checkins } = useCheckins();
  const { goals } = useGoals();
  const { projects } = useProjects();
  const { departments } = useDepartments();
  const { tasks } = useTasks();
  const { points } = usePoints();

  const [expandedDept, setExpandedDept] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'specialized' | 'administrative'>('administrative');

  const toggleDept = (deptName: string) => {
    setExpandedDept(prev => prev === deptName ? null : deptName);
  };

  const groupedByDept: Record<string, typeof users> = {};
  users.forEach(member => {
    const userAreas = (member.areas && member.areas.length > 0) ? member.areas : (member.area ? [member.area] : ['عام (General)']);

    userAreas.forEach((dept) => {
      if (dept === 'قيد الانتظار' || dept === 'Pending Approval') return; // Skip pending approval from org chart

      if (!groupedByDept[dept]) groupedByDept[dept] = [];
      // Prevent duplicates if user has the same area twice
      if (!groupedByDept[dept].find(u => u.id === member.id)) {
        groupedByDept[dept].push(member);
      }
    });
  });

  Object.keys(groupedByDept).forEach(dept => {
    groupedByDept[dept].sort((a, b) => {
      const roleWeight = (r: string) => r === 'admin' ? 0 : (r === 'manager' ? 1 : (r === 'member' ? 2 : 3));
      return roleWeight(a.role || 'user') - roleWeight(b.role || 'user');
    });
  });

  const renderMemberCard = (member: UserProfile) => {
    const userCheckin = checkins.find(c => c.userEmail === member.email);
    const userGoal = goals.find(g => g.owner === member.name);
    const userProject = projects.find(p => p.owner === member.name);
    const userAreas = (member.areas && member.areas.length > 0) ? member.areas : (member.area ? [member.area] : []);
    const displayAreas = userAreas.filter((a: string) => a !== 'General' && a !== 'عام');

    return (
      <Link href={`/profile/member?id=${member.id}`} key={member.id} className="glass-card p-5 md:p-6 flex flex-col group hover:border-slate-300 transition-colors bg-white relative cursor-pointer hover:border-[#00629B] border border-transparent">
        {/* Badge for role */}
        {member.role === 'manager' && (
          <div className="absolute top-0 right-4 bg-[#00629B] text-white text-xs font-bold px-3 py-1 rounded-b-lg shadow-sm z-10 flex items-center gap-1">
            قائد
          </div>
        )}
        {member.role === 'admin' && (
          <div className="absolute top-0 right-4 bg-red-600 text-white text-xs font-bold px-3 py-1 rounded-b-lg shadow-sm z-10 flex items-center gap-1">
            مدير نظام
          </div>
        )}
        <div className="flex items-center gap-4 mb-4 pb-4 border-b border-slate-100 mt-2">
          <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-[#00629B] font-bold text-lg border-2 border-slate-50 shadow-sm group-hover:bg-[#00629B] group-hover:text-white transition-colors shrink-0">
            {member.name ? member.name.substring(0, 2).toUpperCase() : 'NA'}
          </div>
          <div className="flex flex-col items-start flex-1 min-w-0">
            <h3 className="font-bold text-slate-900 leading-tight mb-0.5 truncate w-full">{member.displayName || member.name}</h3>
            <p className="text-xs text-slate-500 mb-1.5 truncate w-full">{member.position || 'عضو فريق'}</p>

            {displayAreas.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-0.5">
                {displayAreas.map((areaName: string) => {
                  const userDept = departments.find(d => d.name === areaName);
                  return (
                    <span
                      key={areaName}
                      className="w-auto max-w-full inline-flex text-xs font-bold px-2 py-0.5 rounded-md truncate"
                      style={{
                        backgroundColor: userDept?.color === 'blue' ? 'var(--department-blue-bg, #dbeafe)' : userDept?.color === 'green' ? 'var(--department-green-bg, #dcfce7)' : userDept?.color === 'orange' ? 'var(--department-orange-bg, #ffedd5)' : userDept?.color === 'red' ? 'var(--department-red-bg, #fee2e2)' : userDept?.color === 'pink' ? 'var(--department-pink-bg, #fce7f3)' : userDept?.color === 'teal' ? 'var(--department-teal-bg, #ccfbf1)' : 'var(--department-purple-bg, #f3e8ff)',
                        color: userDept?.color === 'blue' ? 'var(--department-blue-text, #1e40af)' : userDept?.color === 'green' ? 'var(--department-green-text, #166534)' : userDept?.color === 'orange' ? 'var(--department-orange-text, #9a3412)' : userDept?.color === 'red' ? 'var(--department-red-text, #991b1b)' : userDept?.color === 'pink' ? 'var(--department-pink-text, #9d174d)' : userDept?.color === 'teal' ? 'var(--department-teal-text, #115e59)' : 'var(--department-purple-text, #6b21a8)'
                      }}
                    >
                      {areaName}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
          {/* Member Points */}
          {member.role === 'member' && (
            <div className="flex flex-col items-center justify-center bg-amber-50 rounded-lg p-2 border border-amber-100 shrink-0">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500 mb-1" />
              <span className="text-xs font-bold text-amber-700">
                {points.filter(p => p.userId === member.id).reduce((sum, p) => sum + Number(p.amount), 0)}
              </span>
            </div>
          )}
        </div>

        <div className="space-y-4 flex-1 text-sm">
          {/* Assigned Tasks */}
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <CheckSquare className="w-3.5 h-3.5" /> المهام المسندة
            </p>
            <p className="text-slate-600 line-clamp-1 font-medium">
              {(() => {
                const userTasks = tasks.filter(t => (t.owners && t.owners.includes(member.name)) || t.owner === member.name);
                const activeTasks = userTasks.filter(t => t.status !== 'Done');
                return activeTasks.length > 0 ? `${activeTasks.length} مهمة غير مكتملة` : 'لا يوجد مهام قيد التنفيذ';
              })()}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5" /> الهدف الحالي
            </p>
            <p className="text-slate-600 line-clamp-2">
              {userGoal ? userGoal.title : 'لا يوجد أهداف حالياً'}
            </p>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5" /> المشروع الحالي
            </p>
            <p className="text-slate-600 line-clamp-1">
              {userProject ? userProject.title : 'لا يوجد مشاريع حالياً'}
            </p>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100">
          <p className="text-xs font-bold text-yellow-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5" /> احتياجاتي
          </p>
          <div className="bg-yellow-50/50 p-3 rounded-lg border border-yellow-100/50 text-xs md:text-sm text-slate-700">
            {userCheckin?.needs || 'لا شيء حالياً'}
          </div>
        </div>
      </Link>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12" dir="rtl">
      <div className="ui-page-header">
        <div><h1 className="ui-title text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
          <Users className="w-8 h-8 text-[#00629B]" />
          الفريق
        </h1>
        <p className="ui-description">نظرة عامة على قادة الفريق، مسؤولياتهم، واحتياجاتهم الحالية.</p></div>
      </div>

      <div className="flex bg-slate-100 p-1 rounded-xl overflow-x-auto">
        <button
          onClick={() => setActiveTab('administrative')}
          className={clsx("flex-1 py-2.5 px-4 rounded-lg text-sm font-bold whitespace-nowrap transition-colors", activeTab === 'administrative' ? "bg-white text-[#00629B] shadow-sm" : "text-slate-500 hover:text-slate-700")}
        >
          الأقسام الإدارية
        </button>
        <button
          onClick={() => setActiveTab('specialized')}
          className={clsx("flex-1 py-2.5 px-4 rounded-lg text-sm font-bold whitespace-nowrap transition-colors", activeTab === 'specialized' ? "bg-white text-[#00629B] shadow-sm" : "text-slate-500 hover:text-slate-700")}
        >
          الأقسام التخصصية
        </button>
      </div>

      <div className="space-y-6">
        {Object.entries(groupedByDept).sort(([deptNameA, usersA], [deptNameB, usersB]) => {
          const isTopA = deptNameA.includes('رئاس') || deptNameA.includes('إدارة عليا') || usersA.some(u => u.position?.includes('رئيس') || u.position?.includes('نائب'));
          const isTopB = deptNameB.includes('رئاس') || deptNameB.includes('إدارة عليا') || usersB.some(u => u.position?.includes('رئيس') || u.position?.includes('نائب'));
          if (isTopA && !isTopB) return -1;
          if (!isTopA && isTopB) return 1;
          return 0;
        }).map(([deptName, deptUsers]) => {
          const dept = departments.find(d => d.name === deptName);
          const isTop = deptName.includes('رئاس') || deptName.includes('إدارة عليا') || deptUsers.some(u => u.position?.includes('رئيس') || u.position?.includes('نائب'));

          // Filter by active tab
          if (activeTab === 'administrative') {
            const isAdministrative = dept?.type === 'administrative' || isTop;
            if (!isAdministrative && !(deptName.includes('إدار') && !deptName.includes('عليا'))) return null;
          } else if (activeTab === 'specialized') {
            const isSpecialized = dept?.type === 'specialized' || (!dept?.type && !deptName.includes('إدار') && !deptName.includes('رئاس') && !isTop);
            if (!isSpecialized) return null;
          }

          const isExpanded = expandedDept === deptName;
          const leaders = deptUsers.filter(u => u.role === 'manager' || u.role === 'admin');
          const members = deptUsers.filter(u => u.role !== 'manager' && u.role !== 'admin');

          return (
            <div key={deptName} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition-all duration-300">
              {/* Header / Clickable Area */}
              <div
                onClick={() => toggleDept(deptName)}
                className="p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div
                    className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0 text-xl font-bold shadow-inner"
                    style={{
                      backgroundColor: dept?.color === 'blue' ? 'var(--department-blue-bg, #eff6ff)' : dept?.color === 'green' ? 'var(--department-green-bg, #f0fdf4)' : dept?.color === 'orange' ? 'var(--department-orange-bg, #fff7ed)' : dept?.color === 'red' ? 'var(--department-red-bg, #fef2f2)' : dept?.color === 'pink' ? 'var(--department-pink-bg, #fdf2f8)' : dept?.color === 'teal' ? 'var(--department-teal-bg, #f0fdfa)' : 'var(--department-purple-bg, #faf5ff)',
                      color: dept?.color === 'blue' ? 'var(--department-blue-text, #1e40af)' : dept?.color === 'green' ? 'var(--department-green-text, #166534)' : dept?.color === 'orange' ? 'var(--department-orange-text, #9a3412)' : dept?.color === 'red' ? 'var(--department-red-text, #991b1b)' : dept?.color === 'pink' ? 'var(--department-pink-text, #9d174d)' : dept?.color === 'teal' ? 'var(--department-teal-text, #115e59)' : 'var(--department-purple-text, #6b21a8)'
                    }}
                  >
                    {deptName.substring(0, 1)}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-800 mb-1">{deptName}</h2>
                    <p className="text-sm text-slate-500 font-medium">
                      {deptUsers.length} {deptUsers.length === 1 ? 'عضو' : 'أعضاء'}
                      {leaders.length > 0 && ` • بقيادة ${leaders.map(l => l.name?.split(' ')[0]).join(' و ')}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end md:self-center">
                  <div className="flex -space-x-2 space-x-reverse overflow-hidden" dir="rtl">
                    {deptUsers.slice(0, 5).map((u, idx) => (
                      <div key={idx} className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-xs font-bold text-[#00629B] border-2 border-slate-100 shrink-0 shadow-sm relative z-10" title={u.name}>
                        {u.name?.substring(0, 2).toUpperCase()}
                      </div>
                    ))}
                    {deptUsers.length > 5 && (
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-600 border-2 border-white shrink-0 shadow-sm relative z-10">
                        +{deptUsers.length - 5}
                      </div>
                    )}
                  </div>
                  <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                    {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </div>
                </div>
              </div>

              {/* Expanded Content */}
              {isExpanded && (
                <div className="p-5 md:p-6 border-t border-slate-100 bg-slate-50/50 animate-in slide-in-from-top-2 duration-300">
                  {leaders.length > 0 && (
                    <div className="mb-8">
                      <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">قيادة القسم</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {leaders.map(renderMemberCard)}
                      </div>
                    </div>
                  )}

                  {members.length > 0 && (
                    <div>
                      <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">أعضاء القسم</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {members.map(renderMemberCard)}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {users.length === 0 && (
        <div className="py-16 flex flex-col items-center justify-center">
          <div className="w-12 h-12 border-4 border-blue-100 rounded-full mb-4 relative">
            <div className="w-12 h-12 border-4 border-[#00629B] rounded-full border-t-transparent animate-spin absolute -top-1 -right-1"></div>
          </div>
          <p className="text-slate-500 font-bold">جاري تحميل أعضاء الفريق...</p>
        </div>
      )}
    </div>
  );
}

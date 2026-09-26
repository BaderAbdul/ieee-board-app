'use client';

import { Target, Briefcase, CheckCircle2, AlertCircle, Users, Megaphone, Gift, Star, Trophy, Sparkles, PartyPopper, Calendar as CalendarIcon, ArrowRight } from 'lucide-react';
import { clsx } from 'clsx';
import Confetti from 'react-confetti';
import { useWindowSize } from 'react-use';
import { useGoals, useProjects, useTasks, useUsers, useAnnouncements, usePoints } from '@/lib/hooks';
import { useAuth } from '@/context/AuthContext';
import { PendingApproval } from '@/components/PendingApproval';
import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import Link from 'next/link';

const StatusIndicator = ({ status }: { status: string }) => {
  if (status === 'green') return <div className="w-3 h-3 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]"></div>;
  if (status === 'yellow') return <div className="w-3 h-3 rounded-full bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]"></div>;
  return <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]"></div>;
};

const DynamicIcon = ({ name, className }: { name: string, className?: string }) => {
  switch (name) {
    case 'Gift': return <Gift className={className} />;
    case 'Trophy': return <Trophy className={className} />;
    case 'Star': return <Star className={className} />;
    case 'Megaphone': return <Megaphone className={className} />;
    case 'Sparkles': return <Sparkles className={className} />;
    case 'PartyPopper': return <PartyPopper className={className} />;
    default: return <Megaphone className={className} />;
  }
};

export default function CommandCenter() {
  const { width, height } = useWindowSize();
  const { user, profile } = useAuth();
  const { goals } = useGoals();
  const { projects } = useProjects();
  const { tasks } = useTasks();
  const { users } = useUsers();
  const { announcements } = useAnnouncements();
  const { points } = usePoints();

  const [upcomingEvents, setUpcomingEvents] = useState<any[]>([]);
  const [selectedLeaderboardDept, setSelectedLeaderboardDept] = useState<string>('');

  // Extract unique departments from points
  const leaderboardDepartments = Array.from(new Set(points.map(p => p.departmentId || 'عام'))).filter(Boolean).sort();
  
  useEffect(() => {
    if (!selectedLeaderboardDept && leaderboardDepartments.length > 0) {
      // Default to user's area if available, else first department
      const userArea = profile?.areas?.[0] || profile?.area || '';
      if (userArea && leaderboardDepartments.includes(userArea)) {
        setSelectedLeaderboardDept(userArea);
      } else {
        setSelectedLeaderboardDept(leaderboardDepartments[0]);
      }
    }
  }, [leaderboardDepartments, selectedLeaderboardDept, profile]);

  // Calculate leaderboard for selected department
  const leaderboardData = users.map(u => {
    const userPts = points
      .filter(p => p.userId === u.id && (p.departmentId || 'عام') === selectedLeaderboardDept)
      .reduce((sum, p) => sum + Number(p.amount), 0);
    return { ...u, points: userPts };
  }).filter(u => u.points > 0).sort((a, b) => b.points - a.points);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const calRes = await fetch('/api/calendar?timeMin=' + new Date().toISOString());
        if (calRes.ok) {
          const data = await calRes.json();
          setUpcomingEvents(data.events.slice(0, 3));
        }
      } catch (e) {
        console.error("Failed to fetch events", e);
      }
    };
    fetchEvents();
  }, []);

  const activeAnnouncements = announcements.filter(a => 
    a.isActive && (
      (!a.targetUser && (!a.targetUsers || a.targetUsers.length === 0)) || 
      a.targetUser === user?.displayName || 
      a.targetUser === profile?.name ||
      (a.targetUsers && (a.targetUsers.includes(user?.displayName || '') || a.targetUsers.includes(profile?.name || '')))
    )
  );
  const myPoints = points.filter(p => p.userId === profile?.id).reduce((sum, p) => sum + Number(p.amount), 0);

  if (profile?.role === 'user') {
    return <PendingApproval />;
  }

  const completedTasks = tasks.filter(t => t.status === 'Done').length;
  const taskProgress = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;
  const blockedTasks = tasks.filter(t => t.status === 'Blocked').length;
  const atRiskProjects = projects.filter(p => p.status === 'red' || p.status === 'yellow').length;
  const totalAtRisk = blockedTasks + atRiskProjects;

  return (
    <div className="space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header & Vision */}
      <div className="glass-card p-8">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
          <div className="flex-1" dir="rtl">
            <h1 className="text-3xl font-bold text-slate-900 mb-2">
              أهلاً، <span dir="ltr">{user?.displayName?.split(' ')[0] || 'أيها القائد'}</span>!
            </h1>
            {profile?.areas && profile.areas.length > 0 ? (
              <p className="text-sm font-bold text-[#00629B] mb-2">{profile.areas.join(' و ')}</p>
            ) : profile?.area ? (
              <p className="text-sm font-bold text-[#00629B] mb-2">{profile.area}</p>
            ) : null}
            <p className="text-slate-500 text-sm" dir="ltr">Overview of IEEE Qassim Founding Board progress.</p>
          </div>
          {profile?.role === 'member' && (
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/50 rounded-xl px-3 py-2 flex items-center gap-2.5 shadow-sm shrink-0 self-start">
              <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center shrink-0">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              </div>
              <div dir="rtl">
                <p className="text-[9px] text-amber-700/80 font-bold tracking-wider mb-0.5">نقاط التقييم</p>
                <p className="text-lg font-black text-amber-600 leading-none">{myPoints}</p>
              </div>
            </div>
          )}
        </div>
        
        <div className="bg-blue-50/50 border border-blue-100 p-5 rounded-xl">
          <p className="text-xs font-bold text-[#00629B] tracking-wider mb-2 uppercase">Our Vision</p>
          <p className="text-lg text-slate-700 leading-relaxed font-medium" dir="rtl">
            بناء مجتمع هندسي طلابي قوي يقوده الطلاب، يطوّر مهاراتهم، يربطهم بالفرص، ويصنع أثرًا حقيقيًا.
          </p>
        </div>
      </div>

      {/* Gamification / Announcements Banner */}
      {activeAnnouncements.length > 0 && (
        <div className="space-y-3" dir="rtl">
          {activeAnnouncements.some(a => a.withConfetti) && (
            <Confetti
              width={width}
              height={height}
              recycle={false}
              numberOfPieces={500}
              gravity={0.2}
              style={{ position: 'fixed', top: 0, left: 0, zIndex: 100 }}
            />
          )}
          {activeAnnouncements.map(announcement => (
            <div 
              key={announcement.id} 
              className={clsx(
                "p-4 rounded-xl flex items-start gap-4 shadow-sm animate-in zoom-in-95 duration-500 bg-gradient-to-r",
                announcement.gradient || (
                  announcement.type === 'reward' ? 'from-yellow-50 to-amber-50 border border-yellow-200' :
                  announcement.type === 'welcome' ? 'from-emerald-50 to-green-50 border border-emerald-200' :
                  'from-blue-50 to-indigo-50 border border-blue-200'
                )
              )}
            >
              <div className="p-3 bg-white/50 backdrop-blur-sm rounded-full shrink-0 shadow-sm mix-blend-multiply">
                <DynamicIcon name={announcement.icon || (announcement.type === 'reward' ? 'Gift' : 'Megaphone')} className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-lg mb-1 mix-blend-color-burn">
                  {announcement.title}
                </h3>
                <p className="text-slate-800/80 font-medium leading-relaxed text-sm">{announcement.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Grid: Metrics Row */}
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

      {/* Main Grid: 3 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: This Quarter Goals */}
        <div className="glass-card p-6 h-full flex flex-col">
          <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Target className="w-5 h-5 text-[#00629B]" />
            This Quarter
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

        {/* Middle Column: Upcoming Calendar */}
        <div className="glass-card p-6 h-full flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-[#00629B]" />
              Upcoming
            </h2>
            <Link href="/calendar" className="text-[#00629B] text-xs font-semibold hover:underline flex items-center gap-1">
              View All <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-3 flex-1">
            {upcomingEvents.map((event, index) => {
              const startDate = new Date(event.start);
              const isEventActive = new Date() >= startDate && new Date() <= new Date(event.end || startDate);
              
              return (
                <div key={event.id} className="flex gap-3 p-3 rounded-xl border border-slate-100 bg-white/50 hover:bg-white transition-colors">
                  <div className={clsx(
                    "w-14 rounded-lg flex flex-col items-center justify-center shrink-0 border",
                    isEventActive ? "bg-green-50 border-green-200 text-green-700" : "bg-blue-50 border-blue-100 text-[#00629B]"
                  )}>
                    <span className="text-xs font-bold uppercase">{format(startDate, 'MMM')}</span>
                    <span className="text-xl font-black leading-none my-0.5">{format(startDate, 'd')}</span>
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <h3 className="font-bold text-slate-800 text-sm truncate" dir="rtl">{event.title}</h3>
                    <p className="text-[10px] text-slate-500 mt-0.5 truncate">
                      {event.allDay ? 'All Day' : format(startDate, 'h:mm a')} {event.location ? `· ${event.location}` : ''}
                    </p>
                  </div>
                </div>
              );
            })}
            {upcomingEvents.length === 0 && (
              <div className="text-center text-slate-500 py-4 text-sm flex-1 flex items-center justify-center h-full">
                لا يوجد فعاليات قادمة.
              </div>
            )}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-start gap-2 text-slate-500 bg-slate-50 rounded-lg p-2">
            <div className="w-4 h-4 rounded-full border border-slate-300 flex items-center justify-center shrink-0 mt-0.5"><span className="text-[10px]">i</span></div>
            <p className="text-[10px] leading-tight text-center flex-1">The semester calendar is visible to all members.</p>
          </div>
        </div>

        {/* Right Column: Leaderboard */}
        <div className="glass-card p-6 h-full flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              لائحة المتصدرين
            </h2>
            {leaderboardDepartments.length > 1 && (
              <select
                className="text-xs bg-slate-50 border border-slate-200 rounded p-1 focus:outline-none focus:ring-1 focus:ring-[#00629B]"
                value={selectedLeaderboardDept}
                onChange={e => setSelectedLeaderboardDept(e.target.value)}
              >
                {leaderboardDepartments.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            )}
          </div>
          
          <div className="space-y-3 flex-1 overflow-y-auto max-h-[400px] pr-2 custom-scrollbar">
            {leaderboardData.map((member, index) => (
              <div key={member.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-3 min-w-0 flex-1 mr-3">
                  <div className={clsx(
                    "w-6 h-6 rounded-full flex items-center justify-center shrink-0 font-black text-xs",
                    index === 0 ? "bg-amber-100 text-amber-600" :
                    index === 1 ? "bg-slate-200 text-slate-600" :
                    index === 2 ? "bg-orange-100 text-orange-700" :
                    "bg-slate-50 text-slate-400"
                  )}>
                    {index + 1}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-800 truncate">{member.name}</p>
                    <p className="text-[10px] text-slate-500 truncate">{member.position || 'عضو'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 bg-amber-50 px-2 py-1 rounded text-amber-700 font-bold shrink-0 text-xs">
                  <Star className="w-3 h-3 fill-amber-500" />
                  {member.points}
                </div>
              </div>
            ))}
            {leaderboardData.length === 0 && (
              <div className="text-center text-slate-400 text-xs py-4 flex-1 flex items-center justify-center h-full" dir="rtl">لا يوجد نقاط مسجلة في هذا القسم.</div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

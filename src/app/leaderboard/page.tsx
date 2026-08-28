'use client';

import { useProjectTasks } from '@/lib/hooks';
import { Trophy, Medal, Star, Target } from 'lucide-react';
import { useMemo } from 'react';

export default function LeaderboardPage() {
  const { projectTasks } = useProjectTasks();

  const leaderboard = useMemo(() => {
    const scores: Record<string, { points: number, tasksCompleted: number }> = {};
    
    // Initialize standard departments
    const departments = ['التصميم', 'الإعلام', 'العلاقات', 'الموارد البشرية', 'التقنية', 'الفعاليات'];
    departments.forEach(dep => {
      scores[dep] = { points: 0, tasksCompleted: 0 };
    });

    // Calculate scores
    projectTasks.forEach(task => {
      if (task.status === 'Done' && task.rating) {
        if (!scores[task.department]) {
          scores[task.department] = { points: 0, tasksCompleted: 0 };
        }
        scores[task.department].points += task.rating;
        scores[task.department].tasksCompleted += 1;
      }
    });

    // Convert to array and sort by points
    return Object.entries(scores)
      .map(([department, data]) => ({
        department,
        ...data
      }))
      .sort((a, b) => b.points - a.points);
  }, [projectTasks]);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12" dir="rtl">
      <div className="text-center space-y-4 mb-12">
        <div className="inline-flex items-center justify-center p-4 bg-yellow-50 rounded-full mb-2 shadow-inner">
          <Trophy className="w-12 h-12 text-yellow-500" />
        </div>
        <h1 className="text-4xl font-black text-slate-900 tracking-tight">لوحة الشرف للأقسام</h1>
        <p className="text-slate-500 max-w-lg mx-auto">المسابقة مستمرة! الأقسام التي تنجز مهامها بأفضل جودة وفي الوقت المحدد تحصد النقاط للظفر بجائزة نهاية الترم.</p>
      </div>

      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="grid grid-cols-1 divide-y divide-slate-100">
            {leaderboard.map((item, index) => (
              <div 
                key={item.department} 
                className={`p-6 flex items-center justify-between transition-colors hover:bg-slate-50/50 ${index < 3 ? 'bg-slate-50/30' : ''}`}
              >
                <div className="flex items-center gap-6">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-black shadow-sm
                    ${index === 0 ? 'bg-gradient-to-br from-yellow-300 to-yellow-500 text-white' : 
                      index === 1 ? 'bg-gradient-to-br from-slate-300 to-slate-400 text-white' : 
                      index === 2 ? 'bg-gradient-to-br from-amber-600 to-amber-700 text-white' : 
                      'bg-slate-100 text-slate-500'}`}
                  >
                    {index + 1}
                  </div>
                  
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 mb-1 flex items-center gap-2">
                      {item.department}
                      {index === 0 && <Medal className="w-5 h-5 text-yellow-500" />}
                    </h3>
                    <div className="flex items-center gap-4 text-sm text-slate-500 font-medium">
                      <span className="flex items-center gap-1.5 bg-blue-50 text-[#00629B] px-2.5 py-1 rounded-md">
                        <Target className="w-4 h-4" />
                        {item.tasksCompleted} مهام منجزة
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-center bg-yellow-50 px-6 py-3 rounded-2xl border border-yellow-100/50 shadow-sm">
                  <div className="text-3xl font-black text-yellow-600 mb-1">{item.points}</div>
                  <div className="text-xs font-bold text-yellow-700/60 uppercase tracking-wider flex items-center gap-1 justify-center">
                    <Star className="w-3 h-3 fill-current" /> نقطة
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

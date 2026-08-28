'use client';

import { useState } from 'react';
import { Target, Plus } from 'lucide-react';
import { useGoals } from '@/lib/hooks';
import { AddGoalModal } from '@/components/Modals';
import { useAuth } from '@/context/AuthContext';

const StatusIndicator = ({ status }: { status: string }) => {
  if (status === 'green') return <div className="w-3 h-3 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]"></div>;
  if (status === 'yellow') return <div className="w-3 h-3 rounded-full bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]"></div>;
  return <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]"></div>;
};

export default function GoalsPage() {
  const { goals, addGoal } = useGoals();
  const { user } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleAddGoal = async (data: any) => {
    await addGoal({
      ...data,
      createdByEmail: user?.email || '',
      createdByName: user?.displayName || 'Unknown',
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
            <Target className="w-8 h-8 text-[#00629B]" />
            Goals
          </h1>
          <p className="text-slate-500" dir="rtl">أهداف النادي للربع الحالي (4-5 أهداف رئيسية فقط).</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 bg-[#00629B] text-white px-4 py-2.5 rounded-xl font-medium hover:bg-[#005180] transition-colors shadow-sm">
          <Plus className="w-4 h-4" />
          Add Goal
        </button>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/50 text-slate-500 uppercase text-xs tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-4 py-4 font-medium">Goal</th>
                <th className="px-4 py-4 font-medium" dir="rtl">Why</th>
                <th className="px-4 py-4 font-medium">Owner</th>
                <th className="px-4 py-4 font-medium" dir="rtl">Success Looks Like</th>
                <th className="px-4 py-4 font-medium">Progress</th>
                <th className="px-4 py-4 font-medium">Created By</th>
                <th className="px-4 py-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {goals.map((goal) => (
                <tr key={goal.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-4 py-4 font-bold text-slate-800 whitespace-nowrap">
                    {goal.title}
                  </td>
                  <td className="px-4 py-4 text-slate-600 max-w-xs truncate" dir="rtl" title={goal.why}>
                    {goal.why}
                  </td>
                  <td className="px-4 py-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-[#00629B] border border-blue-100">
                      {goal.owner}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-slate-600 max-w-xs truncate" dir="rtl" title={goal.success}>
                    {goal.success}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-full bg-slate-200 rounded-full h-1.5 max-w-[80px]">
                        <div 
                          className="bg-[#00629B] h-1.5 rounded-full" 
                          style={{ width: `${goal.progress}%` }}
                        ></div>
                      </div>
                      <span className="text-xs font-medium text-slate-500">{goal.progress}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span className="text-xs text-slate-400 block">{goal.createdByName || 'Unknown'}</span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <StatusIndicator status={goal.status} />
                    </div>
                  </td>
                </tr>
              ))}
              {goals.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <Target className="w-16 h-16 text-slate-200 mb-4" />
                      <h3 className="text-xl font-bold text-slate-700 mb-2">لا توجد أهداف حالياً</h3>
                      <p className="text-slate-500 mb-4" dir="rtl">ابدأ بتحديد الأهداف الاستراتيجية للفريق للربع الحالي.</p>
                      <button onClick={() => setIsModalOpen(true)} className="bg-slate-100 text-slate-700 px-4 py-2 rounded-lg font-bold hover:bg-slate-200 transition-colors text-sm">
                        إضافة أول هدف
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AddGoalModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSubmit={handleAddGoal} />
    </div>
  );
}

'use client';

import { useState } from 'react';
import { Target, Plus, Edit, Trash2 } from 'lucide-react';
import { useGoals } from '@/lib/hooks';
import { AddGoalModal, ConfirmDeleteModal } from '@/components/Modals';
import { useAuth } from '@/context/AuthContext';

const StatusIndicator = ({ status }: { status: string }) => {
  if (status === 'green') return <div className="w-3 h-3 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]"></div>;
  if (status === 'yellow') return <div className="w-3 h-3 rounded-full bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]"></div>;
  return <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]"></div>;
};

export default function GoalsPage() {
  const { goals, addGoal, updateGoal, deleteGoal } = useGoals();
  const { user } = useAuth();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<any>(null);
  const [deletingGoal, setDeletingGoal] = useState<any>(null);

  const handleAddGoal = async (data: any) => {
    await addGoal({
      ...data,
      createdByEmail: user?.email || '',
      createdByName: user?.displayName || 'Unknown',
    });
  };

  const handleEditGoal = async (data: any) => {
    if (editingGoal) {
      await updateGoal(editingGoal.id, data);
      setEditingGoal(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (deletingGoal) {
      await deleteGoal(deletingGoal.id);
      setDeletingGoal(null);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-start">
          <h1 className="text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
            <Target className="w-8 h-8 text-[#00629B]" />
            Goals
          </h1>
          <p className="text-slate-500" dir="rtl">أهداف النادي للربع الحالي (4-5 أهداف رئيسية فقط).</p>
        </div>
        {goals.length > 0 && (
          <button onClick={() => setIsModalOpen(true)} className="flex items-center justify-center gap-2 bg-[#00629B] text-white px-4 py-2 min-h-[44px] rounded-xl font-medium hover:bg-[#005180] transition-colors shadow-sm">
            <Plus className="w-4 h-4" />
            Add Goal
          </button>
        )}
      </div>

      <div className="glass-card">
        <div className="overflow-x-auto p-4 -mx-4 sm:mx-0">
          <table className="hidden md:table w-full text-sm text-start">
            <thead className="bg-slate-50/50 text-slate-500 uppercase text-xs tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-4 py-4 font-medium">Goal</th>
                <th className="px-4 py-4 font-medium" dir="rtl">Why</th>
                <th className="px-4 py-4 font-medium">Owner</th>
                <th className="px-4 py-4 font-medium" dir="rtl">Success Looks Like</th>
                <th className="px-4 py-4 font-medium">Progress</th>
                <th className="px-4 py-4 font-medium">Status</th>
                <th className="px-4 py-4 font-medium text-center">Actions</th>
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
                    <div className="flex items-center gap-2">
                      <StatusIndicator status={goal.status} />
                    </div>
                  </td>
                  <td className="px-4 py-4 min-w-[120px]">
                    <div className="flex items-center justify-center gap-2">
                      <button onClick={() => setEditingGoal(goal)} className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-[#00629B] hover:bg-blue-50 rounded-lg transition-colors">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => setDeletingGoal(goal)} className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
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
                      <button onClick={() => setIsModalOpen(true)} className="bg-slate-100 text-slate-700 px-6 py-2 min-h-[44px] rounded-lg font-bold hover:bg-slate-200 transition-colors text-sm">
                        إضافة أول هدف
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Mobile Cards */}
          <div className="md:hidden flex flex-col gap-4">
            {goals.map((goal) => (
              <div key={goal.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col gap-3">
                <div className="flex justify-between items-start">
                  <div className="font-bold text-slate-800 pr-2">{goal.title}</div>
                  <div className="pt-1 shrink-0">
                    <StatusIndicator status={goal.status} />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 gap-3 text-sm mt-1">
                  <div className="flex flex-col" dir="rtl">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">السبب</span>
                    <span className="text-slate-600 line-clamp-2 text-xs leading-relaxed">{goal.why}</span>
                  </div>
                  
                  <div className="flex flex-col" dir="rtl">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">مؤشر النجاح</span>
                    <span className="text-slate-600 line-clamp-2 text-xs leading-relaxed">{goal.success}</span>
                  </div>
                </div>
                
                <div className="flex items-end justify-between mt-2 pt-3 border-t border-slate-100">
                  <div className="flex flex-col gap-3">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-[#00629B] border border-blue-100 w-fit">
                      {goal.owner}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="w-[80px] bg-slate-200 rounded-full h-1.5">
                        <div 
                          className="bg-[#00629B] h-1.5 rounded-full" 
                          style={{ width: `${goal.progress}%` }}
                        ></div>
                      </div>
                      <span className="text-[10px] font-bold text-slate-500">{goal.progress}%</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-1">
                    <button onClick={() => setEditingGoal(goal)} className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-[#00629B] hover:bg-blue-50 rounded-lg transition-colors">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={() => setDeletingGoal(goal)} className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {goals.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8 text-center bg-slate-50/50 rounded-xl border border-slate-200/50">
                <Target className="w-12 h-12 text-slate-300 mb-3" />
                <h3 className="font-bold text-slate-700 mb-1">لا توجد أهداف حالياً</h3>
                <p className="text-xs text-slate-500 mb-4" dir="rtl">ابدأ بتحديد الأهداف الاستراتيجية.</p>
                <button onClick={() => setIsModalOpen(true)} className="bg-white border border-slate-200 text-slate-700 px-4 py-2 min-h-[44px] rounded-lg font-bold hover:bg-slate-50 transition-colors text-xs shadow-sm">
                  إضافة أول هدف
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <AddGoalModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSubmit={handleAddGoal} />
      
      {editingGoal && (
        <AddGoalModal 
          isOpen={!!editingGoal} 
          onClose={() => setEditingGoal(null)} 
          onSubmit={handleEditGoal} 
          initialData={editingGoal} 
        />
      )}

      {deletingGoal && (
        <ConfirmDeleteModal
          isOpen={!!deletingGoal}
          onClose={() => setDeletingGoal(null)}
          onConfirm={handleDeleteConfirm}
          itemName={deletingGoal.title}
        />
      )}
    </div>
  );
}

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
  const { user, profile } = useAuth();
  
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
        {goals.length > 0 && profile?.role !== 'member' && (
          <button onClick={() => setIsModalOpen(true)} className="flex items-center justify-center gap-2 bg-[#00629B] text-white px-4 py-2 min-h-[44px] rounded-xl font-medium hover:bg-[#005180] transition-colors shadow-sm">
            <Plus className="w-4 h-4" />
            Add Goal
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {goals.map((goal) => (
          <div key={goal.id} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col h-full relative group">
            {/* Header */}
            <div className="flex justify-between items-start mb-4 gap-4">
              <div className="flex-1 min-w-0" dir="rtl">
                <h3 className="font-bold text-slate-900 text-lg leading-tight mb-2">{goal.title}</h3>
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-[#00629B] border border-blue-100">
                  {goal.owner}
                </span>
              </div>
              <div className="shrink-0 flex flex-col items-center gap-2">
                <StatusIndicator status={goal.status} />
              </div>
            </div>
            
            {/* Content */}
            <div className="flex flex-col gap-4 flex-1 mt-2" dir="rtl">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1 block">السبب (Why)</span>
                <p className="text-slate-700 text-sm leading-relaxed">{goal.why}</p>
              </div>
              
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1 block">مؤشر النجاح</span>
                <p className="text-slate-700 text-sm leading-relaxed">{goal.success}</p>
              </div>
            </div>
            
            {/* Footer */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Progress</span>
                  <span className="text-xs font-bold text-[#00629B]">{goal.progress}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-blue-500 to-[#00629B] h-2 rounded-full transition-all duration-500" 
                    style={{ width: `${goal.progress}%` }}
                  ></div>
                </div>
              </div>
              
              {profile?.role !== 'member' && (
                <div className="flex items-center gap-1 shrink-0 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => setEditingGoal(goal)} className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-[#00629B] hover:bg-blue-50 rounded-lg transition-colors">
                    <Edit className="w-4 h-4" />
                  </button>
                  <button onClick={() => setDeletingGoal(goal)} className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {goals.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center py-16 text-center bg-slate-50/50 rounded-2xl border border-slate-200/50 border-dashed">
            <Target className="w-16 h-16 text-slate-300 mb-4" />
            <h3 className="text-xl font-bold text-slate-700 mb-2">لا توجد أهداف حالياً</h3>
            <p className="text-sm text-slate-500 mb-6" dir="rtl">ابدأ بتحديد الأهداف الاستراتيجية للفريق للربع الحالي.</p>
            {profile?.role !== 'member' && (
              <button onClick={() => setIsModalOpen(true)} className="bg-white shadow-sm border border-slate-200 text-slate-700 px-6 py-3 min-h-[44px] rounded-xl font-bold hover:bg-slate-50 transition-colors text-sm">
                إضافة أول هدف
              </button>
            )}
          </div>
        )}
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

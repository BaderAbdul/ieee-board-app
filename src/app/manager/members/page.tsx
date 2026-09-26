'use client';

import { useAuth } from '@/context/AuthContext';
import { useUsers, usePoints, useTasks } from '@/lib/hooks';
import { ShieldAlert, Users, Award, Plus, Star } from 'lucide-react';
import { useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import { Modal } from '@/components/Modals';

export default function ManagerMembersPage() {
  const { user, profile } = useAuth();
  const { users } = useUsers();
  const { points, awardPoints } = usePoints();
  const { tasks } = useTasks();
  
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pointsAmount, setPointsAmount] = useState(10);
  const [pointsReason, setPointsReason] = useState('');
  const [linkedTaskId, setLinkedTaskId] = useState('');
  const [loading, setLoading] = useState(false);

  const isManager = profile?.role === 'manager' || profile?.role === 'admin';
  const managerAreas = profile?.areas || (profile?.area ? [profile.area] : []);
  const defaultArea = managerAreas.length > 0 ? managerAreas[0] : '';
  const [selectedDepartment, setSelectedDepartment] = useState(defaultArea);

  if (!isManager) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] space-y-4">
        <ShieldAlert className="w-16 h-16 text-red-500" />
        <h1 className="text-2xl font-bold text-slate-900">Access Denied</h1>
        <p className="text-slate-500" dir="rtl">عذراً، هذه الصفحة مخصصة لقادة الأقسام فقط.</p>
      </div>
    );
  }

  const departmentUsers = users.filter(u => {
    if (u.role === 'admin' || u.role === 'manager') return false;
    if (profile?.role === 'admin') return true;
    const userAreas = (u.areas && u.areas.length > 0) ? u.areas : (u.area ? [u.area] : []);
    return userAreas.some((d: string) => managerAreas.includes(d));
  });

  const handleAwardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || pointsAmount === 0 || !pointsReason || !selectedDepartment) {
      toast.error('يرجى تعبئة جميع الحقول المطلوبة');
      return;
    }
    
    setLoading(true);
    try {
      await awardPoints({
        userId: selectedUser.id,
        userName: selectedUser.name,
        amount: Number(pointsAmount),
        reason: pointsReason,
        departmentId: selectedDepartment,
        taskId: linkedTaskId || undefined,
        awardedByEmail: user?.email || '',
        awardedByName: profile?.name || 'القائد',
      });
      toast.success(pointsAmount > 0 ? `تم منح ${pointsAmount} نقاط بنجاح` : `تم خصم ${Math.abs(pointsAmount)} نقاط بنجاح`);
      setIsModalOpen(false);
      setPointsReason('');
      setPointsAmount(10);
      setLinkedTaskId('');
    } catch (error) {
      toast.error('حدث خطأ أثناء منح النقاط');
    }
    setLoading(false);
  };

  const getUserTotalPoints = (userId: string) => {
    return points.filter(p => p.userId === userId).reduce((total, p) => total + Number(p.amount), 0);
  };

  // Get tasks for the selected user to populate the Linked Task dropdown
  const userTasks = useMemo(() => {
    if (!selectedUser) return [];
    return tasks.filter(t => t.owner === selectedUser.name || (t.owners && t.owners.includes(selectedUser.name)));
  }, [tasks, selectedUser]);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12" dir="rtl">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
          <Users className="w-8 h-8 text-[#00629B]" />
          إدارة الأعضاء (قسم {defaultArea || 'الكل'})
        </h1>
        <p className="text-slate-500">إدارة وتقييم أعضاء قسمك ومنح نقاط التقييم على إنجازاتهم.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {departmentUsers.map(member => {
          const totalPoints = getUserTotalPoints(member.id);
          
          return (
            <div key={member.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col relative overflow-hidden group">
              {/* Decorative top bar */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-400 to-[#00629B]"></div>
              
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-[#00629B] font-bold text-lg shrink-0">
                  {member.name?.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-lg leading-tight">{member.name}</h3>
                  <p className="text-xs text-slate-500 truncate max-w-[150px]">{member.position || 'عضو'}</p>
                </div>
              </div>
              
              <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100">
                <div className="flex items-center gap-1.5 text-amber-600 font-bold bg-amber-50 px-3 py-1.5 rounded-lg">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  {totalPoints} نقطة
                </div>
                
                <button 
                  onClick={() => { 
                    setSelectedUser(member); 
                    // Automatically pre-select department if the leader is in one, or if they share one
                    setSelectedDepartment(defaultArea);
                    setIsModalOpen(true); 
                  }}
                  className="bg-blue-50 text-blue-700 hover:bg-blue-100 p-2 rounded-lg transition-colors flex items-center gap-1 text-sm font-bold"
                  title="منح نقاط تقييم"
                >
                  <Plus className="w-4 h-4" /> تقييم
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {departmentUsers.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-300 text-slate-500">
          لا يوجد أعضاء مضافين في قسمك حالياً.
        </div>
      )}

      {/* Award Points Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={`تقييم: ${selectedUser?.name}`}>
        <form onSubmit={handleAwardSubmit} className="space-y-4">
          
          {/* Department Selection (if leader has multiple areas) */}
          {managerAreas.length > 1 && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">القسم</label>
              <select
                required
                className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B]"
                value={selectedDepartment}
                onChange={e => setSelectedDepartment(e.target.value)}
              >
                <option value="">اختر القسم...</option>
                {managerAreas.map((area: string) => (
                  <option key={area} value={area}>{area}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">النقاط (يمكن أن تكون بالسالب للخصم)</label>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {[5, 10, 20, 50].map(val => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setPointsAmount(val)}
                  className={`flex-1 min-w-[60px] py-2 rounded-lg font-bold transition-colors ${pointsAmount === val ? 'bg-green-600 text-white shadow-sm' : 'bg-green-50 text-green-700 hover:bg-green-100'}`}
                >
                  +{val}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[-5, -10, -20].map(val => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setPointsAmount(val)}
                  className={`flex-1 min-w-[60px] py-2 rounded-lg font-bold transition-colors ${pointsAmount === val ? 'bg-red-600 text-white shadow-sm' : 'bg-red-50 text-red-700 hover:bg-red-100'}`}
                >
                  {val}
                </button>
              ))}
            </div>
            <div className="mt-3">
              <input 
                type="number" 
                required
                className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B]"
                placeholder="أو اكتب رقماً مخصصاً"
                value={pointsAmount}
                onChange={e => setPointsAmount(Number(e.target.value))}
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">سبب التقييم (الإنجاز)</label>
            <textarea 
              required
              rows={3}
              className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B]"
              placeholder="مثال: إنجاز مهمة تصميم الهوية البصرية قبل الموعد المحدد بإتقان عالي"
              value={pointsReason}
              onChange={e => setPointsReason(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">ربط التقييم بمهمة (اختياري)</label>
            <select
              className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B]"
              value={linkedTaskId}
              onChange={e => setLinkedTaskId(e.target.value)}
            >
              <option value="">-- بدون مهمة --</option>
              {userTasks.map(task => (
                <option key={task.id} value={task.id}>{task.title}</option>
              ))}
            </select>
          </div>

          <button type="submit" disabled={loading} className="w-full bg-[#00629B] text-white py-3 rounded-lg font-bold hover:bg-[#005180] transition-colors disabled:opacity-50 mt-4 flex items-center justify-center gap-2">
            {loading ? 'جاري الحفظ...' : <><Award className="w-5 h-5" /> اعتماد التقييم</>}
          </button>
        </form>
      </Modal>
    </div>
  );
}

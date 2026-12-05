'use client';

import type { Checkin } from '@/lib/hooks';

import { useState } from 'react';
import { MessageSquare, Send, CheckCircle2, ArrowRight, ShieldAlert, Users, Edit, Trash2, X } from 'lucide-react';
import { useCheckins } from '@/lib/hooks';
import { useAuth } from '@/context/AuthContext';
import { ConfirmDeleteModal } from '@/components/Modals';
import { PendingApproval } from '@/components/PendingApproval';
import toast from 'react-hot-toast';

export default function CheckInPage() {
  const { checkins, addCheckin, updateCheckin, deleteCheckin } = useCheckins();
  const { user, profile } = useAuth();

  const [q1, setQ1] = useState('');
  const [q2, setQ2] = useState('');
  const [q3, setQ3] = useState('');
  const [q4, setQ4] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [editingCheckinId, setEditingCheckinId] = useState<string | null>(null);
  const [deletingCheckin, setDeletingCheckin] = useState<Checkin | null>(null);

  if (profile?.role === 'user') {
    return <PendingApproval />;
  }

  const resetForm = () => {
    setQ1('');
    setQ2('');
    setQ3('');
    setQ4('');
    setEditingCheckinId(null);
  };

  const handleEditClick = (checkin: Checkin) => {
    setQ1(checkin.achieved);
    setQ2(checkin.workingOn);
    setQ3(checkin.blockers || '');
    setQ4(checkin.needs || '');
    setEditingCheckinId(checkin.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteConfirm = async () => {
    if (deletingCheckin) {
      await deleteCheckin(deletingCheckin.id);
      setDeletingCheckin(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!q1 || !q2) return;

    setIsSubmitting(true);
    try {
      if (editingCheckinId) {
        await updateCheckin(editingCheckinId, {
          achieved: q1,
          workingOn: q2,
          blockers: q3,
          needs: q4,
        });
        toast.success('تم تعديل التحديث بنجاح 👏');
      } else {
        await addCheckin({
          achieved: q1,
          workingOn: q2,
          blockers: q3,
          needs: q4,
          userEmail: user?.email || '',
          userName: user?.displayName || 'Unknown'
        });
        toast.success('تم إرسال تحديثك الأسبوعي بنجاح 👏');
      }
      resetForm();
    } catch (error) {
      toast.error('حدث خطأ أثناء الحفظ');
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-32">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-start">
          <h1 className="ui-title text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
            <MessageSquare className="w-8 h-8 text-[#00629B]" />
            Weekly Check-in
          </h1>
          <p className="text-slate-500" dir="rtl">صفحة واحدة، 4 أسئلة، إجابات قصيرة جداً.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* Form Section */}
        <div className="glass-card p-6 md:p-8 border-[#00629B]/10 shadow-lg shadow-blue-900/5 relative overflow-hidden h-fit">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-full blur-3xl -z-10 translate-x-1/3 -translate-y-1/3 pointer-events-none"></div>

          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-slate-900">
              {editingCheckinId ? 'Edit Your Update' : 'Your Update'}
            </h2>
            {editingCheckinId && (
              <button onClick={resetForm} className="text-slate-400 hover:text-slate-600 flex items-center justify-center gap-1 text-sm font-medium bg-slate-100 px-4 py-2 min-h-[44px] rounded-lg transition-colors">
                <X className="w-4 h-4" /> Cancel Edit
              </button>
            )}
          </div>

          <form className="space-y-6" dir="rtl" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                1. ما أهم شيء أنجزته؟
              </label>
              <textarea
                className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#00629B]/20 focus:border-[#00629B] transition-all resize-none shadow-sm"
                rows={2}
                placeholder="إجابة قصيرة ومباشرة..."
                value={q1}
                onChange={e => setQ1(e.target.value)}
                required
              ></textarea>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                <ArrowRight className="w-4 h-4 text-blue-500" />
                2. ما أهم شيء سأعمل عليه؟
              </label>
              <textarea
                className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#00629B]/20 focus:border-[#00629B] transition-all resize-none shadow-sm"
                rows={2}
                placeholder="إجابة قصيرة ومباشرة..."
                value={q2}
                onChange={e => setQ2(e.target.value)}
                required
              ></textarea>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                <ShieldAlert className="w-4 h-4 text-red-500" />
                3. هل يوجد شيء يوقفني؟ (Blockers)
              </label>
              <textarea
                className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#00629B]/20 focus:border-[#00629B] transition-all resize-none shadow-sm"
                rows={2}
                placeholder="لا شيء، أو حدد المشكلة..."
                value={q3}
                onChange={e => setQ3(e.target.value)}
              ></textarea>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                <Users className="w-4 h-4 text-yellow-500" />
                4. ما الذي أحتاجه من الفريق؟
              </label>
              <textarea
                className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#00629B]/20 focus:border-[#00629B] transition-all resize-none shadow-sm"
                rows={2}
                placeholder="من قسم X أحتاج Y..."
                value={q4}
                onChange={e => setQ4(e.target.value)}
              ></textarea>
            </div>

            <button type="submit" disabled={isSubmitting} className="w-full flex items-center justify-center gap-2 bg-[#00629B] text-white px-6 py-3.5 rounded-xl font-bold hover:bg-[#005180] transition-colors shadow-md hover:shadow-lg active:scale-[0.98] disabled:opacity-50">
              <Send className="w-4 h-4" />
              {isSubmitting ? 'جاري الحفظ...' : (editingCheckinId ? 'حفظ التعديلات' : 'Submit Update')}
            </button>
          </form>
        </div>

        {/* Team Updates Section */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-slate-900">Recent Team Updates</h2>

          <div className="space-y-4">
            {checkins.map((checkin) => (
              <div key={checkin.id} className="glass-card p-5 border-l-4 border-l-[#00629B] group relative">

                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-[#00629B]">
                      {checkin.userName?.substring(0, 2).toUpperCase() || 'UN'}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">{checkin.userName}</h4>
                      <p className="text-xs text-slate-400">
                        {checkin.createdAt?.seconds ? new Date(checkin.createdAt.seconds * 1000).toLocaleDateString('ar-SA') : ''}
                      </p>
                    </div>
                  </div>

                  {(() => {
                    const isOwner = checkin.userEmail === user?.email;
                    const isAdmin = profile?.role === 'admin' || profile?.role === 'manager' || profile?.position?.includes('رئيس') || profile?.position?.includes('نائب');

                    if (!isOwner && !isAdmin) return null;

                    return (
                      <div className="flex items-center gap-1 bg-slate-50 p-1 rounded border border-slate-100 shadow-sm shrink-0">
                        {isOwner && (
                          <button onClick={() => handleEditClick(checkin)} className="p-1.5 flex items-center justify-center text-slate-400 hover:text-[#00629B] hover:bg-slate-200 rounded transition-colors" title="تعديل">
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        {(isOwner || isAdmin) && (
                          <button onClick={() => setDeletingCheckin(checkin)} className="p-1.5 flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-100 rounded transition-colors" title="حذف">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <div className="space-y-3 text-sm" dir="rtl">
                  <div>
                    <span className="font-bold text-green-600 text-xs ml-1">أنجزت:</span>
                    <span className="text-slate-600 whitespace-pre-wrap">{checkin.achieved}</span>
                  </div>
                  <div>
                    <span className="font-bold text-blue-600 text-xs ml-1">سأعمل على:</span>
                    <span className="text-slate-600 whitespace-pre-wrap">{checkin.workingOn}</span>
                  </div>
                  {checkin.blockers && checkin.blockers !== 'لا شيء حالياً.' && checkin.blockers !== 'لا شيء' && (
                    <div>
                      <span className="font-bold text-red-600 text-xs ml-1">يوقفني:</span>
                      <span className="text-slate-600 whitespace-pre-wrap">{checkin.blockers}</span>
                    </div>
                  )}
                  {checkin.needs && checkin.needs !== 'لا شيء' && (
                    <div className="bg-slate-50 p-2 rounded border border-slate-100 mt-2">
                      <span className="font-bold text-yellow-600 text-xs ml-1">أحتاج:</span>
                      <span className="text-slate-700 font-medium whitespace-pre-wrap">{checkin.needs}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {checkins.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 text-slate-400 text-xs border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50" dir="rtl">
                <MessageSquare className="w-10 h-10 text-slate-200 mb-3" />
                <p className="font-medium text-slate-500">لا توجد تحديثات هذا الأسبوع حتى الآن.</p>
                <p className="mt-1">كن أول من يشارك تحديثه!</p>
              </div>
            )}
          </div>
        </div>

      </div>

      {deletingCheckin && (
        <ConfirmDeleteModal
          isOpen={!!deletingCheckin}
          onClose={() => setDeletingCheckin(null)}
          onConfirm={handleDeleteConfirm}
          itemName="هذا التحديث"
        />
      )}
    </div>
  );
}

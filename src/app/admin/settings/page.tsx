'use client';

import { useAuth } from '@/context/AuthContext';
import { useAnnouncements, Announcement, useUsers } from '@/lib/hooks';
import { ShieldAlert, Settings, Megaphone, Plus, Trash2, Gift, Send } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';

export default function AdminSettingsPage() {
  const { user, profile } = useAuth();
  const { announcements, addAnnouncement, deleteAnnouncement } = useAnnouncements();
  const { users } = useUsers();

  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState<Partial<Announcement>>({
    title: '',
    message: '',
    type: 'info',
    targetUsers: [],
    isActive: true,
    gradient: 'from-amber-100 to-orange-100',
    icon: 'Gift',
    withConfetti: false
  });
  const [loading, setLoading] = useState(false);

  const isAdmin = user?.email === 'ebaderabdul@gmail.com' || profile?.role === 'admin';

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] space-y-4">
        <ShieldAlert className="w-16 h-16 text-red-500" />
        <h1 className="text-2xl font-bold text-slate-900">Access Denied</h1>
        <p className="text-slate-500" dir="rtl">عذراً، هذه الصفحة مخصصة لمدراء النظام فقط.</p>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.message) return;
    
    setLoading(true);
    try {
      await addAnnouncement({
        title: formData.title,
        message: formData.message,
        type: formData.type as 'info' | 'welcome' | 'reward',
        targetUsers: formData.targetUsers && formData.targetUsers.length > 0 ? formData.targetUsers : undefined,
        isActive: true,
        gradient: formData.gradient,
        icon: formData.icon,
        withConfetti: formData.withConfetti,
        createdByEmail: user?.email || '',
        createdByName: profile?.name || 'Admin',
      });
      toast.success('تم إرسال الإشعار بنجاح');
      setIsAdding(false);
      setFormData({ title: '', message: '', type: 'info', targetUsers: [], isActive: true, gradient: 'from-amber-100 to-orange-100', icon: 'Gift', withConfetti: false });
    } catch (error) {
      toast.error('حدث خطأ أثناء الإرسال');
    }
    setLoading(false);
  };

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24" dir="rtl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-start">
          <div className="flex items-center flex-wrap gap-4 mb-2">
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
              <Settings className="w-8 h-8 text-[#00629B]" />
              إعدادات النظام والتحفيز
            </h1>
          </div>
          <p className="text-slate-500">إدارة الإعلانات، إرسال مكافآت ورسائل شكر تفاعلية للأعضاء.</p>
        </div>
        <button onClick={() => setIsAdding(!isAdding)} className="bg-[#00629B] text-white px-4 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#005180] transition-colors shadow-sm">
          {isAdding ? 'إلغاء' : <><Plus className="w-5 h-5" /> إرسال إشعار جديد</>}
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Send className="w-5 h-5 text-[#00629B]" />
            إنشاء إشعار / رسالة شكر
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">نوع الإشعار</label>
              <select 
                className="w-full min-h-[44px] px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B]"
                value={formData.type}
                onChange={e => setFormData({...formData, type: e.target.value as any})}
              >
                <option value="info">إعلان عام (Info)</option>
                <option value="reward">رسالة شكر / مكافأة (Reward)</option>
                <option value="welcome">رسالة ترحيب (Welcome)</option>
              </select>
            </div>
            
            {(formData.type === 'reward' || formData.type === 'welcome') && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">تحديد أعضاء (اختياري)</label>
                <div className="max-h-40 overflow-y-auto bg-slate-50 border border-slate-200 rounded-lg p-2 space-y-1 custom-scrollbar">
                  <label className="flex items-center gap-3 p-2 hover:bg-slate-100 rounded-md cursor-pointer transition-colors">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 rounded text-[#00629B] focus:ring-[#00629B]"
                      checked={!formData.targetUsers || formData.targetUsers.length === 0} 
                      onChange={() => setFormData({...formData, targetUsers: []})}
                    />
                    <span className="text-sm font-bold text-slate-700">للجميع</span>
                  </label>
                  {users.map(u => (
                    <label key={u.id} className="flex items-center gap-3 p-2 hover:bg-slate-100 rounded-md cursor-pointer transition-colors">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 rounded text-[#00629B] focus:ring-[#00629B]"
                        checked={(formData.targetUsers || []).includes(u.name)}
                        onChange={(e) => {
                          const current = formData.targetUsers || [];
                          if (e.target.checked) {
                            setFormData({...formData, targetUsers: [...current, u.name]});
                          } else {
                            setFormData({...formData, targetUsers: current.filter(n => n !== u.name)});
                          }
                        }}
                      />
                      <span className="text-sm font-medium text-slate-600">{u.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-1">العنوان</label>
              <input 
                required 
                type="text" 
                className="w-full min-h-[44px] px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B]"
                placeholder="مثال: نبارك للعضو المتميز لهذا الشهر!"
                value={formData.title} 
                onChange={e => setFormData({...formData, title: e.target.value})} 
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-1">نص الرسالة</label>
              <textarea 
                required 
                rows={3}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B]"
                placeholder="اكتب رسالتك التحفيزية هنا..."
                value={formData.message} 
                onChange={e => setFormData({...formData, message: e.target.value})} 
              />
            </div>

            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 pt-4 mt-2">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">اللون والتدرج (Gradient)</label>
                <select 
                  className="w-full min-h-[44px] px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B]"
                  value={formData.gradient}
                  onChange={e => setFormData({...formData, gradient: e.target.value})}
                >
                  <option value="from-amber-100 to-orange-100 text-amber-900 border-amber-200">ذهبي فخم (Gold)</option>
                  <option value="from-blue-100 to-indigo-100 text-blue-900 border-blue-200">أزرق رسمي (Ocean)</option>
                  <option value="from-emerald-100 to-teal-100 text-emerald-900 border-emerald-200">أخضر زمردي (Emerald)</option>
                  <option value="from-purple-100 to-pink-100 text-purple-900 border-purple-200">بنفسجي نيون (Neon)</option>
                  <option value="from-rose-100 to-red-100 text-rose-900 border-rose-200">أحمر ياقوتي (Ruby)</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">الأيقونة (Icon)</label>
                <select 
                  className="w-full min-h-[44px] px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B]"
                  value={formData.icon}
                  onChange={e => setFormData({...formData, icon: e.target.value})}
                >
                  <option value="Gift">هدية (Gift)</option>
                  <option value="Trophy">كأس (Trophy)</option>
                  <option value="Star">نجمة (Star)</option>
                  <option value="Megaphone">مكبر صوت (Megaphone)</option>
                  <option value="PartyPopper">احتفال (Party)</option>
                  <option value="Sparkles">لمعان (Sparkles)</option>
                </select>
              </div>

              <div className="flex items-center gap-3 mt-6">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" checked={formData.withConfetti} onChange={e => setFormData({...formData, withConfetti: e.target.checked})} />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#00629B]"></div>
                  <span className="ms-3 text-sm font-semibold text-slate-700">تفعيل القصاصات (Confetti)</span>
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end mt-4">
            <button type="submit" disabled={loading} className="bg-[#00629B] text-white px-6 py-2 rounded-lg font-bold hover:bg-[#005180] transition-colors disabled:opacity-50">
              {loading ? 'جاري الإرسال...' : 'نشر الإشعار'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-800 border-b border-slate-200 pb-2">سجل الإشعارات النشطة</h2>
        
        {announcements.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-300 text-slate-500">
            لا توجد إشعارات حالياً.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {announcements.map((announcement) => (
              <div key={announcement.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm relative group">
                <div className="flex items-start justify-between mb-3">
                  <div className={`p-2 rounded-lg ${announcement.type === 'reward' ? 'bg-yellow-50 text-yellow-600' : announcement.type === 'welcome' ? 'bg-green-50 text-green-600' : 'bg-blue-50 text-blue-600'}`}>
                    {announcement.type === 'reward' ? <Gift className="w-6 h-6" /> : <Megaphone className="w-6 h-6" />}
                  </div>
                  <button onClick={() => deleteAnnouncement(announcement.id)} className="text-slate-300 hover:text-red-500 transition-colors p-1 opacity-0 group-hover:opacity-100">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <h3 className="font-bold text-slate-800 text-lg mb-1">{announcement.title}</h3>
                {announcement.targetUser && (
                  <p className="text-xs font-bold text-[#00629B] mb-2">إلى: {announcement.targetUser}</p>
                )}
                <p className="text-slate-600 text-sm leading-relaxed">{announcement.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

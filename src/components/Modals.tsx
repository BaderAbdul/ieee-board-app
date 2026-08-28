import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useUsers } from '@/lib/hooks';
import toast from 'react-hot-toast';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export function Modal({ isOpen, onClose, title, children }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm" dir="rtl">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <h2 className="text-xl font-bold text-slate-900">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
}

// Add Goal Modal
export function AddGoalModal({ isOpen, onClose, onSubmit }: { isOpen: boolean, onClose: () => void, onSubmit: (data: any) => Promise<void> }) {
  const { users } = useUsers();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ title: '', why: '', owner: '', success: '', progress: 0, status: 'green' });
  const [isOtherOwner, setIsOtherOwner] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      toast.success('تمت إضافة الهدف بنجاح 🎯');
      onClose();
    } catch (error) {
      toast.error('حدث خطأ أثناء الإضافة');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="إضافة هدف جديد (Goal)">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">الهدف (Goal)</label>
          <input required type="text" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50" 
            placeholder="مثال: بناء مجتمع تقني فعال"
            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">السبب (Why)</label>
          <input required type="text" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50" 
            placeholder="مثال: لأن الطالب يبحث عن بيئة تطويرية خارج القاعات الدراسية"
            value={formData.why} onChange={e => setFormData({...formData, why: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">المسؤول (Owner)</label>
          <select 
            className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50 mb-2"
            value={isOtherOwner ? 'other' : formData.owner}
            onChange={(e) => {
              if (e.target.value === 'other') {
                setIsOtherOwner(true);
                setFormData({...formData, owner: ''});
              } else {
                setIsOtherOwner(false);
                setFormData({...formData, owner: e.target.value});
              }
            }}
          >
            <option value="" disabled>اختر المسؤول...</option>
            {users.map(u => (
              <option key={u.id} value={u.name}>{u.name} - {u.position}</option>
            ))}
            <option value="other">شخص آخر (كتابة يدوية)</option>
          </select>
          {isOtherOwner && (
            <input required type="text" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50" 
              placeholder="اكتب اسم المسؤول..."
              value={formData.owner} onChange={e => setFormData({...formData, owner: e.target.value})} />
          )}
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">كيف يبدو النجاح؟ (Success Looks Like)</label>
          <input required type="text" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50" 
            placeholder="مثال: تسجيل 300 عضو جديد وحضور 50 عضو لفعالياتنا"
            value={formData.success} onChange={e => setFormData({...formData, success: e.target.value})} />
        </div>
        <button type="submit" disabled={loading} className="w-full bg-[#00629B] text-white py-3 rounded-lg font-bold hover:bg-[#005180] transition-colors disabled:opacity-50 mt-4">
          {loading ? 'جاري الإضافة...' : 'إضافة الهدف'}
        </button>
      </form>
    </Modal>
  );
}

// Add Project Modal
export function AddProjectModal({ isOpen, onClose, onSubmit }: { isOpen: boolean, onClose: () => void, onSubmit: (data: any) => Promise<void> }) {
  const { users } = useUsers();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ title: '', goalId: '', owner: '', deadline: '', progress: 0, status: 'yellow' });
  const [isOtherOwner, setIsOtherOwner] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      toast.success('تمت إضافة المشروع بنجاح 🚀');
      onClose();
    } catch (error) {
      toast.error('حدث خطأ أثناء الإضافة');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="إضافة مشروع جديد (Project)">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">اسم المشروع</label>
          <input required type="text" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50" 
            placeholder="مثال: إطلاق منصة IEEE الإلكترونية"
            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">يخدم أي هدف؟ (القسم)</label>
          <input required type="text" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50" 
            placeholder="مثال: Digital Presence"
            value={formData.goalId} onChange={e => setFormData({...formData, goalId: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">المسؤول (Owner)</label>
          <select 
            className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50 mb-2"
            value={isOtherOwner ? 'other' : formData.owner}
            onChange={(e) => {
              if (e.target.value === 'other') {
                setIsOtherOwner(true);
                setFormData({...formData, owner: ''});
              } else {
                setIsOtherOwner(false);
                setFormData({...formData, owner: e.target.value});
              }
            }}
          >
            <option value="" disabled>اختر المسؤول...</option>
            {users.map(u => (
              <option key={u.id} value={u.name}>{u.name} - {u.position}</option>
            ))}
            <option value="other">شخص آخر (كتابة يدوية)</option>
          </select>
          {isOtherOwner && (
            <input required type="text" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50" 
              placeholder="اكتب اسم المسؤول..."
              value={formData.owner} onChange={e => setFormData({...formData, owner: e.target.value})} />
          )}
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">الموعد النهائي (Deadline)</label>
          <input required type="text" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50" 
            placeholder="مثال: Oct 15"
            value={formData.deadline} onChange={e => setFormData({...formData, deadline: e.target.value})} />
        </div>
        <button type="submit" disabled={loading} className="w-full bg-[#00629B] text-white py-3 rounded-lg font-bold hover:bg-[#005180] transition-colors disabled:opacity-50 mt-4">
          {loading ? 'جاري الإضافة...' : 'إضافة المشروع'}
        </button>
      </form>
    </Modal>
  );
}

// Add Task Modal
export function AddTaskModal({ isOpen, onClose, onSubmit }: { isOpen: boolean, onClose: () => void, onSubmit: (data: any) => Promise<void> }) {
  const { users } = useUsers();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ title: '', projectId: '', owner: '', priority: 'Medium', status: 'To Do' });
  const [isOtherOwner, setIsOtherOwner] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      toast.success('تمت إضافة المهمة بنجاح ✅');
      onClose();
    } catch (error) {
      toast.error('حدث خطأ أثناء الإضافة');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="إضافة مهمة جديدة (Task)">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">عنوان المهمة</label>
          <input required type="text" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50" 
            placeholder="مثال: تصميم واجهة التسجيل للأعضاء الجدد"
            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">اسم المشروع التابعة له</label>
          <input required type="text" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50" 
            placeholder="مثال: IEEE Platform MVP"
            value={formData.projectId} onChange={e => setFormData({...formData, projectId: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">المنفذ (Owner)</label>
          <select 
            className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50 mb-2"
            value={isOtherOwner ? 'other' : formData.owner}
            onChange={(e) => {
              if (e.target.value === 'other') {
                setIsOtherOwner(true);
                setFormData({...formData, owner: ''});
              } else {
                setIsOtherOwner(false);
                setFormData({...formData, owner: e.target.value});
              }
            }}
          >
            <option value="" disabled>اختر المنفذ...</option>
            {users.map(u => (
              <option key={u.id} value={u.name}>{u.name} - {u.position}</option>
            ))}
            <option value="other">شخص آخر (كتابة يدوية)</option>
          </select>
          {isOtherOwner && (
            <input required type="text" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50" 
              placeholder="اكتب اسم المنفذ..."
              value={formData.owner} onChange={e => setFormData({...formData, owner: e.target.value})} />
          )}
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">الأولوية (Priority)</label>
          <select className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50"
            value={formData.priority} onChange={e => setFormData({...formData, priority: e.target.value})}>
            <option value="High">عالية (High)</option>
            <option value="Medium">متوسطة (Medium)</option>
            <option value="Low">منخفضة (Low)</option>
          </select>
        </div>
        <button type="submit" disabled={loading} className="w-full bg-[#00629B] text-white py-3 rounded-lg font-bold hover:bg-[#005180] transition-colors disabled:opacity-50 mt-4">
          {loading ? 'جاري الإضافة...' : 'إضافة المهمة'}
        </button>
      </form>
    </Modal>
  );
}

// Add Idea Modal
export function AddIdeaModal({ isOpen, onClose, onSubmit }: { isOpen: boolean, onClose: () => void, onSubmit: (data: any) => Promise<void> }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ title: '', description: '', category: 'Events' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      toast.success('تم إرسال الفكرة لبنك الأفكار 💡');
      onClose();
      setFormData({ title: '', description: '', category: 'Events' });
    } catch (error) {
      toast.error('حدث خطأ أثناء إرسال الفكرة');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="طرح فكرة جديدة (Idea)">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">عنوان الفكرة</label>
          <input required type="text" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50" 
            placeholder="مثال: هاكاثون الابتكار التقني"
            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">وصف الفكرة والقيمة المضافة</label>
          <textarea required rows={4} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50" 
            placeholder="اشرح فكرتك ولماذا تعتقد أنها مفيدة..."
            value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">تصنيف الفكرة (Category)</label>
          <select className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00629B]/50"
            value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
            <option value="Events">فعاليات (Events)</option>
            <option value="Workshops">ورش عمل (Workshops)</option>
            <option value="Technical">مشاريع تقنية (Technical)</option>
            <option value="Community">تطوير المجتمع (Community)</option>
            <option value="Other">أخرى (Other)</option>
          </select>
        </div>
        <button type="submit" disabled={loading} className="w-full bg-[#00629B] text-white py-3 rounded-lg font-bold hover:bg-[#005180] transition-colors disabled:opacity-50 mt-4">
          {loading ? 'جاري الإرسال...' : 'شارك فكرتك'}
        </button>
      </form>
    </Modal>
  );
}


import React, { useState, useEffect } from 'react';
import { X, AlertTriangle } from 'lucide-react';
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
      <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-lg shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{title}</h2>
          <button onClick={onClose} className="p-2 -mr-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center">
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

// Confirm Delete Modal
export function ConfirmDeleteModal({ isOpen, onClose, onConfirm, itemName }: { isOpen: boolean, onClose: () => void, onConfirm: () => Promise<void>, itemName: string }) {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm();
      toast.success('تم الحذف بنجاح 🗑️');
      onClose();
    } catch (error) {
      toast.error('حدث خطأ أثناء الحذف');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="تأكيد الحذف">
      <div className="space-y-4">
        <div className="flex items-center gap-3 text-red-600 bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
          <AlertTriangle className="w-6 h-6 shrink-0" />
          <p className="font-semibold">هل أنت متأكد من حذف "{itemName}"؟ لا يمكن التراجع عن هذا الإجراء.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} disabled={loading} className="flex-1 px-4 py-2 min-h-[44px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
            إلغاء
          </button>
          <button onClick={handleConfirm} disabled={loading} className="flex-1 px-4 py-2 min-h-[44px] bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                جاري الحذف...
              </>
            ) : 'نعم، احذف'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

const inputClassName = "w-full min-h-[44px] px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00629B] focus:border-transparent transition-all";
const labelClassName = "block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1";

// Goal Modal (Add / Edit)
export function AddGoalModal({ isOpen, onClose, onSubmit, initialData }: { isOpen: boolean, onClose: () => void, onSubmit: (data: any) => Promise<void>, initialData?: any }) {
  const { users } = useUsers();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ title: '', why: '', owner: '', success: '', progress: 0, status: 'green' });
  const [isOtherOwner, setIsOtherOwner] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
      const userExists = users.some(u => u.name === initialData.owner);
      setIsOtherOwner(!userExists && initialData.owner !== '');
    } else {
      setFormData({ title: '', why: '', owner: '', success: '', progress: 0, status: 'green' });
      setIsOtherOwner(false);
    }
  }, [initialData, isOpen, users]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      toast.success(initialData ? 'تم تعديل الهدف بنجاح 🎯' : 'تمت إضافة الهدف بنجاح 🎯');
      onClose();
    } catch (error) {
      toast.error('حدث خطأ أثناء الحفظ');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "تعديل الهدف" : "إضافة هدف جديد (Goal)"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelClassName}>الهدف (Goal)</label>
          <input required type="text" className={inputClassName} 
            placeholder="مثال: بناء مجتمع تقني فعال"
            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div>
          <label className={labelClassName}>السبب (Why)</label>
          <input required type="text" className={inputClassName} 
            placeholder="مثال: لأن الطالب يبحث عن بيئة تطويرية خارج القاعات الدراسية"
            value={formData.why} onChange={e => setFormData({...formData, why: e.target.value})} />
        </div>
        <div>
          <label className={labelClassName}>المسؤول (Owner)</label>
          <select 
            className={`${inputClassName} mb-2`}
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
            <input required type="text" className={inputClassName} 
              placeholder="اكتب اسم المسؤول..."
              value={formData.owner} onChange={e => setFormData({...formData, owner: e.target.value})} />
          )}
        </div>
        <div>
          <label className={labelClassName}>كيف يبدو النجاح؟ (Success Looks Like)</label>
          <input required type="text" className={inputClassName} 
            placeholder="مثال: تسجيل 300 عضو جديد وحضور 50 عضو لفعالياتنا"
            value={formData.success} onChange={e => setFormData({...formData, success: e.target.value})} />
        </div>
        <button type="submit" disabled={loading} className="w-full bg-[#00629B] text-white py-3 min-h-[44px] flex items-center justify-center gap-2 rounded-lg font-bold hover:bg-[#005180] transition-colors disabled:opacity-50 mt-4">
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              جاري الحفظ...
            </>
          ) : (initialData ? 'حفظ التعديلات' : 'إضافة الهدف')}
        </button>
      </form>
    </Modal>
  );
}

// Project Modal (Add / Edit)
export function AddProjectModal({ isOpen, onClose, onSubmit, initialData }: { isOpen: boolean, onClose: () => void, onSubmit: (data: any) => Promise<void>, initialData?: any }) {
  const { users } = useUsers();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ title: '', goalId: '', owner: '', deadline: '', progress: 0, status: 'yellow', description: '', category: 'فعالية', target: '' });
  const [isOtherOwner, setIsOtherOwner] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
      const userExists = users.some(u => u.name === initialData.owner);
      setIsOtherOwner(!userExists && initialData.owner !== '');
    } else {
      setFormData({ title: '', goalId: '', owner: '', deadline: '', progress: 0, status: 'yellow', description: '', category: 'فعالية', target: '' });
      setIsOtherOwner(false);
    }
  }, [initialData, isOpen, users]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      toast.success(initialData ? 'تم تعديل المشروع بنجاح 🚀' : 'تمت إضافة المشروع بنجاح 🚀');
      onClose();
    } catch (error) {
      toast.error('حدث خطأ أثناء الحفظ');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "تعديل المشروع" : "إضافة مشروع جديد (Project)"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelClassName}>اسم المشروع</label>
          <input required type="text" className={inputClassName} 
            placeholder="مثال: إطلاق منصة IEEE الإلكترونية"
            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div>
          <label className={labelClassName}>شرح المشروع</label>
          <textarea required rows={2} className={inputClassName} 
            placeholder="شرح مختصر للمشروع..."
            value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
        </div>
        <div>
          <label className={labelClassName}>تصنيف المشروع</label>
          <select className={inputClassName}
            value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
            <option value="محاضرة">محاضرة</option>
            <option value="ورشة عمل">ورشة عمل</option>
            <option value="فعالية">فعالية</option>
            <option value="مبادرة">مبادرة</option>
            <option value="أخرى">أخرى</option>
          </select>
        </div>
        <div>
          <label className={labelClassName}>الهدف من المشروع</label>
          <input required type="text" className={inputClassName} 
            placeholder="مثال: زيادة وعي الطلاب بالتقنيات الحديثة"
            value={formData.target} onChange={e => setFormData({...formData, target: e.target.value})} />
        </div>
        <div>
          <label className={labelClassName}>يخدم أي هدف استراتيجي؟</label>
          <input required type="text" className={inputClassName} 
            placeholder="مثال: Digital Presence"
            value={formData.goalId} onChange={e => setFormData({...formData, goalId: e.target.value})} />
        </div>
        <div>
          <label className={labelClassName}>المسؤول (Owner)</label>
          <select 
            className={`${inputClassName} mb-2`}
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
            <input required type="text" className={inputClassName} 
              placeholder="اكتب اسم المسؤول..."
              value={formData.owner} onChange={e => setFormData({...formData, owner: e.target.value})} />
          )}
        </div>
        <div>
          <label className={labelClassName}>الموعد النهائي (Deadline)</label>
          <input required type="text" className={inputClassName} 
            placeholder="مثال: Oct 15"
            value={formData.deadline} onChange={e => setFormData({...formData, deadline: e.target.value})} />
        </div>
        {initialData && (
          <div>
            <label className={labelClassName}>نسبة الإنجاز (Progress %)</label>
            <input required type="number" min="0" max="100" className={inputClassName} 
              value={formData.progress} onChange={e => setFormData({...formData, progress: Number(e.target.value)})} />
          </div>
        )}
        <button type="submit" disabled={loading} className="w-full bg-[#00629B] text-white py-3 min-h-[44px] flex items-center justify-center gap-2 rounded-lg font-bold hover:bg-[#005180] transition-colors disabled:opacity-50 mt-4">
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              جاري الحفظ...
            </>
          ) : (initialData ? 'حفظ التعديلات' : 'إضافة المشروع')}
        </button>
      </form>
    </Modal>
  );
}

// Task Modal (Add / Edit)
export function AddTaskModal({ isOpen, onClose, onSubmit, initialData }: { isOpen: boolean, onClose: () => void, onSubmit: (data: any) => Promise<void>, initialData?: any }) {
  const { users } = useUsers();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ title: '', projectId: '', owner: '', priority: 'Medium', status: 'To Do' });
  const [isOtherOwner, setIsOtherOwner] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
      const userExists = users.some(u => u.name === initialData.owner);
      setIsOtherOwner(!userExists && initialData.owner !== '');
    } else {
      setFormData({ title: '', projectId: '', owner: '', priority: 'Medium', status: 'To Do' });
      setIsOtherOwner(false);
    }
  }, [initialData, isOpen, users]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      toast.success(initialData ? 'تم تعديل المهمة بنجاح ✅' : 'تمت إضافة المهمة بنجاح ✅');
      onClose();
    } catch (error) {
      toast.error('حدث خطأ أثناء الحفظ');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "تعديل المهمة" : "إضافة مهمة جديدة (Task)"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelClassName}>عنوان المهمة</label>
          <input required type="text" className={inputClassName} 
            placeholder="مثال: تصميم واجهة التسجيل للأعضاء الجدد"
            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div>
          <label className={labelClassName}>اسم المشروع التابعة له</label>
          <input required type="text" className={inputClassName} 
            placeholder="مثال: IEEE Platform MVP"
            value={formData.projectId} onChange={e => setFormData({...formData, projectId: e.target.value})} />
        </div>
        <div>
          <label className={labelClassName}>المنفذ (Owner)</label>
          <select 
            className={`${inputClassName} mb-2`}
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
            <input required type="text" className={inputClassName} 
              placeholder="اكتب اسم المنفذ..."
              value={formData.owner} onChange={e => setFormData({...formData, owner: e.target.value})} />
          )}
        </div>
        <div>
          <label className={labelClassName}>الأولوية (Priority)</label>
          <select className={inputClassName}
            value={formData.priority} onChange={e => setFormData({...formData, priority: e.target.value})}>
            <option value="High">عالية (High)</option>
            <option value="Medium">متوسطة (Medium)</option>
            <option value="Low">منخفضة (Low)</option>
          </select>
        </div>
        <button type="submit" disabled={loading} className="w-full bg-[#00629B] text-white py-3 min-h-[44px] flex items-center justify-center gap-2 rounded-lg font-bold hover:bg-[#005180] transition-colors disabled:opacity-50 mt-4">
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              جاري الحفظ...
            </>
          ) : (initialData ? 'حفظ التعديلات' : 'إضافة المهمة')}
        </button>
      </form>
    </Modal>
  );
}

// Idea Modal (Add / Edit)
export function AddIdeaModal({ isOpen, onClose, onSubmit, initialData }: { isOpen: boolean, onClose: () => void, onSubmit: (data: any) => Promise<void>, initialData?: any }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ title: '', description: '', category: 'Events' });

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    } else {
      setFormData({ title: '', description: '', category: 'Events' });
    }
  }, [initialData, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      toast.success(initialData ? 'تم تعديل الفكرة بنجاح 💡' : 'تم إرسال الفكرة لبنك الأفكار 💡');
      onClose();
      if (!initialData) setFormData({ title: '', description: '', category: 'Events' });
    } catch (error) {
      toast.error('حدث خطأ أثناء الحفظ');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "تعديل الفكرة" : "طرح فكرة جديدة (Idea)"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelClassName}>عنوان الفكرة</label>
          <input required type="text" className={inputClassName} 
            placeholder="مثال: هاكاثون الابتكار التقني"
            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div>
          <label className={labelClassName}>وصف الفكرة والقيمة المضافة</label>
          <textarea required rows={4} className={inputClassName} 
            placeholder="اشرح فكرتك ولماذا تعتقد أنها مفيدة..."
            value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
        </div>
        <div>
          <label className={labelClassName}>تصنيف الفكرة (Category)</label>
          <select className={inputClassName}
            value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
            <option value="Events">فعاليات (Events)</option>
            <option value="Workshops">ورش عمل (Workshops)</option>
            <option value="Technical">مشاريع تقنية (Technical)</option>
            <option value="Community">تطوير المجتمع (Community)</option>
            <option value="Other">أخرى (Other)</option>
          </select>
        </div>
        <button type="submit" disabled={loading} className="w-full bg-[#00629B] text-white py-3 min-h-[44px] flex items-center justify-center gap-2 rounded-lg font-bold hover:bg-[#005180] transition-colors disabled:opacity-50 mt-4">
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              جاري الحفظ...
            </>
          ) : (initialData ? 'حفظ التعديلات' : 'شارك فكرتك')}
        </button>
      </form>
    </Modal>
  );
}

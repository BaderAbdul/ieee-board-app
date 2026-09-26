import React, { useState, useEffect, useMemo } from 'react';
import { X, AlertTriangle, Trash2 } from 'lucide-react';
import { useUsers, useGoals, useProjects, useDepartments } from '@/lib/hooks';
import { clsx } from 'clsx';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export function Modal({ isOpen, onClose, title, children }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/50 backdrop-blur-sm" dir="rtl">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-slate-100 shrink-0">
          <h2 className="text-xl font-bold text-slate-900">{title}</h2>
          <button onClick={onClose} className="p-2 -mr-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 overscroll-contain">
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

// Confirm Archive Modal
export function ConfirmArchiveModal({ isOpen, onClose, onConfirm, itemName }: { isOpen: boolean, onClose: () => void, onConfirm: () => Promise<void>, itemName: string }) {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm();
      toast.success('تمت الأرشفة بنجاح 📦');
      onClose();
    } catch (error) {
      toast.error('حدث خطأ أثناء الأرشفة');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="تأكيد الأرشفة">
      <div className="space-y-4">
        <div className="flex items-center gap-3 text-orange-600 bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg">
          <AlertTriangle className="w-6 h-6 shrink-0" />
          <p className="font-semibold">هل أنت متأكد من أرشفة "{itemName}"؟ سيتم إخفاؤه من القائمة ويمكنك استعادته من لوحة الإدارة.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} disabled={loading} className="flex-1 px-4 py-2 min-h-[44px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
            إلغاء
          </button>
          <button onClick={handleConfirm} disabled={loading} className="flex-1 px-4 py-2 min-h-[44px] bg-orange-600 text-white font-bold rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                جاري الأرشفة...
              </>
            ) : 'نعم، أرشف'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

const inputClassName = "w-full min-h-[44px] px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#00629B] focus:border-transparent transition-all";
const labelClassName = "block text-sm font-bold text-slate-700 mb-1.5";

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
  const { goals } = useGoals();
  const { departments } = useDepartments();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<{
    title: string; goalIds: string[]; owners: string[]; departmentIds: string[]; deadline: string;
    progress: number; status: string; description: string; category: string; target: string;
  }>({ title: '', goalIds: [], owners: [], departmentIds: [], deadline: '', progress: 0, status: 'yellow', description: '', category: 'فعالية', target: '' });
  
  const [showGoalsDropdown, setShowGoalsDropdown] = useState(false);
  const [showOwnersDropdown, setShowOwnersDropdown] = useState(false);
  const [showDepartmentsDropdown, setShowDepartmentsDropdown] = useState(false);

  useEffect(() => {
    if (initialData) {
      const parsedGoalIds = initialData.goalIds || (initialData.goalId ? [initialData.goalId] : []);
      const parsedOwners = initialData.owners || (initialData.owner ? [initialData.owner] : []);
      const parsedDepartments = initialData.departmentIds || (initialData.department ? [initialData.department] : []);
      setFormData({
        ...initialData,
        goalIds: parsedGoalIds,
        owners: parsedOwners,
        departmentIds: parsedDepartments
      });
    } else {
      setFormData({ title: '', goalIds: [], owners: [], departmentIds: [], deadline: '', progress: 0, status: 'yellow', description: '', category: 'فعالية', target: '' });
    }
  }, [initialData, isOpen]);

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

  const toggleGoal = (goalTitle: string) => {
    setFormData(prev => ({
      ...prev,
      goalIds: prev.goalIds.includes(goalTitle) 
        ? prev.goalIds.filter(id => id !== goalTitle) 
        : [...prev.goalIds, goalTitle]
    }));
  };

  const toggleOwner = (ownerName: string) => {
    setFormData(prev => ({
      ...prev,
      owners: prev.owners.includes(ownerName) 
        ? prev.owners.filter(name => name !== ownerName) 
        : [...prev.owners, ownerName]
    }));
  };

  const toggleDepartment = (deptId: string) => {
    setFormData(prev => ({
      ...prev,
      departmentIds: prev.departmentIds.includes(deptId) 
        ? prev.departmentIds.filter(id => id !== deptId) 
        : [...prev.departmentIds, deptId]
    }));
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
        
        {/* Goals Multi-select */}
        <div className="relative">
          <label className={labelClassName}>يخدم أي هدف استراتيجي؟ (يمكن اختيار أكثر من هدف)</label>
          <div 
            className={`${inputClassName} min-h-[44px] flex items-center flex-wrap gap-1 cursor-pointer`}
            onClick={() => setShowGoalsDropdown(!showGoalsDropdown)}
          >
            {formData.goalIds.length === 0 && <span className="text-slate-400">اختر الأهداف...</span>}
            {formData.goalIds.map(gId => (
              <span key={gId} className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-md">{gId}</span>
            ))}
          </div>
          {showGoalsDropdown && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
              {goals.map(g => (
                <div 
                  key={g.id} 
                  className="px-4 py-2 hover:bg-slate-50 flex items-center gap-2 cursor-pointer border-b border-slate-50 last:border-0"
                  onClick={() => toggleGoal(g.title)}
                >
                  <input type="checkbox" checked={formData.goalIds.includes(g.title)} readOnly className="w-4 h-4 text-[#00629B] rounded focus:ring-[#00629B]" />
                  <span className="text-sm text-slate-700">{g.title}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Owners Multi-select */}
        <div className="relative">
          <label className={labelClassName}>المسؤولون (Owners) - يمكن اختيار أكثر من مسؤول</label>
          <div 
            className={`${inputClassName} min-h-[44px] flex items-center flex-wrap gap-1 cursor-pointer`}
            onClick={() => setShowOwnersDropdown(!showOwnersDropdown)}
          >
            {formData.owners.length === 0 && <span className="text-slate-400">اختر المسؤولين...</span>}
            {formData.owners.map(owner => (
              <span key={owner} className="bg-slate-100 text-slate-800 text-xs px-2 py-1 rounded-md">{owner}</span>
            ))}
          </div>
          {showOwnersDropdown && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
              {users.map(u => (
                <div 
                  key={u.id} 
                  className="px-4 py-2 hover:bg-slate-50 flex items-center gap-2 cursor-pointer border-b border-slate-50 last:border-0"
                  onClick={() => toggleOwner(u.name)}
                >
                  <input type="checkbox" checked={formData.owners.includes(u.name)} readOnly className="w-4 h-4 text-[#00629B] rounded focus:ring-[#00629B]" />
                  <span className="text-sm text-slate-700">{u.name} - {u.position}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Departments Multi-select */}
        <div className="relative">
          <label className={labelClassName}>الأقسام المسؤولة (Departments) - يمكن اختيار أكثر من قسم</label>
          <div 
            className={`${inputClassName} min-h-[44px] flex items-center flex-wrap gap-1 cursor-pointer`}
            onClick={() => setShowDepartmentsDropdown(!showDepartmentsDropdown)}
          >
            {formData.departmentIds.length === 0 && <span className="text-slate-400">اختر الأقسام...</span>}
            {formData.departmentIds.map(deptId => {
              const dept = departments.find(d => d.id === deptId);
              return <span key={deptId} className="bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded-md">{dept?.name || deptId}</span>;
            })}
          </div>
          {showDepartmentsDropdown && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
              {departments.map(d => (
                <div 
                  key={d.id} 
                  className="px-4 py-2 hover:bg-slate-50 flex items-center gap-2 cursor-pointer border-b border-slate-50 last:border-0"
                  onClick={() => toggleDepartment(d.id)}
                >
                  <input type="checkbox" checked={formData.departmentIds.includes(d.id)} readOnly className="w-4 h-4 text-[#00629B] rounded focus:ring-[#00629B]" />
                  <span className="text-sm text-slate-700">{d.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className={labelClassName}>الموعد النهائي</label>
          <input required type="date" className={inputClassName} 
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

// Task Details Modal (Read-only view)
export function TaskDetailsModal({ isOpen, onClose, task, departments, projects, users, onUpdateTask, currentUserRole, currentUserName }: { isOpen: boolean, onClose: () => void, task: any, departments: any[], projects: any[], users: any[], onUpdateTask?: (id: string, data: any) => Promise<void>, currentUserRole?: string, currentUserName?: string }) {
  if (!task) return null;

  const [linkInput, setLinkInput] = useState(task.submissionLink || '');
  const [isSavingLink, setIsSavingLink] = useState(false);

  useEffect(() => {
    setLinkInput(task.submissionLink || '');
  }, [task]);

  const handleSaveLink = async () => {
    if (onUpdateTask) {
      setIsSavingLink(true);
      try {
        await onUpdateTask(task.id, { submissionLink: linkInput });
        toast.success('تم حفظ الرابط بنجاح');
      } catch (error) {
        toast.error('حدث خطأ أثناء حفظ الرابط');
      }
      setIsSavingLink(false);
    }
  };

  const handleRemoveOwner = async (ownerName: string) => {
    if (onUpdateTask) {
      const newOwners = (task.owners || (task.owner ? [task.owner] : [])).filter((o: string) => o !== ownerName);
      try {
        await onUpdateTask(task.id, { owners: newOwners, owner: newOwners.length > 0 ? newOwners[0] : null });
        toast.success(`تمت إزالة ${ownerName} من المهمة`);
      } catch (error) {
        toast.error('حدث خطأ أثناء الإزالة');
      }
    }
  };

  const isAssignedToMe = (task.owners || []).includes(currentUserName) || task.owner === currentUserName;
  const canEdit = currentUserRole === 'admin' || currentUserRole === 'leader' || isAssignedToMe;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="تفاصيل المهمة">
      <div className="space-y-6">
        <div>
          <h3 className="text-xl font-bold text-slate-900 mb-3">{task.title}</h3>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className={clsx("text-xs font-bold px-3 py-1 rounded-md uppercase tracking-wider border", 
              task.priority === 'High' ? 'text-red-600 bg-red-50 border-red-200' : 
              task.priority === 'Medium' ? 'text-yellow-600 bg-yellow-50 border-yellow-200' : 
              'text-slate-600 bg-slate-50 border-slate-200'
            )}>
              {task.priority}
            </span>
            <span className="text-xs font-bold px-3 py-1 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
              الحالة: {task.status}
            </span>
          </div>
        </div>

        {task.description && (
          <div>
            <h4 className="text-sm font-bold text-slate-700 mb-2">الوصف</h4>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-sm text-slate-700 whitespace-pre-wrap">
              {task.description}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-sm font-bold text-slate-700 mb-2">المسؤولين</h4>
            <div className="flex flex-wrap gap-2">
              {(task.owners || (task.owner ? [task.owner] : [])).map((ownerName: string, idx: number) => {
                const user = users.find(u => u.name === ownerName);
                return (
                  <div key={idx} className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 p-2 rounded-lg shadow-sm w-full">
                    <span className="text-xs font-bold text-slate-700">{ownerName}</span>
                    {canEdit && onUpdateTask && (
                      <button onClick={() => handleRemoveOwner(ownerName)} className="text-slate-400 hover:text-red-500 transition-colors p-1" title="إزالة من المهمة">
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 mb-2">المسار / القسم</h4>
            <div className="flex flex-wrap gap-2">
              {(task.departmentIds || []).map((deptId: string, idx: number) => {
                const dept = departments.find(d => d.id === deptId);
                return (
                  <span key={idx} className="bg-purple-50 text-purple-700 text-xs font-bold px-3 py-2 rounded-lg border border-purple-100 w-full">
                    {dept?.name || deptId}
                  </span>
                );
              })}
            </div>
          </div>

          {task.projectId && (
            <div>
              <h4 className="text-sm font-bold text-slate-700 mb-2">المشروع المرتبط</h4>
              <div className="bg-blue-50 p-2 rounded-lg border border-blue-100 text-xs font-bold text-blue-800 w-full flex items-center gap-2">
                📁 {projects.find(p => p.id === task.projectId || p.title === task.projectId)?.title || task.projectId}
              </div>
            </div>
          )}

          {task.deadline && (
            <div>
              <h4 className="text-sm font-bold text-slate-700 mb-2">الموعد النهائي</h4>
              <div className="bg-orange-50 p-2 rounded-lg border border-orange-100 text-xs font-bold text-orange-800 w-full flex items-center gap-2">
                📅 {task.deadline}
              </div>
            </div>
          )}

          <div className="col-span-1 md:col-span-2">
            <h4 className="text-sm font-bold text-slate-700 mb-2">رابط التسليم (Submission Link)</h4>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={linkInput}
                onChange={(e) => setLinkInput(e.target.value)}
                placeholder="ضع رابط التسليم هنا (يمكن وضع أكثر من رابط مفصولة بمسافة)"
                disabled={!canEdit || isSavingLink}
                className="flex-1 bg-slate-50 border border-slate-200 p-2 rounded-lg text-sm text-slate-700 focus:outline-none focus:border-[#00629B]"
              />
              {canEdit && onUpdateTask && (
                <button
                  onClick={handleSaveLink}
                  disabled={isSavingLink}
                  className="px-4 py-2 bg-[#00629B] text-white text-sm font-bold rounded-lg hover:bg-[#005180] transition-colors disabled:opacity-50"
                >
                  {isSavingLink ? 'جاري الحفظ...' : 'حفظ'}
                </button>
              )}
            </div>
            {task.submissionLink && (
              <div className="mt-2 flex flex-wrap gap-2">
                {task.submissionLink.split(' ').map((link: string, i: number) => {
                  if (!link.trim()) return null;
                  const url = link.startsWith('http') ? link : `https://${link}`;
                  return (
                    <a key={i} href={url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded hover:underline break-all">
                      {url}
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button onClick={onClose} className="px-6 py-2 bg-slate-100 text-slate-700 font-bold rounded-lg hover:bg-slate-200 transition-colors">
            إغلاق
          </button>
        </div>
      </div>
    </Modal>
  );
}

// Task Modal (Add / Edit)
export function AddTaskModal({ isOpen, onClose, onSubmit, initialData, onDelete }: { isOpen: boolean, onClose: () => void, onSubmit: (data: any) => Promise<void>, initialData?: any, onDelete?: () => void }) {
  const { users } = useUsers();
  const { projects } = useProjects();
  const { departments } = useDepartments();
  const { profile } = useAuth();
  const isMember = profile?.role === 'user' || profile?.role === 'member';
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<{
    title: string; description: string; deadline: string; projectId: string; owners: string[]; departmentIds: string[]; priority: string; status: string;
  }>({ title: '', description: '', deadline: '', projectId: '', owners: [], departmentIds: [], priority: 'Medium', status: 'To Do' });
  
  const [showOwnersDropdown, setShowOwnersDropdown] = useState(false);
  const [showDepartmentsDropdown, setShowDepartmentsDropdown] = useState(false);
  const [isOtherProject, setIsOtherProject] = useState(false);

  useEffect(() => {
    if (initialData) {
      const parsedOwners = initialData.owners || (initialData.owner ? [initialData.owner] : []);
      const parsedDepartments = initialData.departmentIds || (initialData.department ? [initialData.department] : []);
      setFormData({
        ...initialData,
        owners: parsedOwners,
        departmentIds: parsedDepartments
      });
      const projectExists = projects.some(p => p.title === initialData.projectId);
      setIsOtherProject(!projectExists && initialData.projectId !== '');
    } else {
      const initialDepts = profile?.role === 'manager' ? (profile.areas || (profile.area ? [profile.area] : [])) : [];
      setFormData({ title: '', description: '', deadline: '', projectId: '', owners: [], departmentIds: initialDepts, priority: 'Medium', status: 'To Do' });
      setIsOtherProject(false);
    }
  }, [initialData, isOpen, projects, profile]);

  const filteredUsers = useMemo(() => {
    if (profile?.role === 'admin') return users;
    if (profile?.role === 'manager') {
      const leaderDepts = profile.areas || (profile.area ? [profile.area] : []);
      return users.filter((u: any) => (u.areas || (u.area ? [u.area] : [])).some((d: string) => leaderDepts.includes(d)) || u.id === profile.id);
    }
    return users;
  }, [users, profile]);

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

  const toggleOwner = (ownerName: string) => {
    setFormData(prev => ({
      ...prev,
      owners: prev.owners.includes(ownerName) 
        ? prev.owners.filter(name => name !== ownerName) 
        : [...prev.owners, ownerName]
    }));
  };

  const toggleDepartment = (deptId: string) => {
    setFormData(prev => ({
      ...prev,
      departmentIds: prev.departmentIds.includes(deptId) 
        ? prev.departmentIds.filter(id => id !== deptId) 
        : [...prev.departmentIds, deptId]
    }));
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "تعديل المهمة" : "إضافة مهمة جديدة (Task)"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelClassName}>عنوان المهمة</label>
          <input required type="text" className={inputClassName} 
            disabled={isMember}
            placeholder="مثال: تصميم واجهة التسجيل للأعضاء الجدد"
            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div>
          <label className={labelClassName}>تفاصيل المهمة (اختياري)</label>
          <textarea rows={2} className={inputClassName} 
            disabled={isMember}
            placeholder="أضف تفاصيل أكثر عن المهمة..."
            value={formData.description || ''} onChange={e => setFormData({...formData, description: e.target.value})} />
        </div>
        <div>
          <label className={labelClassName}>المشروع التابعة له</label>
          <select 
            className={`${inputClassName} mb-2`}
            value={isOtherProject ? 'other' : formData.projectId}
            onChange={(e) => {
              if (e.target.value === 'other') {
                setIsOtherProject(true);
                setFormData({...formData, projectId: ''});
              } else {
                setIsOtherProject(false);
                setFormData({...formData, projectId: e.target.value});
              }
            }}
          >
            <option value="" disabled>اختر المشروع...</option>
            {projects.map(p => (
              <option key={p.id} value={p.title}>{p.title}</option>
            ))}
            <option value="other">مشروع آخر (كتابة يدوية)</option>
          </select>
          {isOtherProject && (
            <input required type="text" className={inputClassName} 
              placeholder="مثال: IEEE Platform MVP"
              value={formData.projectId} onChange={e => setFormData({...formData, projectId: e.target.value})} />
          )}
        </div>
        {/* Owners Multi-select */}
        <div className="relative">
          <label className={labelClassName}>المنفذون - يمكن اختيار أكثر من منفذ</label>
          <div 
            className={`${inputClassName} min-h-[44px] flex items-center flex-wrap gap-1 cursor-pointer`}
            onClick={() => setShowOwnersDropdown(!showOwnersDropdown)}
          >
            {formData.owners.length === 0 && <span className="text-slate-400">اختر المنفذين...</span>}
            {formData.owners.map(owner => (
              <span key={owner} className="bg-slate-100 text-slate-800 text-xs px-2 py-1 rounded-md">{owner}</span>
            ))}
          </div>
          {showOwnersDropdown && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
              {filteredUsers.map((u: any) => (
                <div 
                  key={u.id} 
                  className="px-4 py-2 hover:bg-slate-50 flex items-center gap-2 cursor-pointer border-b border-slate-50 last:border-0"
                  onClick={() => toggleOwner(u.name)}
                >
                  <input type="checkbox" checked={formData.owners.includes(u.name)} readOnly className="w-4 h-4 text-[#00629B] rounded focus:ring-[#00629B]" />
                  <span className="text-sm text-slate-700">{u.name} - {u.position}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Departments Multi-select */}
        <div className="relative">
          <label className={labelClassName}>الأقسام المسؤولة - يمكن اختيار أكثر من قسم</label>
          <div 
            className={`${inputClassName} min-h-[44px] flex items-center flex-wrap gap-1 cursor-pointer`}
            onClick={() => setShowDepartmentsDropdown(!showDepartmentsDropdown)}
          >
            {formData.departmentIds.length === 0 && <span className="text-slate-400">اختر الأقسام...</span>}
            {formData.departmentIds.map(deptId => {
              const dept = departments.find(d => d.id === deptId);
              return <span key={deptId} className="bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded-md">{dept?.name || deptId}</span>;
            })}
          </div>
          {showDepartmentsDropdown && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
              {departments.map(d => (
                <div 
                  key={d.id} 
                  className="px-4 py-2 hover:bg-slate-50 flex items-center gap-2 cursor-pointer border-b border-slate-50 last:border-0"
                  onClick={() => toggleDepartment(d.id)}
                >
                  <input type="checkbox" checked={formData.departmentIds.includes(d.id)} readOnly className="w-4 h-4 text-[#00629B] rounded focus:ring-[#00629B]" />
                  <span className="text-sm text-slate-700">{d.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div>
          <label className={labelClassName}>الموعد النهائي (Deadline) (اختياري)</label>
          <input type="date" className={inputClassName} 
            value={formData.deadline || ''} onChange={e => setFormData({...formData, deadline: e.target.value})} />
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
        <div className="flex items-center gap-3 mt-4">
          <button type="submit" disabled={loading} className="flex-1 bg-[#00629B] text-white py-3 min-h-[44px] flex items-center justify-center gap-2 rounded-lg font-bold hover:bg-[#005180] transition-colors disabled:opacity-50">
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                جاري الحفظ...
              </>
            ) : (initialData ? 'حفظ التعديلات' : 'إضافة المهمة')}
          </button>
          {initialData && onDelete && (
            <button 
              type="button" 
              onClick={onDelete} 
              disabled={loading}
              className="px-4 py-3 min-h-[44px] flex items-center justify-center gap-2 bg-red-50 text-red-600 rounded-lg font-bold hover:bg-red-100 transition-colors disabled:opacity-50"
              title="أرشفة المهمة"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          )}
        </div>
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

// Handoff Modal (Add / Edit)
export function AddHandoffModal({ isOpen, onClose, onSubmit, initialData }: { isOpen: boolean, onClose: () => void, onSubmit: (data: any) => Promise<void>, initialData?: any }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ title: '', fromDepartment: '', toDepartment: '', deadline: '', notes: '' });
  const { departments } = useDepartments();

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    } else {
      setFormData({ title: '', fromDepartment: '', toDepartment: '', deadline: '', notes: '' });
    }
  }, [initialData, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      toast.success(initialData ? 'تم التعديل بنجاح' : 'تم إضافة التسليمة بنجاح');
      onClose();
    } catch (error) {
      toast.error('حدث خطأ أثناء الحفظ');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "تعديل التسليمة" : "إضافة تسليمة بين الأقسام (Handoff)"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelClassName}>ما الذي يتم تسليمه؟ (WHAT)</label>
          <input required type="text" className={inputClassName} 
            placeholder="مثال: تصاميم هوية الفعالية"
            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelClassName}>من القسم المرسل؟ (FROM)</label>
            <select required className={inputClassName}
              value={formData.fromDepartment} onChange={e => setFormData({...formData, fromDepartment: e.target.value})}>
              <option value="" disabled>اختر...</option>
              {departments.map(d => <option key={`from-${d.id}`} value={d.name}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClassName}>إلى القسم المستلم؟ (TO)</label>
            <select required className={inputClassName}
              value={formData.toDepartment} onChange={e => setFormData({...formData, toDepartment: e.target.value})}>
              <option value="" disabled>اختر...</option>
              {departments.map(d => <option key={`to-${d.id}`} value={d.name}>{d.name}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className={labelClassName}>ما الموعد النهائي؟ (WHEN)</label>
          <input required type="date" className={inputClassName} 
            value={formData.deadline} onChange={e => setFormData({...formData, deadline: e.target.value})} />
        </div>
        <div>
          <label className={labelClassName}>تعليمات أو سياق إضافي (NOTE)</label>
          <textarea rows={3} className={inputClassName} 
            placeholder="ملاحظات مهمة للقسم المستلم..."
            value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} />
        </div>
        <button type="submit" disabled={loading} className="w-full bg-[#00629B] text-white py-3 min-h-[44px] flex items-center justify-center gap-2 rounded-lg font-bold hover:bg-[#005180] transition-colors disabled:opacity-50 mt-4">
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              جاري الحفظ...
            </>
          ) : (initialData ? 'حفظ التعديلات' : 'إضافة التسليمة')}
        </button>
      </form>
    </Modal>
  );
}

// Document Modal (Add)
export function AddDocumentModal({ isOpen, onClose, onSubmit }: { isOpen: boolean, onClose: () => void, onSubmit: (data: any) => Promise<void> }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ title: '', url: '', category: 'Handbook' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      toast.success('تم إضافة الوثيقة بنجاح');
      onClose();
      setFormData({ title: '', url: '', category: 'Handbook' });
    } catch (error) {
      toast.error('حدث خطأ أثناء الحفظ');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="إضافة وثيقة للموارد (Resource Document)">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelClassName}>عنوان الوثيقة</label>
          <input required type="text" className={inputClassName} 
            placeholder="مثال: القواعد الإرشادية"
            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div>
          <label className={labelClassName}>رابط الوثيقة (URL)</label>
          <input required type="url" className={inputClassName} 
            placeholder="https://..."
            value={formData.url} onChange={e => setFormData({...formData, url: e.target.value})} />
        </div>
        <div>
          <label className={labelClassName}>التصنيف (Category)</label>
          <select className={inputClassName}
            value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
            <option value="Handbook">دليل (Handbook)</option>
            <option value="Template">نموذج (Template)</option>
            <option value="Policy">سياسة (Policy)</option>
            <option value="Other">أخرى (Other)</option>
          </select>
        </div>
        <button type="submit" disabled={loading} className="w-full bg-[#00629B] text-white py-3 min-h-[44px] flex items-center justify-center gap-2 rounded-lg font-bold hover:bg-[#005180] transition-colors disabled:opacity-50 mt-4">
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              جاري الحفظ...
            </>
          ) : 'إضافة الوثيقة'}
        </button>
      </form>
    </Modal>
  );
}

// Department Modal

import * as LucideIcons from 'lucide-react';

export const DynamicIcon = ({ name, className }: { name?: string, className?: string }) => {
  const IconComponent = (LucideIcons as any)[name || 'LayoutGrid'];
  if (!IconComponent) return null;
  return <IconComponent className={className} />;
};

export function AddDepartmentModal({ isOpen, onClose, onSubmit, initialData }: { isOpen: boolean, onClose: () => void, onSubmit: (data: any) => Promise<void>, initialData?: any }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '', icon: 'LayoutGrid', color: 'purple', type: 'specialized' });

  const availableIcons = ['LayoutGrid', 'Users', 'Code', 'Laptop', 'Camera', 'Brush', 'Megaphone', 'Globe', 'Cpu', 'Layers', 'Video', 'PenTool', 'Briefcase', 'Shield', 'Zap', 'Star'];
  const availableColors = ['blue', 'purple', 'green', 'orange', 'red', 'pink', 'teal'];

  useEffect(() => {
    if (initialData) {
      setFormData({ ...initialData, icon: initialData.icon || 'LayoutGrid', color: initialData.color || 'purple', type: initialData.type || 'specialized' });
    } else {
      setFormData({ name: '', description: '', icon: 'LayoutGrid', color: 'purple', type: 'specialized' });
    }
  }, [initialData, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      toast.success(initialData ? 'تم تعديل القسم بنجاح' : 'تمت إضافة القسم بنجاح');
      onClose();
    } catch (error) {
      toast.error('حدث خطأ أثناء الحفظ');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "تعديل القسم" : "إضافة قسم جديد"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">اسم القسم</label>
          <input required type="text" className="w-full min-h-[44px] px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00629B] focus:border-transparent transition-all" 
            placeholder="مثال: الإدارة التنظيمية"
            value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">وصف القسم (اختياري)</label>
          <textarea rows={3} className="w-full min-h-[44px] px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00629B] focus:border-transparent transition-all" 
            placeholder="وصف مختصر لدور القسم..."
            value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">نوع القسم (لتصنيفه في صفحة الفريق)</label>
          <select 
            className="w-full min-h-[44px] px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00629B] focus:border-transparent transition-all"
            value={formData.type}
            onChange={e => setFormData({...formData, type: e.target.value})}
          >
            <option value="specialized">قسم تخصصي (Specialized)</option>
            <option value="administrative">قسم إداري (Administrative)</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">اللون المميز</label>
          <div className="flex flex-wrap gap-2">
            {availableColors.map(c => (
              <button 
                key={c} 
                type="button"
                onClick={() => setFormData({...formData, color: c})}
                className={`w-8 h-8 rounded-full border-2 transition-transform ${formData.color === c ? 'scale-110 border-slate-700 dark:border-slate-300' : 'border-transparent hover:scale-105'}`}
                style={{ 
                  backgroundColor: c === 'blue' ? '#3b82f6' : c === 'green' ? '#22c55e' : c === 'orange' ? '#f97316' : c === 'red' ? '#ef4444' : c === 'pink' ? '#ec4899' : c === 'teal' ? '#14b8a6' : '#a855f7'
                }}
              />
            ))}
          </div>
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">أيقونة القسم</label>
          <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
            {availableIcons.map(iconName => (
              <button 
                key={iconName} 
                type="button"
                onClick={() => setFormData({...formData, icon: iconName})}
                className={`p-2 rounded-lg transition-colors flex items-center justify-center min-h-[44px] min-w-[44px] ${formData.icon === iconName ? 'bg-blue-100 text-blue-700 border border-blue-200' : 'text-slate-600 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-700 border border-transparent'}`}
                title={iconName}
              >
                <DynamicIcon name={iconName} className="w-5 h-5" />
              </button>
            ))}
          </div>
        </div>
        <button type="submit" disabled={loading} className="w-full bg-[#00629B] text-white py-3 min-h-[44px] flex items-center justify-center gap-2 rounded-lg font-bold hover:bg-[#005180] transition-colors disabled:opacity-50 mt-4">
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              جاري الحفظ...
            </>
          ) : (initialData ? 'حفظ التعديلات' : 'إضافة القسم')}
        </button>
      </form>
    </Modal>
  );
}

// Submit Deliverable Modal
export function SubmitDeliverableModal({ isOpen, onClose, onSubmit, isSubmitting }: { isOpen: boolean, onClose: () => void, onSubmit: (data: any) => Promise<void>, isSubmitting: boolean }) {
  const [type, setType] = useState<'link' | 'file' | 'text'>('link');
  const [linkUrl, setLinkUrl] = useState('');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (isOpen) {
      setType('link');
      setLinkUrl('');
      setText('');
      setFile(null);
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (type === 'link' && !linkUrl) return toast.error('يرجى إدخال الرابط');
    if (type === 'file' && !file) return toast.error('يرجى إرفاق ملف');
    if (type === 'text' && !text) return toast.error('يرجى كتابة النص');

    await onSubmit({
      submissionType: type,
      linkUrl: type === 'link' ? linkUrl : '',
      submissionText: type === 'text' ? text : '',
      file: type === 'file' ? file : null
    });
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="تسليم العمل">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button type="button" onClick={() => setType('link')} className={`flex-1 py-2 text-sm font-semibold rounded-md transition-colors min-h-[44px] ${type === 'link' ? 'bg-white dark:bg-slate-700 text-[#00629B] shadow' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}>
            🔗 رابط
          </button>
          <button type="button" onClick={() => setType('file')} className={`flex-1 py-2 text-sm font-semibold rounded-md transition-colors min-h-[44px] ${type === 'file' ? 'bg-white dark:bg-slate-700 text-[#00629B] shadow' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}>
            📁 ملف
          </button>
          <button type="button" onClick={() => setType('text')} className={`flex-1 py-2 text-sm font-semibold rounded-md transition-colors min-h-[44px] ${type === 'text' ? 'bg-white dark:bg-slate-700 text-[#00629B] shadow' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}>
            📝 نص
          </button>
        </div>

        <div>
          {type === 'link' && (
            <div>
              <label className={labelClassName}>رابط العمل (Figma, Drive, وغيرها)</label>
              <input type="url" className={inputClassName} placeholder="https://..." value={linkUrl} onChange={e => setLinkUrl(e.target.value)} dir="ltr" />
            </div>
          )}
          
          {type === 'file' && (
            <div>
              <label className={labelClassName}>إرفاق ملف</label>
              <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg p-6 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 transition-colors cursor-pointer" onClick={() => document.getElementById('deliverable-file')?.click()}>
                <input id="deliverable-file" type="file" className="hidden" onChange={e => setFile(e.target.files?.[0] || null)} />
                <span className="text-2xl mb-2">📁</span>
                <span className="text-slate-600 dark:text-slate-400 font-medium">{file ? file.name : 'اضغط لاختيار ملف'}</span>
              </div>
            </div>
          )}

          {type === 'text' && (
            <div>
              <label className={labelClassName}>ملاحظة أو نص التسليم</label>
              <textarea rows={4} className={inputClassName} placeholder="اكتب تفاصيل التسليم هنا..." value={text} onChange={e => setText(e.target.value)} />
            </div>
          )}
        </div>

        <button type="submit" disabled={isSubmitting} className="w-full bg-[#00629B] text-white py-3 min-h-[44px] flex items-center justify-center gap-2 rounded-lg font-bold hover:bg-[#005180] transition-colors disabled:opacity-50">
          {isSubmitting ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              جاري التسليم...
            </>
          ) : 'اعتماد التسليم'}
        </button>
      </form>
    </Modal>
  );
}

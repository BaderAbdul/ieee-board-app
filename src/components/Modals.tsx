import React, { useState, useEffect, useMemo, useRef, useId } from 'react';
import { X, AlertTriangle, Trash2 } from 'lucide-react';
import { useUsers, useGoals, useProjects, useDepartments } from '@/lib/hooks';
import { clsx } from 'clsx';
import toast from 'react-hot-toast';
import type { Goal, Project, Task, Department, UserProfile, Idea, ProjectHandoff, AppDocument } from '@/lib/hooks';
import { useAuth } from '@/context/AuthContext';
import { calendarStatus } from '@/lib/calendar-utils';

export interface DeliverableSubmission {
  submissionType: 'link' | 'file' | 'text';
  linkUrl?: string; submissionText?: string; file?: File | null;
}

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export function Modal({ isOpen, onClose, title, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, [isOpen]);

  if (!isOpen) return null;
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-modal="true"
      className="fixed inset-0 m-auto w-full max-w-xl max-h-[100dvh] bg-transparent p-4 sm:p-6 backdrop:bg-slate-900/50 backdrop:backdrop-blur-sm"
      dir="rtl"
      onKeyDown={(event) => {
        if (event.key !== 'Tab') return;
        const controls = [...event.currentTarget.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex="0"]',
        )].filter(element => element.getClientRects().length > 0);
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault(); last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault(); first?.focus();
        }
      }}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="bg-white rounded-2xl w-full shadow-xl flex flex-col max-h-[85dvh]">
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-slate-100 shrink-0">
          <h2 id={titleId} className="text-xl font-bold text-slate-900">{title}</h2>
          <button type="button" aria-label="إغلاق النافذة" onClick={onClose} className="p-2 rounded-full text-slate-500 hover:bg-slate-100 min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 overscroll-contain">{children}</div>
      </div>
    </dialog>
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
    } catch {
      toast.error('حدث خطأ أثناء الحذف');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="تأكيد الحذف">
      <div className="space-y-4">
        <div className="flex items-center gap-3 text-red-600 bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
          <AlertTriangle className="w-6 h-6 shrink-0" />
          <p className="font-semibold">هل أنت متأكد من حذف &quot;{itemName}&quot;؟ لا يمكن التراجع عن هذا الإجراء.</p>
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
    } catch {
      toast.error('حدث خطأ أثناء الأرشفة');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="تأكيد الأرشفة">
      <div className="space-y-4">
        <div className="flex items-center gap-3 text-orange-600 bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg">
          <AlertTriangle className="w-6 h-6 shrink-0" />
          <p className="font-semibold">هل أنت متأكد من أرشفة &quot;{itemName}&quot;؟ سيتم إخفاؤه من القائمة ويمكنك استعادته من لوحة الإدارة.</p>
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
export function AddGoalModal(props: React.ComponentProps<typeof AddGoalModalContent>) {
  return props.isOpen ? <AddGoalModalContent key={props.initialData?.id || 'new'} {...props} /> : null;
}

function AddGoalModalContent({ isOpen, onClose, onSubmit, initialData }: { isOpen: boolean, onClose: () => void, onSubmit: (data: Omit<Goal, 'id' | 'createdAt'>) => Promise<void>, initialData?: Goal }) {
  const { users } = useUsers();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Omit<Goal, 'id' | 'createdAt'>>(() => initialData || { title: '', why: '', owner: '', success: '', progress: 0, status: 'green' });
  const [otherOwnerRequested, setIsOtherOwner] = useState(false);
  const isOtherOwner = otherOwnerRequested || Boolean(formData.owner && !users.some(u => u.name === formData.owner));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      toast.success(initialData ? 'تم تعديل الهدف بنجاح 🎯' : 'تمت إضافة الهدف بنجاح 🎯');
      onClose();
    } catch {
      toast.error('حدث خطأ أثناء الحفظ');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "تعديل الهدف" : "إضافة هدف جديد (Goal)"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="components-field-1" className={labelClassName}>الهدف (Goal)</label>
          <input id="components-field-1" required type="text" className={inputClassName}
            placeholder="مثال: بناء مجتمع تقني فعال"
            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div>
          <label htmlFor="components-field-2" className={labelClassName}>السبب (Why)</label>
          <input id="components-field-2" required type="text" className={inputClassName}
            placeholder="مثال: لأن الطالب يبحث عن بيئة تطويرية خارج القاعات الدراسية"
            value={formData.why} onChange={e => setFormData({...formData, why: e.target.value})} />
        </div>
        <div>
          <label htmlFor="components-field-3" className={labelClassName}>المسؤول (Owner)</label>
          <select id="components-field-3"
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
          <label htmlFor="components-field-4" className={labelClassName}>كيف يبدو النجاح؟ (Success Looks Like)</label>
          <input id="components-field-4" required type="text" className={inputClassName}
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
export function AddProjectModal(props: React.ComponentProps<typeof AddProjectModalContent>) {
  return props.isOpen ? <AddProjectModalContent key={props.initialData?.id || 'new'} {...props} /> : null;
}

function AddProjectModalContent({ isOpen, onClose, onSubmit, initialData }: { isOpen: boolean, onClose: () => void, onSubmit: (data: Omit<Project, 'id' | 'createdAt'>) => Promise<void>, initialData?: Project }) {
  const { users } = useUsers();
  const { goals } = useGoals();
  const { departments } = useDepartments();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Omit<Project, 'id' | 'createdAt'> & { goalIds: string[]; owners: string[]; departmentIds: string[] }>(() => ({ title: '', description: '', deadline: '', progress: 0, status: 'yellow', category: 'فعالية', target: '', ...initialData, goalIds: initialData?.goalIds || (initialData?.goalId ? [initialData.goalId] : []), owners: initialData?.owners || (initialData?.owner ? [initialData.owner] : []), departmentIds: initialData?.departmentIds || (initialData?.department ? [initialData.department] : []) }));

  const [showGoalsDropdown, setShowGoalsDropdown] = useState(false);
  const [showOwnersDropdown, setShowOwnersDropdown] = useState(false);
  const [showDepartmentsDropdown, setShowDepartmentsDropdown] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      toast.success(initialData ? 'تم تعديل المشروع بنجاح 🚀' : 'تمت إضافة المشروع بنجاح 🚀');
      onClose();
    } catch {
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
          <label htmlFor="components-field-5" className={labelClassName}>اسم المشروع</label>
          <input id="components-field-5" required type="text" className={inputClassName}
            placeholder="مثال: إطلاق منصة IEEE الإلكترونية"
            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div>
          <label htmlFor="components-field-6" className={labelClassName}>شرح المشروع</label>
          <textarea id="components-field-6" required rows={2} className={inputClassName}
            placeholder="شرح مختصر للمشروع..."
            value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
        </div>
        <div>
          <label htmlFor="components-field-7" className={labelClassName}>تصنيف المشروع</label>
          <select id="components-field-7" className={inputClassName}
            value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
            <option value="محاضرة">محاضرة</option>
            <option value="ورشة عمل">ورشة عمل</option>
            <option value="فعالية">فعالية</option>
            <option value="مبادرة">مبادرة</option>
            <option value="أخرى">أخرى</option>
          </select>
        </div>
        <div>
          <label htmlFor="components-field-8" className={labelClassName}>الهدف من المشروع</label>
          <input id="components-field-8" required type="text" className={inputClassName}
            placeholder="مثال: زيادة وعي الطلاب بالتقنيات الحديثة"
            value={formData.target} onChange={e => setFormData({...formData, target: e.target.value})} />
        </div>

        {/* Goals Multi-select */}
        <div className="relative">
          <label htmlFor="components-field-9" className={labelClassName}>يخدم أي هدف استراتيجي؟ (يمكن اختيار أكثر من هدف)</label>
          <button id="components-field-9" type="button" aria-label="يخدم أي هدف استراتيجي؟ (يمكن اختيار أكثر من هدف)" aria-expanded={showGoalsDropdown}
            className={`${inputClassName} min-h-[44px] flex items-center flex-wrap gap-1 cursor-pointer text-right focus-visible:ring-2 focus-visible:ring-[#00629B]`}
            onClick={() => setShowGoalsDropdown(!showGoalsDropdown)}
          >
            {formData.goalIds.length === 0 && <span className="text-slate-400">اختر الأهداف...</span>}
            {formData.goalIds.map(gId => (
              <span key={gId} className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-md">{gId}</span>
            ))}
          </button>
          {showGoalsDropdown && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
              {goals.map(g => (
                <label key={g.id} className="px-4 py-2 hover:bg-slate-50 flex items-center gap-2 cursor-pointer border-b border-slate-50 last:border-0 min-h-[44px]">
                  <input type="checkbox" checked={formData.goalIds.includes(g.title)} onChange={() => toggleGoal(g.title)} className="w-4 h-4 text-[#00629B] rounded focus:ring-[#00629B]" />
                  <span className="text-sm text-slate-700">{g.title}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Owners Multi-select */}
        <div className="relative">
          <label htmlFor="components-field-10" className={labelClassName}>المسؤولون (Owners) - يمكن اختيار أكثر من مسؤول</label>
          <button id="components-field-10" type="button" aria-label="المسؤولون (Owners) - يمكن اختيار أكثر من مسؤول" aria-expanded={showOwnersDropdown}
            className={`${inputClassName} min-h-[44px] flex items-center flex-wrap gap-1 cursor-pointer text-right focus-visible:ring-2 focus-visible:ring-[#00629B]`}
            onClick={() => setShowOwnersDropdown(!showOwnersDropdown)}
          >
            {formData.owners.length === 0 && <span className="text-slate-400">اختر المسؤولين...</span>}
            {formData.owners.map(owner => (
              <span key={owner} className="bg-slate-100 text-slate-800 text-xs px-2 py-1 rounded-md">{owner}</span>
            ))}
          </button>
          {showOwnersDropdown && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
              {users.map(u => (
                <label key={u.id} className="px-4 py-2 hover:bg-slate-50 flex items-center gap-2 cursor-pointer border-b border-slate-50 last:border-0 min-h-[44px]">
                  <input type="checkbox" checked={formData.owners.includes(u.name)} onChange={() => toggleOwner(u.name)} className="w-4 h-4 text-[#00629B] rounded focus:ring-[#00629B]" />
                  <span className="text-sm text-slate-700">{u.name} - {u.position}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Departments Multi-select */}
        <div className="relative">
          <label htmlFor="components-field-11" className={labelClassName}>الأقسام المسؤولة (Departments) - يمكن اختيار أكثر من قسم</label>
          <button id="components-field-11" type="button" aria-label="الأقسام المسؤولة (Departments) - يمكن اختيار أكثر من قسم" aria-expanded={showDepartmentsDropdown}
            className={`${inputClassName} min-h-[44px] flex items-center flex-wrap gap-1 cursor-pointer text-right focus-visible:ring-2 focus-visible:ring-[#00629B]`}
            onClick={() => setShowDepartmentsDropdown(!showDepartmentsDropdown)}
          >
            {formData.departmentIds.length === 0 && <span className="text-slate-400">اختر الأقسام...</span>}
            {formData.departmentIds.map(deptId => {
              const dept = departments.find(d => d.id === deptId);
              return <span key={deptId} className="bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded-md">{dept?.name || deptId}</span>;
            })}
          </button>
          {showDepartmentsDropdown && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
              {departments.map(d => (
                <label key={d.id} className="px-4 py-2 hover:bg-slate-50 flex items-center gap-2 cursor-pointer border-b border-slate-50 last:border-0 min-h-[44px]">
                  <input type="checkbox" checked={formData.departmentIds.includes(d.id)} onChange={() => toggleDepartment(d.id)} className="w-4 h-4 text-[#00629B] rounded focus:ring-[#00629B]" />
                  <span className="text-sm text-slate-700">{d.name}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="components-field-12" className={labelClassName}>الموعد النهائي</label>
          <input id="components-field-12" required type="date" className={inputClassName}
            value={formData.deadline} onChange={e => setFormData({...formData, deadline: e.target.value})} />
        </div>

        {initialData && (
          <div>
            <label htmlFor="components-field-13" className={labelClassName}>نسبة الإنجاز (Progress %)</label>
            <input id="components-field-13" required type="number" min="0" max="100" className={inputClassName}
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

// Task Details Modal
export function TaskDetailsModal(props: React.ComponentProps<typeof TaskDetailsModalContent>) {
  return props.isOpen ? <TaskDetailsModalContent key={props.task.id} {...props} /> : null;
}

function TaskDetailsModalContent({ isOpen, onClose, task, departments, projects, onUpdateTask, currentUserRole, currentUserName }: { isOpen: boolean, onClose: () => void, task: Task, departments: Department[], projects: Project[], users: UserProfile[], onUpdateTask?: (id: string, data: Partial<Task>) => Promise<void>, currentUserRole?: string, currentUserName?: string }) {
  const [linkInput, setLinkInput] = useState(task?.submissionLink || '');
  const [isSavingLink, setIsSavingLink] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const handleSaveLink = async () => {
    if (task.isArchived) return;
    if (onUpdateTask) {
      setIsSavingLink(true);
      try {
        await onUpdateTask(task.id, { submissionLink: linkInput });
        toast.success('تم حفظ الرابط بنجاح');
      } catch {
        toast.error('حدث خطأ أثناء حفظ الرابط');
      }
      setIsSavingLink(false);
    }
  };

  const handleRemoveOwner = async (ownerName: string) => {
    if (task.isArchived) return;
    if (onUpdateTask) {
      const newOwners = (task.owners || (task.owner ? [task.owner] : [])).filter((o: string) => o !== ownerName);
      try {
        await onUpdateTask(task.id, { owners: newOwners, owner: newOwners[0] || '' });
        toast.success(`تمت إزالة ${ownerName} من المهمة`);
      } catch {
        toast.error('حدث خطأ أثناء الإزالة');
      }
    }
  };

  const isAssignedToMe = Boolean(currentUserName && ((task.owners || []).includes(currentUserName) || task.owner === currentUserName));
  const canEdit = !task.isArchived && (currentUserRole === 'admin' || currentUserRole === 'manager' || isAssignedToMe);
  const handleStatusChange = async (status: Task['status']) => {
    if (!canEdit || !onUpdateTask || isUpdatingStatus) return;
    setIsUpdatingStatus(true);
    try {
      await onUpdateTask(task.id, { status });
      toast.success('تم تحديث حالة المهمة');
    } catch {
      toast.error('تعذر تحديث الحالة. حاول مرة أخرى.');
    } finally {
      setIsUpdatingStatus(false);
    }
  };


  return (
    <Modal isOpen={isOpen} onClose={onClose} title="تفاصيل المهمة">
      <div className="space-y-6">
        {task.isArchived && <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">هذه المهمة مؤرشفة ومتاحة للعرض فقط.</p>}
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
            <span className={`ui-badge border ${calendarStatus(task.status).className}`}>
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
                return (
                  <div key={idx} className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 p-2 rounded-lg shadow-sm w-full">
                    <span className="text-xs font-bold text-slate-700">{ownerName}</span>
                    {!task.isArchived && (currentUserRole === 'admin' || currentUserRole === 'manager') && onUpdateTask && (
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
            <label htmlFor="task-submission-link" className="block text-sm font-bold text-slate-700 mb-2">رابط التسليم (Submission Link)</label>
            <div className="flex flex-col sm:flex-row items-stretch gap-2">
              <input
                id="task-submission-link" type="text"
                value={linkInput}
                onChange={(e) => setLinkInput(e.target.value)}
                placeholder="ضع رابط التسليم هنا (يمكن وضع أكثر من رابط مفصولة بمسافة)"
                disabled={!canEdit || isSavingLink}
                className="min-w-0 min-h-[44px] flex-1 bg-slate-50 border border-slate-200 p-2 rounded-lg text-sm text-slate-700 focus:outline-none focus:border-[#00629B]"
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

        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 sticky -bottom-4 sm:-bottom-6 bg-white pb-2">
          {canEdit && onUpdateTask && <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-600">الحالة
              <select value={task.status} disabled={isUpdatingStatus} onChange={event => void handleStatusChange(event.target.value as Task['status'])} className="min-h-[44px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-800">
                {(['To Do', 'Doing', 'Done', 'Blocked'] as const).map(status => <option key={status} value={status}>{status}</option>)}
              </select>
            </label>
            {task.status !== 'Done' && <button type="button" disabled={isUpdatingStatus} onClick={() => void handleStatusChange(task.status === 'Doing' ? 'Done' : 'Doing')} className="ui-button ui-button-primary">
              {isUpdatingStatus ? 'جاري التحديث...' : task.status === 'Doing' ? 'إكمال المهمة' : task.status === 'Blocked' ? 'استئناف المهمة' : 'بدء المهمة'}
            </button>}
          </div>}
          <button onClick={onClose} className="px-6 py-2 bg-slate-100 text-slate-700 font-bold rounded-lg hover:bg-slate-200 transition-colors">
            إغلاق
          </button>
        </div>
      </div>
    </Modal>
  );
}

// Task Modal (Add / Edit)
export function AddTaskModal(props: React.ComponentProps<typeof AddTaskModalContent>) {
  return props.isOpen ? <AddTaskModalContent key={props.initialData?.id || 'new'} {...props} /> : null;
}

function AddTaskModalContent({ isOpen, onClose, onSubmit, initialData, onDelete }: { isOpen: boolean, onClose: () => void, onSubmit: (data: Omit<Task, 'id' | 'createdAt'>) => Promise<void>, initialData?: Task, onDelete?: () => void }) {
  const { users } = useUsers();
  const { projects } = useProjects();
  const { departments } = useDepartments();
  const { profile } = useAuth();
  const isMember = profile?.role === 'user' || profile?.role === 'member';
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Omit<Task, 'id' | 'createdAt'> & { description: string; deadline: string; owners: string[]; departmentIds: string[] }>(() => ({ title: '', projectId: '', priority: 'Medium', status: 'To Do', ...initialData, description: initialData?.description || '', deadline: initialData?.deadline || '', owners: initialData?.owners || (initialData?.owner ? [initialData.owner] : []), departmentIds: initialData?.departmentIds || (initialData?.department ? [initialData.department] : []) }));

  const [showOwnersDropdown, setShowOwnersDropdown] = useState(false);
  const [showDepartmentsDropdown, setShowDepartmentsDropdown] = useState(false);
  const [otherProjectRequested, setIsOtherProject] = useState(false);
  const matchedProject = projects.find(p => p.id === formData.projectId || p.title === formData.projectId);
  const isOtherProject = otherProjectRequested || Boolean(formData.projectId && !matchedProject);

  const filteredUsers = useMemo(() => {
    if (profile?.role === 'admin') return users;
    if (profile?.role === 'manager') {
      const leaderDepts = profile.areas || (profile.area ? [profile.area] : []);
      return users.filter((u) => (u.areas || (u.area ? [u.area] : [])).some((d: string) => leaderDepts.includes(d)) || u.id === profile.id);
    }
    return users;
  }, [users, profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit({ ...formData, projectId: matchedProject?.id || formData.projectId, departmentIds: formData.departmentIds.map(id => departments.find(d => d.id === id || d.name === id)?.id || id) });
      toast.success(initialData ? 'تم تعديل المهمة بنجاح ✅' : 'تمت إضافة المهمة بنجاح ✅');
      onClose();
    } catch {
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
          <label htmlFor="components-field-14" className={labelClassName}>عنوان المهمة</label>
          <input id="components-field-14" required type="text" className={inputClassName}
            disabled={isMember}
            placeholder="مثال: تصميم واجهة التسجيل للأعضاء الجدد"
            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div>
          <label htmlFor="components-field-15" className={labelClassName}>تفاصيل المهمة (اختياري)</label>
          <textarea id="components-field-15" rows={2} className={inputClassName}
            disabled={isMember}
            placeholder="أضف تفاصيل أكثر عن المهمة..."
            value={formData.description || ''} onChange={e => setFormData({...formData, description: e.target.value})} />
        </div>
        <div>
          <label htmlFor="components-field-16" className={labelClassName}>المشروع التابعة له</label>
          <select id="components-field-16"
            className={`${inputClassName} mb-2`}
            value={isOtherProject ? 'other' : matchedProject?.id || ''}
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
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
            <option value="other">مشروع آخر (كتابة يدوية)</option>
          </select>
          {isOtherProject && (
            <input required type="text" className={inputClassName}
              aria-label="اسم المشروع الآخر" placeholder="مثال: IEEE Platform MVP"
              value={formData.projectId} onChange={e => setFormData({...formData, projectId: e.target.value})} />
          )}
        </div>
        {/* Owners Multi-select */}
        <div className="relative">
          <label htmlFor="components-field-17" className={labelClassName}>المنفذون - يمكن اختيار أكثر من منفذ</label>
          <button id="components-field-17" type="button" aria-label="المنفذون - يمكن اختيار أكثر من منفذ" aria-expanded={showOwnersDropdown}
            className={`${inputClassName} min-h-[44px] flex items-center flex-wrap gap-1 cursor-pointer text-right focus-visible:ring-2 focus-visible:ring-[#00629B]`}
            onClick={() => setShowOwnersDropdown(!showOwnersDropdown)}
          >
            {formData.owners.length === 0 && <span className="text-slate-400">اختر المنفذين...</span>}
            {formData.owners.map(owner => (
              <span key={owner} className="bg-slate-100 text-slate-800 text-xs px-2 py-1 rounded-md">{owner}</span>
            ))}
          </button>
          {showOwnersDropdown && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
              {filteredUsers.map((u) => (
                <label key={u.id} className="px-4 py-2 hover:bg-slate-50 flex items-center gap-2 cursor-pointer border-b border-slate-50 last:border-0 min-h-[44px]">
                  <input type="checkbox" checked={formData.owners.includes(u.name)} onChange={() => toggleOwner(u.name)} className="w-4 h-4 text-[#00629B] rounded focus:ring-[#00629B]" />
                  <span className="text-sm text-slate-700">{u.name} - {u.position}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Departments Multi-select */}
        <div className="relative">
          <label htmlFor="components-field-18" className={labelClassName}>الأقسام المسؤولة - يمكن اختيار أكثر من قسم</label>
          <button id="components-field-18" type="button" aria-label="الأقسام المسؤولة - يمكن اختيار أكثر من قسم" aria-expanded={showDepartmentsDropdown}
            className={`${inputClassName} min-h-[44px] flex items-center flex-wrap gap-1 cursor-pointer text-right focus-visible:ring-2 focus-visible:ring-[#00629B]`}
            onClick={() => setShowDepartmentsDropdown(!showDepartmentsDropdown)}
          >
            {formData.departmentIds.length === 0 && <span className="text-slate-400">اختر الأقسام...</span>}
            {formData.departmentIds.map(deptId => {
              const dept = departments.find(d => d.id === deptId);
              return <span key={deptId} className="bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded-md">{dept?.name || deptId}</span>;
            })}
          </button>
          {showDepartmentsDropdown && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
              {departments.map(d => (
                <label key={d.id} className="px-4 py-2 hover:bg-slate-50 flex items-center gap-2 cursor-pointer border-b border-slate-50 last:border-0 min-h-[44px]">
                  <input type="checkbox" checked={formData.departmentIds.includes(d.id)} onChange={() => toggleDepartment(d.id)} className="w-4 h-4 text-[#00629B] rounded focus:ring-[#00629B]" />
                  <span className="text-sm text-slate-700">{d.name}</span>
                </label>
              ))}
            </div>
          )}
        </div>
        <div>
          <label htmlFor="components-field-19" className={labelClassName}>الموعد النهائي (Deadline) (اختياري)</label>
          <input id="components-field-19" type="date" className={inputClassName}
            value={formData.deadline || ''} onChange={e => setFormData({...formData, deadline: e.target.value})} />
        </div>
        <div>
          <label htmlFor="components-field-20" className={labelClassName}>الأولوية (Priority)</label>
          <select id="components-field-20" className={inputClassName}
            value={formData.priority} onChange={e => setFormData({...formData, priority: e.target.value as Task['priority']})}>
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
export function AddIdeaModal(props: React.ComponentProps<typeof AddIdeaModalContent>) {
  return props.isOpen ? <AddIdeaModalContent key={props.initialData?.id || 'new'} {...props} /> : null;
}

function AddIdeaModalContent({ isOpen, onClose, onSubmit, initialData }: { isOpen: boolean, onClose: () => void, onSubmit: (data: Pick<Idea, 'title' | 'description' | 'category'>) => Promise<void>, initialData?: Idea }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Pick<Idea, 'title' | 'description' | 'category'>>(() => initialData || { title: '', description: '', category: 'Events' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      toast.success(initialData ? 'تم تعديل الفكرة بنجاح 💡' : 'تم إرسال الفكرة لبنك الأفكار 💡');
      onClose();
      if (!initialData) setFormData({ title: '', description: '', category: 'Events' });
    } catch {
      toast.error('حدث خطأ أثناء الحفظ');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "تعديل الفكرة" : "طرح فكرة جديدة (Idea)"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="components-field-21" className={labelClassName}>عنوان الفكرة</label>
          <input id="components-field-21" required type="text" className={inputClassName}
            placeholder="مثال: هاكاثون الابتكار التقني"
            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div>
          <label htmlFor="components-field-22" className={labelClassName}>وصف الفكرة والقيمة المضافة</label>
          <textarea id="components-field-22" required rows={4} className={inputClassName}
            placeholder="اشرح فكرتك ولماذا تعتقد أنها مفيدة..."
            value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
        </div>
        <div>
          <label htmlFor="components-field-23" className={labelClassName}>تصنيف الفكرة (Category)</label>
          <select id="components-field-23" className={inputClassName}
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
export function AddHandoffModal(props: React.ComponentProps<typeof AddHandoffModalContent>) {
  return props.isOpen ? <AddHandoffModalContent key={props.initialData?.id || 'new'} {...props} /> : null;
}

function AddHandoffModalContent({ isOpen, onClose, onSubmit, initialData }: { isOpen: boolean, onClose: () => void, onSubmit: (data: Omit<ProjectHandoff, 'id' | 'projectId' | 'status' | 'createdAt'>) => Promise<void>, initialData?: ProjectHandoff }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Omit<ProjectHandoff, 'id' | 'projectId' | 'status' | 'createdAt'>>(() => ({ title: '', fromDepartment: '', toDepartment: '', deadline: '', notes: '', ...initialData }));
  const { departments } = useDepartments();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      toast.success(initialData ? 'تم التعديل بنجاح' : 'تم إضافة التسليمة بنجاح');
      onClose();
    } catch {
      toast.error('حدث خطأ أثناء الحفظ');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "تعديل التسليمة" : "إضافة تسليمة بين الأقسام (Handoff)"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="components-field-24" className={labelClassName}>ما الذي يتم تسليمه؟ (WHAT)</label>
          <input id="components-field-24" required type="text" className={inputClassName}
            placeholder="مثال: تصاميم هوية الفعالية"
            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="components-field-25" className={labelClassName}>من القسم المرسل؟ (FROM)</label>
            <select id="components-field-25" required className={inputClassName}
              value={formData.fromDepartment} onChange={e => setFormData({...formData, fromDepartment: e.target.value})}>
              <option value="" disabled>اختر...</option>
              {departments.map(d => <option key={`from-${d.id}`} value={d.name}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="components-field-26" className={labelClassName}>إلى القسم المستلم؟ (TO)</label>
            <select id="components-field-26" required className={inputClassName}
              value={formData.toDepartment} onChange={e => setFormData({...formData, toDepartment: e.target.value})}>
              <option value="" disabled>اختر...</option>
              {departments.map(d => <option key={`to-${d.id}`} value={d.name}>{d.name}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="components-field-27" className={labelClassName}>ما الموعد النهائي؟ (WHEN)</label>
          <input id="components-field-27" required type="date" className={inputClassName}
            value={formData.deadline} onChange={e => setFormData({...formData, deadline: e.target.value})} />
        </div>
        <div>
          <label htmlFor="components-field-28" className={labelClassName}>تعليمات أو سياق إضافي (NOTE)</label>
          <textarea id="components-field-28" rows={3} className={inputClassName}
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
export function AddDocumentModal(props: React.ComponentProps<typeof AddDocumentModalContent>) {
  return props.isOpen ? <AddDocumentModalContent key={'new'} {...props} /> : null;
}

function AddDocumentModalContent({ isOpen, onClose, onSubmit }: { isOpen: boolean, onClose: () => void, onSubmit: (data: Omit<AppDocument, 'id' | 'createdAt'>) => Promise<void> }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Omit<AppDocument, 'id' | 'createdAt'>>(() => ({ title: '', url: '', category: 'Handbook' }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      toast.success('تم إضافة الوثيقة بنجاح');
      onClose();
      setFormData({ title: '', url: '', category: 'Handbook' });
    } catch {
      toast.error('حدث خطأ أثناء الحفظ');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="إضافة وثيقة للموارد (Resource Document)">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="components-field-29" className={labelClassName}>عنوان الوثيقة</label>
          <input id="components-field-29" required type="text" className={inputClassName}
            placeholder="مثال: القواعد الإرشادية"
            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div>
          <label htmlFor="components-field-30" className={labelClassName}>رابط الوثيقة (URL)</label>
          <input id="components-field-30" required type="url" className={inputClassName}
            placeholder="https://..."
            value={formData.url} onChange={e => setFormData({...formData, url: e.target.value})} />
        </div>
        <div>
          <label htmlFor="components-field-31" className={labelClassName}>التصنيف (Category)</label>
          <select id="components-field-31" className={inputClassName}
            value={formData.category} onChange={e => setFormData({...formData, category: e.target.value as AppDocument['category']})}>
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
  const IconComponent = LucideIcons.icons[(name || 'LayoutGrid') as keyof typeof LucideIcons.icons] || LucideIcons.LayoutGrid;
  if (!IconComponent) return null;
  return <IconComponent className={className} />;
};

export function AddDepartmentModal(props: React.ComponentProps<typeof AddDepartmentModalContent>) {
  return props.isOpen ? <AddDepartmentModalContent key={props.initialData?.id || 'new'} {...props} /> : null;
}

function AddDepartmentModalContent({ isOpen, onClose, onSubmit, initialData }: { isOpen: boolean, onClose: () => void, onSubmit: (data: Omit<Department, 'id' | 'createdAt'>) => Promise<void>, initialData?: Department }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Omit<Department, 'id' | 'createdAt'>>(() => ({ name: '', description: '', icon: 'LayoutGrid', color: 'purple', type: 'specialized', showInLeaderboard: true, ...initialData }));

  const availableIcons = ['LayoutGrid', 'Users', 'Code', 'Laptop', 'Camera', 'Brush', 'Megaphone', 'Globe', 'Cpu', 'Layers', 'Video', 'PenTool', 'Briefcase', 'Shield', 'Zap', 'Star'];
  const availableColors = ['blue', 'purple', 'green', 'orange', 'red', 'pink', 'teal'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      toast.success(initialData ? 'تم تعديل القسم بنجاح' : 'تمت إضافة القسم بنجاح');
      onClose();
    } catch {
      toast.error('حدث خطأ أثناء الحفظ');
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "تعديل القسم" : "إضافة قسم جديد"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="components-field-32" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">اسم القسم</label>
          <input id="components-field-32" required type="text" className="w-full min-h-[44px] px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00629B] focus:border-transparent transition-all"
            placeholder="مثال: الإدارة التنظيمية"
            value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
        </div>
        <div>
          <label htmlFor="components-field-33" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">وصف القسم (اختياري)</label>
          <textarea id="components-field-33" rows={3} className="w-full min-h-[44px] px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00629B] focus:border-transparent transition-all"
            placeholder="وصف مختصر لدور القسم..."
            value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
        </div>
        <div>
          <label htmlFor="components-field-34" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">نوع القسم (لتصنيفه في صفحة الفريق)</label>
          <select id="components-field-34"
            className="w-full min-h-[44px] px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00629B] focus:border-transparent transition-all"
            value={formData.type}
            onChange={e => setFormData({...formData, type: e.target.value as Department['type']})}
          >
            <option value="specialized">قسم تخصصي (Specialized)</option>
            <option value="administrative">قسم إداري (Administrative)</option>
          </select>
        </div>
        <div>
          <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <input type="checkbox" checked={formData.showInLeaderboard !== false} onChange={event => setFormData({...formData, showInLeaderboard: event.target.checked})} className="h-4 w-4 accent-[#00629B]" />
            <span><span className="block text-sm font-semibold text-slate-700">إظهار في لائحة المتصدرين</span><span className="block mt-1 text-xs text-slate-500">إخفاؤه من اللائحة لا يغيّر نقاط القسم أو أعضائه.</span></span>
          </label>
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">اللون المميز</label>
          <div className="flex flex-wrap gap-2">
            {availableColors.map(c => (
              <button
                key={c}
                type="button" aria-label={`لون القسم: ${c}`} aria-pressed={formData.color === c}
                onClick={() => setFormData({...formData, color: c})}
                className={`w-11 h-11 rounded-full border-2 transition-transform ${formData.color === c ? 'scale-110 border-slate-700 dark:border-slate-300' : 'border-transparent hover:scale-105'}`}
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
                title={iconName} aria-label={iconName} aria-pressed={formData.icon === iconName}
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
export function SubmitDeliverableModal(props: React.ComponentProps<typeof SubmitDeliverableModalContent>) {
  return props.isOpen ? <SubmitDeliverableModalContent key={'new'} {...props} /> : null;
}

function SubmitDeliverableModalContent({ isOpen, onClose, onSubmit, isSubmitting }: { isOpen: boolean, onClose: () => void, onSubmit: (data: DeliverableSubmission) => Promise<void>, isSubmitting: boolean }) {
  const [type, setType] = useState<'link' | 'file' | 'text'>('link');
  const [linkUrl, setLinkUrl] = useState('');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);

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
              <label htmlFor="components-field-35" className={labelClassName}>رابط العمل (Figma, Drive, وغيرها)</label>
              <input id="components-field-35" type="url" className={inputClassName} placeholder="https://..." value={linkUrl} onChange={e => setLinkUrl(e.target.value)} dir="ltr" />
            </div>
          )}

          {type === 'file' && (
            <div>
              <label htmlFor="deliverable-file" className={labelClassName}>إرفاق ملف</label>
              <label htmlFor="deliverable-file" className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg p-6 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 transition-colors cursor-pointer focus-within:ring-2 focus-within:ring-[#00629B]">
                <input id="deliverable-file" type="file" className="sr-only" onChange={e => setFile(e.target.files?.[0] || null)} />
                <span className="text-2xl mb-2">📁</span>
                <span className="text-slate-600 dark:text-slate-400 font-medium">{file ? file.name : 'اضغط لاختيار ملف'}</span>
              </label>
            </div>
          )}

          {type === 'text' && (
            <div>
              <label htmlFor="components-field-36" className={labelClassName}>ملاحظة أو نص التسليم</label>
              <textarea id="components-field-36" rows={4} className={inputClassName} placeholder="اكتب تفاصيل التسليم هنا..." value={text} onChange={e => setText(e.target.value)} />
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

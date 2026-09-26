import { ShieldAlert } from 'lucide-react';

export function PendingApproval() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4 animate-in fade-in zoom-in duration-500" dir="rtl">
      <div className="w-20 h-20 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mb-6 shadow-sm border border-amber-100 mx-auto">
        <ShieldAlert className="w-10 h-10" />
      </div>
      <h2 className="text-2xl font-bold text-slate-800 mb-3">حسابك قيد المراجعة</h2>
      <p className="text-slate-500 max-w-md mx-auto leading-relaxed">
        أهلاً بك في منصة IEEE Qassim. حسابك حالياً قيد الانتظار والمراجعة من قبل الإدارة. يرجى الانتظار حتى يتم تعيينك في قسمك ومنحك الصلاحيات اللازمة للوصول للوحة التحكم.
      </p>
    </div>
  );
}

'use client';

import { useId } from 'react';
import { Calculator } from 'lucide-react';
import { calculateEventEvaluation, CRITERIA, RATING_LEVELS, TASK_SIZES, type EventEvaluationDraft, type RatingScore, type TaskSize } from '@/lib/event-evaluation';

export function EventPointsCalculator({ value, onChange, disabled = false }: {
  value: EventEvaluationDraft; onChange: (value: EventEvaluationDraft) => void; disabled?: boolean;
}) {
  const id = useId();
  const result = calculateEventEvaluation(value);
  const selectedSize = TASK_SIZES.find(size => size.value === value.taskSize);
  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-4" dir="rtl">
      <legend className="flex items-center gap-2 font-bold text-slate-900 mb-3"><Calculator className="w-5 h-5 text-[#00629B]" />حاسبة نقاط الفعاليات والأنشطة</legend>
      <div>
        <label htmlFor={`${id}-size`} className="block text-sm font-semibold text-slate-700 mb-2">حجم المهمة المعتمد</label>
        <select id={`${id}-size`} required value={value.taskSize} onChange={event => onChange({ ...value, taskSize: event.target.value as TaskSize | '' })} className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-sm">
          <option value="" disabled>اختر حجم المهمة...</option>
          {TASK_SIZES.map(size => <option key={size.value} value={size.value}>{size.label}</option>)}
        </select>
        <p className="text-xs text-slate-600 mt-2 leading-relaxed">اختر الحجم الذي حُدد قبل التنفيذ.{selectedSize ? ` ${selectedSize.description}.` : ''}</p>
      </div>
      <p className="rounded-xl bg-blue-50 p-3 text-xs text-blue-900 leading-relaxed">الدرجة 3 تعني إنجاز المطلوب كاملًا. الظروف الخارجة عن سيطرة العضو لا يُخصم عليها إذا بلّغ ونسّق في الوقت المناسب.</p>
      {CRITERIA.map(criterion => {
        const selected = value.ratings[criterion.key];
        return (
          <fieldset key={criterion.key} className="rounded-xl border border-slate-200 p-3 sm:p-4 min-w-0" aria-describedby={`${id}-${criterion.key}-help`}>
            <legend className="px-1 text-sm font-bold text-slate-800">{criterion.label}</legend>
            <div className="grid grid-cols-5 gap-2">
              {([1, 2, 3, 4, 5] as RatingScore[]).map(score => (
                <label key={score} className="relative cursor-pointer">
                  <input type="radio" name={`${id}-${criterion.key}`} value={score} required checked={selected === score} onChange={() => onChange({ ...value, ratings: { ...value.ratings, [criterion.key]: score } })} className="peer sr-only" />
                  <span className="flex min-h-[44px] items-center justify-center rounded-lg border border-slate-200 bg-white font-bold text-slate-600 peer-checked:border-[#00629B] peer-checked:bg-[#00629B] peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#00629B]">{score}</span>
                  <span className="sr-only">{RATING_LEVELS[score - 1]}</span>
                </label>
              ))}
            </div>
            <div id={`${id}-${criterion.key}-help`} className="mt-3 text-xs text-slate-600 leading-relaxed">
              {selected ? <><p className="font-bold text-slate-800 mb-1">{selected} — {RATING_LEVELS[selected - 1]}</p><p>{criterion.descriptions[selected - 1]}</p></> : <p>اختر درجة من 1 إلى 5 لعرض وصفها.</p>}
            </div>
          </fieldset>
        );
      })}
      <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4" role="status" aria-live="polite" aria-atomic="true">
        {result ? <>
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-slate-600">المجموع: {result.evaluation.total} / 20</p><p className="font-bold text-slate-900 mt-1">{result.evaluation.label}</p></div><p className={`text-2xl font-bold ${result.points < 0 ? 'text-red-700' : result.points > 0 ? 'text-[#00629B]' : 'text-slate-700'}`}>{result.points > 0 ? '+' : ''}{result.points} <span className="text-sm">نقطة</span></p></div>
          {result.evaluation.capped && <p className="text-xs text-amber-900 mt-3">طُبّق سقف «تحقق جزئي» لأن أحد البنود أقل من 3.</p>}
          {result.points === 0 && <p className="text-xs text-slate-600 mt-3">سيُحفظ التقييم بدون تغيير رصيد النقاط.</p>}
          {result.points < 0 && <p className="text-xs text-red-700 mt-3">سيُخصم {Math.abs(result.points)} من رصيد العضو عند الاعتماد.</p>}
        </> : <p className="text-sm text-slate-600">اختر حجم المهمة ودرجة لكل بند لحساب النقاط.</p>}
      </div>
      <div><label htmlFor={`${id}-notes`} className="block text-sm font-semibold text-slate-700 mb-2">ملاحظات التقييم (اختياري)</label><textarea id={`${id}-notes`} rows={2} value={value.notes} onChange={event => onChange({ ...value, notes: event.target.value })} className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm" /></div>
    </fieldset>
  );
}

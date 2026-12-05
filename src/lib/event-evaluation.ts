/** Source: QU_IEEE_تقييم_المهام (3).xlsx — جدول النقاط A1:F9, التقييم AB3/Y3. */
export const EVENT_EVALUATION_MODEL = 'events-task-v1' as const;
export const TASK_SIZES = [
  { value: 'simple', label: 'بسيطة', description: 'تحديث قائمة، ترتيب ملفات، مساعدة تسجيل' },
  { value: 'medium', label: 'متوسطة', description: 'عرض تقديمي، فورم، محتوى، بوستر، تنسيق جزء من فعالية' },
  { value: 'major', label: 'رئيسية', description: 'إدارة التسجيل كامل، قيادة تجهيز جزء رئيسي، مسؤولية متعددة المخرجات' },
] as const;
export type TaskSize = typeof TASK_SIZES[number]['value'];
export type RatingScore = 1 | 2 | 3 | 4 | 5;
export const RATING_LEVELS = ['قصور كبير', 'تحقق جزئي', 'حقق المطلوب', 'فوق المطلوب', 'استثنائي ومبادر'] as const;
export const CRITERIA = [
  { key: 'deadline', label: 'الموعد', descriptions: [
    'انتهى الموعد بدون تسليم وبدون اعتذار أو إبلاغ، أو تأخر ساعات طويلة عطّلت شغل القسم.',
    'سلّم بعد الموعد بتأخير بسيط (ساعة أو ساعتين مثلاً)، أو أرسل إشعار التأخير في آخر لحظة وحط الفريق تحت ضغط.',
    'سلّم في الموعد المحدد تماماً. عامل الحماية: ياخذ 3 كاملة إذا واجه ظرف خارج سيطرته وبلّغ قبل انتهاء الوقت ونسّق موعد جديد والتزم فيه.',
    'سلّم مبكراً بفارق مريح (مثلاً قبل الموعد بـ 12 إلى 24 ساعة)، فقدرت القيادة تراجع وتجدول التسليم للجان الثانية بدون ضغط.',
    'سلّم بشكل استباقي قبل الموعد بوقت طويل جداً، مع تجهيز مسبق حمى الفريق من أزمة وقت أو خلّى المهمة تنطلق قبل موعدها بأيام.',
  ] },
  { key: 'requirements', label: 'المتطلبات', descriptions: [
    'سلّم شيء ما له علاقة بالـ Brief، أو تجاهل أهم المتطلبات، مثل إسقاط نص العناصر المطلوبة عمداً أو إهمالاً.',
    'نفّذ بعض المتطلبات وأغفل أجزاء واضحة مكتوبة في التكليف كان سهل يطبقها، واحتاجت ترجع له يكملها.',
    'طبّق كل شروط الـ Brief بنسبة 100% بدون زيادة ولا نقصان. مثال: طُلب فورم بـ 5 أسئلة، فسوى نفس الـ 5 أسئلة بالضبط.',
    'طبّق المطلوب كامل، ولاحظ تفصيل ناقص في الـ Brief فأكمله صح بنفسه. مثال: أثناء ترتيب الملفات لقى ملفات تائهة ما انذكرت فصنّفها بدون توجيه.',
    'وسّع نطاق المهمة بذكاء ومبادرة تخدم الهدف النهائي. مثال: طُلب فورم تسجيل، فأضاف رسالة تأكيد تلقائية وربط الردود بـ Sheet يفرز المسارات تلقائياً.',
  ] },
  { key: 'quality', label: 'الجودة', descriptions: [
    'العمل ما يصلح للاستخدام؛ مليء بأخطاء إملائية أو فنية فادحة، واضطر المشرف يلغيه أو يسويه بنفسه من الصفر.',
    'يصلح كمسودة أولية فقط؛ فيه ملاحظات كثيرة ونقص تنسيق، ويحتاج جولات تعديل جوهرية قبل النشر أو الاستخدام.',
    'عمل سليم ومنظم وخالي من الأخطاء المؤثرة، مع ملاحظات مراجعة وتدقيق طبيعية مثل أي عمل.',
    'إتقان عالي في التفاصيل وبمعايير الهوية؛ اعتُمد من أول مراجعة بدون تعديلات جوهرية (ممكن ملاحظات شكلية بسيطة فقط).',
    'مخرج احترافي مبهر فاق المعتاد، اعتمدته القيادة مباشرة كقالب ومرجع (Template) يُعمم على القسم والفعاليات القادمة.',
  ] },
  { key: 'communication', label: 'التواصل', descriptions: [
    'انقطاع تام أو تجاهل لرسائل المتابعة وترك العمل معلّق، أو تعامل غير لائق مع الفريق.',
    'ردوده متأخرة جداً وتحتاج تذكير فردي، أو يرسل روابط صامتة بدون توضيح، أو يتذمر ويصعب عليه يتقبل ملاحظات التعديل.',
    'يتجاوب بسرعة ويأكد الاستلام، يسأل عند الغموض، يتقبل التعديلات بمهنية، ويسلّم العمل برابط وصلاحيات صحيحة.',
    'تواصل استباقي: يشارك تحديثات مختصرة بدون ما أحد يطلب، ويطبق الـ Handoff كامل (وش سلّم؟ لمين؟ الرابط؟ وش المطلوب مراجعته؟)، ويساند زملاءه.',
    'قيادة ذاتية واحتواء أزمة أو طارئ؛ تصرف بسرعة وهدوء ومنع تعطل اللجان الشريكة، ونقل المهمة بين الأطراف بحرفية خففت العبء كامل عن المشرف.',
  ] },
] as const;
export type Criterion = typeof CRITERIA[number]['key'];
export interface EventEvaluationDraft {
  taskSize: TaskSize | '';
  ratings: Record<Criterion, RatingScore | null>;
  notes: string;
}
export interface EventEvaluation {
  model: typeof EVENT_EVALUATION_MODEL;
  taskSize: TaskSize;
  ratings: Record<Criterion, RatingScore>;
  total: number;
  label: string;
  capped: boolean;
  notes: string;
}
const BANDS = [
  { min: 1, label: 'قصور شديد', points: { simple: -4, medium: -6, major: -8 } },
  { min: 5, label: 'محاولة ضعيفة', points: { simple: -2, medium: -3, major: -4 } },
  { min: 8, label: 'تحقق جزئي', points: { simple: 0, medium: 0, major: 0 } },
  { min: 12, label: 'حقق المطلوب', points: { simple: 3, medium: 4, major: 6 } },
  { min: 14, label: 'فوق المطلوب', points: { simple: 4, medium: 6, major: 8 } },
  { min: 18, label: 'استثنائي', points: { simple: 5, medium: 8, major: 10 } },
] as const;
export function emptyEventEvaluation(): EventEvaluationDraft {
  return { taskSize: '', ratings: { deadline: null, requirements: null, quality: null, communication: null }, notes: '' };
}
export function isEventsDepartment(name: string) {
  const normalized = name.normalize('NFKC').replace(/[\u064B-\u065F\u0670ـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').toLowerCase();
  return normalized.includes('فعاليات') || normalized.includes('انشطه') || /\bevents?\b|\bactivities\b/.test(normalized);
}
export function calculateEventEvaluation(draft: EventEvaluationDraft): { points: number; evaluation: EventEvaluation } | null {
  if (!TASK_SIZES.some(size => size.value === draft.taskSize)) return null;
  const scores = CRITERIA.map(criterion => draft.ratings[criterion.key]);
  if (!scores.every(score => typeof score === 'number' && Number.isInteger(score) && score >= 1 && score <= 5)) return null;
  const values = scores as RatingScore[];
  const total = values.reduce<number>((sum, score) => sum + score, 0);
  // Excel AB3 forces row 4 (partial) if any criterion < 3 and total >= 12.
  const capped = Math.min(...values) < 3 && total >= 12;
  const band = capped ? BANDS[2] : [...BANDS].reverse().find(candidate => total >= candidate.min)!;
  const size = draft.taskSize as TaskSize;
  return {
    points: band.points[size],
    evaluation: { model: EVENT_EVALUATION_MODEL, taskSize: size,
      ratings: { deadline: values[0], requirements: values[1], quality: values[2], communication: values[3] },
      total, label: band.label, capped, notes: draft.notes.trim() },
  };
}

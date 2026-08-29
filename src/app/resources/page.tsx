'use client';

import { BookOpen, FileText, Download, ChevronLeft, Shield, Users, Target, Activity } from 'lucide-react';
import { useState } from 'react';
import { useDocuments } from '@/lib/hooks';

export default function ResourcesPage() {
  const [activeSection, setActiveSection] = useState('intro');
  const { documents } = useDocuments();

  const sections = [
    { id: 'intro', title: 'أهداف الدليل', icon: Target },
    { id: 'team', title: 'أولاً: فريق العمل', icon: Users },
    { id: 'leadership', title: 'ثانياً: الهيكل القيادي', icon: Shield },
    { id: 'departments', title: 'ثالثاً: الأقسام', icon: Activity },
    { id: 'delegation', title: 'رابعاً: تفويض المهام', icon: FileText },
    { id: 'handoff', title: 'خامساً: بروتوكول التسليمات', icon: ArrowLeftRightIcon },
    { id: 'escalation', title: 'سادساً: سلم التصعيد', icon: AlertTriangleIcon },
    { id: 'website', title: 'سابعاً: نظام الإدارة', icon: LayoutDashboardIcon },
  ];

  return (
    <div className="flex flex-col md:flex-row gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24" dir="rtl">
      
      {/* Sidebar Navigation */}
      <div className="md:w-1/4 shrink-0">
        <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100 sticky top-4">
          <div className="flex items-center gap-3 mb-6 p-2">
            <div className="w-10 h-10 bg-[#00629B] rounded-xl flex items-center justify-center text-white">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">دليل القيادة</h2>
              <p className="text-xs text-slate-500">IEEE Qassim Branch</p>
            </div>
          </div>
          
          <nav className="space-y-1">
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-sm font-bold transition-all ${
                  activeSection === section.id 
                    ? 'bg-blue-50 text-[#00629B]' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <section.icon className={`w-4 h-4 ${activeSection === section.id ? 'text-[#00629B]' : 'text-slate-400'}`} />
                  {section.title}
                </div>
                {activeSection === section.id && <ChevronLeft className="w-4 h-4" />}
              </button>
            ))}
          </nav>

          <div className="mt-8 border-t border-slate-100 pt-6">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-2">الوثائق والمراجع (Resources)</h3>
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {documents.length > 0 ? documents.map(doc => (
                <a key={doc.id} href={doc.url} target="_blank" rel="noopener noreferrer" className="w-full flex items-center gap-3 p-3 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors border border-slate-100">
                  <FileText className="w-4 h-4 text-[#00629B]" />
                  <span className="flex-1 text-right truncate">{doc.title}</span>
                  <Download className="w-4 h-4 text-slate-400" />
                </a>
              )) : (
                <div className="text-center text-xs text-slate-400 py-4 border border-dashed border-slate-200 rounded-xl">لا توجد وثائق حالياً</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="md:w-3/4 flex-1">
        <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 min-h-[600px]">
          {activeSection === 'intro' && (
            <div className="space-y-6 animate-in fade-in">
              <h1 className="text-3xl font-bold text-slate-900 border-b border-slate-100 pb-4">الهدف من هذا الملف</h1>
              <div className="prose prose-slate prose-lg text-slate-700 leading-loose">
                <p>
                  أن يعرف كل قائد ونائب قائد: <strong>ماذا يملك، ماذا ينفذ، ماذا يتابع، ومتى يحتاج أن يرفع الموضوع للإدارة.</strong>
                </p>
                <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 mt-6">
                  <h3 className="text-xl font-bold text-[#00629B] mb-2">القاعدة الذهبية</h3>
                  <p className="text-[#005180] m-0">"القيادة ليست منصباً بل مسؤولية، والتنظيم هو الفارق بين الجهد الضائع والإنجاز العظيم."</p>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'team' && (
            <div className="space-y-6 animate-in fade-in">
              <h1 className="text-3xl font-bold text-slate-900 border-b border-slate-100 pb-4">أولاً: فريق العمل</h1>
              <div className="prose prose-slate prose-lg text-slate-700 leading-loose">
                <p>يعمل الفريق وفق منهجية واضحة تعتمد على التواصل المستمر والمتابعة الدقيقة لضمان تحقيق الأهداف.</p>
                <ul className="list-disc list-inside space-y-3 mt-4">
                  <li><strong>الاجتماعات الدورية:</strong> اجتماع أسبوعي لكل قسم (يُفضل نهاية الأسبوع) لمراجعة المهام المنجزة وتخطيط مهام الأسبوع القادم.</li>
                  <li><strong>التواصل الداخلي:</strong> يتم عبر قنوات مخصصة لكل قسم لتسهيل تبادل الأفكار والملفات.</li>
                  <li><strong>التوثيق:</strong> جميع المهام والقرارات يجب أن تُوثق في نظام الإدارة الخاص بالفرع.</li>
                </ul>
              </div>
            </div>
          )}

          {activeSection === 'leadership' && (
            <div className="space-y-8 animate-in fade-in">
              <h1 className="text-3xl font-bold text-slate-900 border-b border-slate-100 pb-4">ثانياً: الهيكل القيادي</h1>
              
              <div className="space-y-6">
                <div className="bg-slate-50 p-6 rounded-2xl">
                  <h3 className="text-xl font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-purple-600" />
                    الرئيس
                  </h3>
                  <p className="text-slate-700 leading-relaxed">
                    المسؤول الأول عن رؤية وتوجه الفرع. يتابع تحقيق الأهداف الاستراتيجية، يمثل الفرع رسمياً، ويتخذ القرارات المصيرية.
                  </p>
                </div>
                
                <div className="bg-slate-50 p-6 rounded-2xl">
                  <h3 className="text-xl font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-blue-600" />
                    نائب الرئيس
                  </h3>
                  <p className="text-slate-700 leading-relaxed">
                    الذراع الأيمن للرئيس. يشرف على العمليات اليومية، ينسق بين الأقسام، ويضمن توافق الجميع مع الخطة المعتمدة.
                  </p>
                </div>

                <div className="bg-slate-50 p-6 rounded-2xl">
                  <h3 className="text-xl font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-orange-600" />
                    إدارة العمليات والإدارة التنظيمية
                  </h3>
                  <p className="text-slate-700 leading-relaxed">
                    مسؤولون عن التأكد من كفاءة سير العمل، جودة المخرجات، والامتثال للمعايير. يتدخلون لتذليل العقبات بين الأقسام.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'departments' && (
            <div className="space-y-6 animate-in fade-in">
              <h1 className="text-3xl font-bold text-slate-900 border-b border-slate-100 pb-4">ثالثاً: الأقسام</h1>
              
              <div className="grid grid-cols-1 gap-6">
                <div className="border border-slate-100 p-6 rounded-2xl hover:shadow-md transition-shadow">
                  <h3 className="text-lg font-bold text-slate-900 mb-2">قسم البرامج والفعاليات</h3>
                  <p className="text-slate-600">تخطيط وتنفيذ المحاضرات، ورش العمل، والأنشطة التقنية التي تفيد الطلاب.</p>
                </div>
                <div className="border border-slate-100 p-6 rounded-2xl hover:shadow-md transition-shadow">
                  <h3 className="text-lg font-bold text-slate-900 mb-2">قسم التصميم والميديا</h3>
                  <p className="text-slate-600">صناعة الهوية البصرية، تصميم الإعلانات، وإدارة التواجد على منصات التواصل الاجتماعي.</p>
                </div>
                <div className="border border-slate-100 p-6 rounded-2xl hover:shadow-md transition-shadow">
                  <h3 className="text-lg font-bold text-slate-900 mb-2">قسم العلاقات والشراكات</h3>
                  <p className="text-slate-600">جلب الرعاة، بناء شراكات مع الجهات الخارجية، والتواصل مع المتحدثين.</p>
                </div>
                <div className="border border-slate-100 p-6 rounded-2xl hover:shadow-md transition-shadow">
                  <h3 className="text-lg font-bold text-slate-900 mb-2">قسم التقنية</h3>
                  <p className="text-slate-600">إدارة الموقع الإلكتروني، الأنظمة الداخلية، تقديم الدعم التقني، وتطوير مشاريع برمجية.</p>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'delegation' && (
            <div className="space-y-6 animate-in fade-in">
              <h1 className="text-3xl font-bold text-slate-900 border-b border-slate-100 pb-4">رابعاً: تفويض المهام</h1>
              <div className="prose prose-slate prose-lg text-slate-700 leading-loose">
                <p>تفويض المهام هو مهارة أساسية للقائد الفعال. لا تقم بكل العمل بنفسك، بل وزع المهام بذكاء:</p>
                <ol className="list-decimal list-inside space-y-2 font-medium">
                  <li>اختر الشخص المناسب للمهمة بناءً على قدراته.</li>
                  <li>اشرح بوضوح: ماذا تريد؟ ولماذا؟ ومتى الموعد النهائي؟</li>
                  <li>وفّر الموارد اللازمة (صلاحيات، أدوات، معلومات).</li>
                  <li>تابع الإنجاز دون تدخل مفرط (Micro-management).</li>
                  <li>قيّم النتيجة وقدم تغذية راجعة (Feedback) بنّاءة.</li>
                </ol>
              </div>
            </div>
          )}

          {activeSection === 'handoff' && (
            <div className="space-y-6 animate-in fade-in">
              <h1 className="text-3xl font-bold text-slate-900 border-b border-slate-100 pb-4">خامساً: بروتوكول التسليمات</h1>
              <div className="prose prose-slate prose-lg text-slate-700 leading-loose">
                <p>أي تسليم بين قسمين يجب أن يكون موثقاً في الموقع تحت Projects. قبل التسليم، يجب أن يكون واضحاً:</p>
                <ul className="bg-slate-50 p-6 rounded-2xl space-y-2 mt-4 font-bold">
                  <li className="text-[#00629B]">WHAT؟ ما الذي يتم تسليمه؟</li>
                  <li className="text-[#00629B]">FROM؟ من الشخص/القسم المرسل؟</li>
                  <li className="text-[#00629B]">TO؟ من الشخص/القسم المستلم؟</li>
                  <li className="text-[#00629B]">WHEN؟ ما الموعد النهائي؟</li>
                  <li className="text-[#00629B]">WHERE؟ أين الملف أو الرابط؟</li>
                  <li className="text-[#00629B]">NOTE؟ هل توجد تعليمات أو سياق مهم؟</li>
                  <li className="text-[#00629B]">ACCEPTANCE؟ هل استلمه الطرف الآخر وقبله؟</li>
                </ul>
              </div>
            </div>
          )}

          {activeSection === 'escalation' && (
            <div className="space-y-6 animate-in fade-in">
              <h1 className="text-3xl font-bold text-slate-900 border-b border-slate-100 pb-4">سادساً: سلم التصعيد</h1>
              <div className="prose prose-slate prose-lg text-slate-700 leading-loose">
                <p>في حال وجود مشكلة أو تعثر في المهام، اتبع سلم التصعيد التالي ولا تتجاوزه إلا للضرورة القصوى:</p>
                <div className="flex flex-col gap-2 mt-6">
                  <div className="bg-slate-100 p-4 rounded-xl text-center font-bold text-slate-500">1. العضو (محاولة حل المشكلة ذاتياً)</div>
                  <div className="w-1 h-4 bg-slate-300 mx-auto"></div>
                  <div className="bg-blue-100 p-4 rounded-xl text-center font-bold text-blue-700">2. قائد القسم (توجيه ودعم مباشر)</div>
                  <div className="w-1 h-4 bg-blue-300 mx-auto"></div>
                  <div className="bg-purple-100 p-4 rounded-xl text-center font-bold text-purple-700">3. إدارة العمليات / التنظيمية (تدخل إداري)</div>
                  <div className="w-1 h-4 bg-purple-300 mx-auto"></div>
                  <div className="bg-red-100 p-4 rounded-xl text-center font-bold text-red-700">4. نائب الرئيس / الرئيس (قرار نهائي)</div>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'website' && (
            <div className="space-y-6 animate-in fade-in">
              <h1 className="text-3xl font-bold text-slate-900 border-b border-slate-100 pb-4">سابعاً: ما الذي نستخدمه في موقع الإدارة</h1>
              <div className="prose prose-slate prose-lg text-slate-700 leading-loose">
                <ul className="space-y-4 mt-4">
                  <li><strong>الرئيسية (Dashboard):</strong> عدد المشاريع، الأعضاء، ونسبة إنجاز الأهداف.</li>
                  <li><strong>الأهداف (Goals):</strong> أهداف الفرع السنوية والفصلية.</li>
                  <li><strong>المشاريع (Projects):</strong> الصورة الكاملة للمشروع، كل تسليمة ومسؤوليتها وتسليمها وقبولها.</li>
                  <li><strong>المهام (Tasks):</strong> مهام كل عضو الخاصة بقسمه.</li>
                  <li><strong>الفريق (Team):</strong> صفحة يومية لكل قائد، بيانات الأعضاء وإنجازاتهم.</li>

                  <li><strong>الموارد (Resources):</strong> هذا الدليل، بالإضافة لـ SOPs والقوالب والأرشيف.</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}

// Added icons that weren't in lucide-react initially but needed
function ArrowLeftRightIcon(props: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/></svg>
  );
}

function AlertTriangleIcon(props: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
  );
}

function LayoutDashboardIcon(props: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>
  );
}

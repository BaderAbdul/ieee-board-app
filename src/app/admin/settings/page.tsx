'use client';

import { useAuth } from '@/context/AuthContext';
import { useAnnouncements, useUsers, type Announcement } from '@/lib/hooks';
import { ShieldAlert, Settings, Plus, Send, Search, FileBadge, Gift, Users, Edit2, Copy, Pause, Play, Trash2, X, Paperclip, Eye } from 'lucide-react';
import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ConfirmDeleteModal } from '@/components/Modals';
import { RecognitionCard } from '@/components/RecognitionCard';
import { announcementExpired, certificateFileError, matchesAnnouncementAudience, RECOGNITION_STYLES, RECOGNITION_TEMPLATES, safeAttachmentUrl, type AnnouncementAttachment } from '@/lib/announcements';
import { isApproved } from '@/lib/permissions';

const blankDraft = () => ({ title: '', message: '', type: 'reward' as Announcement['type'], gradient: RECOGNITION_STYLES[0].gradient as string, icon: 'Trophy', withConfetti: false, expiresAt: '', senderName: '' });
const field = 'w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800';
const label = 'flex flex-col gap-2 text-sm font-semibold text-slate-700';

export default function AdminSettingsPage() {
  const { user, profile } = useAuth();
  const { announcements, loading: fetching, error, addAnnouncement, updateAnnouncement, deleteAnnouncement } = useAnnouncements();
  const { users } = useUsers();
  const members = users.filter(isApproved);
  const composer = useRef<HTMLDivElement>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [draft, setDraft] = useState(blankDraft);
  const [audience, setAudience] = useState<'selected' | 'all'>('selected');
  const [recipientIds, setRecipientIds] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [attachmentMode, setAttachmentMode] = useState<'none' | 'file' | 'link'>('none');
  const [existingAttachment, setExistingAttachment] = useState<AnnouncementAttachment | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('شهادة شكر وتقدير');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Announcement | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [previewId, setPreviewId] = useState('');
  const visibleMembers = members.filter(member => `${member.name} ${member.displayName || ''} ${member.email} ${member.areas?.join(' ') || member.area}`.toLowerCase().includes(memberSearch.trim().toLowerCase()));
  const recipients = audience === 'all' ? members : members.filter(member => recipientIds.includes(member.id));
  const previewMember = recipients.find(member => member.id === previewId) || recipients[0];
  const attachment: AnnouncementAttachment | null = attachmentMode === 'link' ? { kind: 'link', url: attachmentUrl, name: attachmentName.trim() || 'شهادة الشكر' } : attachmentMode === 'file' ? (file ? { kind: 'file', storagePath: '', name: file.name, size: file.size, contentType: file.type } : existingAttachment?.kind === 'file' ? existingAttachment : null) : null;
  const preview: Announcement = { id: 'preview', ...draft, isActive: true, attachment, createdByName: editing?.createdByName || profile?.displayName || profile?.name };

  const openComposer = (source?: Announcement, clone = false) => {
    setEditing(source && !clone ? source : null);
    setDraft(source ? { title: source.title, message: source.message, type: source.type, gradient: RECOGNITION_STYLES.find(style => source.gradient?.includes(style.gradient.split(' ')[0]))?.gradient || RECOGNITION_STYLES[0].gradient, icon: source.icon || 'Trophy', withConfetti: !!source.withConfetti, expiresAt: clone && announcementExpired(source) ? '' : source.expiresAt || '', senderName: source.senderName || source.createdByName || '' } : { ...blankDraft(), senderName: profile?.displayName || profile?.name || '' });
    const targeted = source && (source.targetUserIds?.length || source.targetUser || source.targetUsers?.length || source.targetDepartments?.length || (source.targetRole && source.targetRole !== 'all'));
    setAudience(source && !targeted ? 'all' : 'selected');
    setRecipientIds(source ? members.filter(member => matchesAnnouncementAudience(source, member)).map(member => member.id) : []);
    // Reusing a message intentionally leaves its certificate behind to avoid sending another member's file.
    const attached = clone ? null : source?.attachment || null;
    setExistingAttachment(attached);
    setAttachmentMode(attached?.kind || 'none');
    setAttachmentUrl(attached?.kind === 'link' ? attached.url : '');
    setAttachmentName(attached?.name || 'شهادة شكر وتقدير');
    setFile(null); setMemberSearch(''); setPreviewId(''); setIsAdding(true);
    composer.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (!draft.title.trim() || !draft.message.trim()) return toast.error('أكمل عنوان الرسالة ونصها.');
    if (!recipients.length) return toast.error('اختر عضوًا واحدًا على الأقل قبل النشر.');
    if (draft.expiresAt && announcementExpired(draft) && draft.expiresAt !== editing?.expiresAt) return toast.error('اختر تاريخ انتهاء اليوم أو بعده.');
    if (attachmentMode === 'file' && !attachment) return toast.error('اختر الشهادة لإرفاقها.');
    if (file && attachmentMode === 'file' && certificateFileError(file)) return toast.error(certificateFileError(file)!);
    if (attachmentMode === 'link' && !safeAttachmentUrl(attachmentUrl)) return toast.error('أدخل رابط HTTPS صالحًا للمرفق.');
    const finalAttachment = attachment?.kind === 'link' ? { ...attachment, url: safeAttachmentUrl(attachment.url)! } : attachment?.kind === 'file' && !file ? attachment : null;
    setSaving(true);
    try {
      const result = await addAnnouncement({
        ...draft, title: draft.title.trim(), message: draft.message.trim(), senderName: draft.senderName.trim(),
        targetUserIds: audience === 'selected' ? recipients.map(member => member.id) : [],
        targetUser: '', targetUsers: [], targetDepartments: [], targetRole: 'all',
        attachment: finalAttachment,
        isActive: editing ? editing.isActive : true,
        createdByEmail: editing?.createdByEmail || user?.email || '',
        createdByName: editing?.createdByName || profile?.displayName || profile?.name || 'إدارة الفريق',
      }, attachmentMode === 'file' ? file : null, editing?.id);
      toast.success(editing ? 'تم حفظ التعديلات دون إعادة إرسال التنبيه.' : result.notificationSent ? 'تم نشر الرسالة وإرسال التنبيه للمستلمين.' : 'تم حفظ الرسالة. تعذر إرسال التنبيه، ويمكن للمستلمين رؤيتها داخل المنصة.');
      setIsAdding(false); setFile(null); setEditing(null);
    } catch { toast.error('تعذر حفظ الرسالة أو رفع المرفق. تحقق من الاتصال وصلاحيات الرفع ثم أعد المحاولة.'); }
    finally { setSaving(false); }
  };
  const toggleActive = async (announcement: Announcement) => {
    setBusyId(announcement.id);
    try { await updateAnnouncement(announcement.id, { isActive: !announcement.isActive }); toast.success(announcement.isActive ? 'تم إيقاف عرض الرسالة في الرئيسية.' : 'تم تفعيل الرسالة.'); }
    catch { toast.error('تعذر تغيير حالة الرسالة.'); }
    finally { setBusyId(null); }
  };
  const history = announcements.filter(announcement => {
    const expired = announcementExpired(announcement);
    const state = !announcement.isActive ? 'paused' : expired ? 'expired' : 'active';
    const names = members.filter(member => matchesAnnouncementAudience(announcement, member)).map(member => member.displayName || member.name).join(' ');
    return (status === 'all' || status === state) && `${announcement.title} ${announcement.message} ${names}`.toLowerCase().includes(search.trim().toLowerCase());
  });

  if (profile?.role !== 'admin') return <div className="ui-empty" dir="rtl"><ShieldAlert className="h-12 w-12 text-red-500" /><h1 className="ui-title">Access Denied</h1><p>هذه الصفحة مخصصة لمدراء النظام.</p></div>;

  return (
    <div className="space-y-6 pb-16" dir="rtl">
      <header className="ui-page-header"><div><h1 className="ui-title flex items-center gap-3"><Settings className="h-7 w-7 text-[#00629B]" />إعدادات النظام والتحفيز</h1><p className="ui-description mt-2">كل جهد يستحق كلمة جميلة. اصنع رسالة باسم العضو وأرفق شهادة تقدّر عطاءه.</p></div><button type="button" onClick={() => openComposer()} disabled={saving} className="ui-button ui-button-primary"><Plus className="h-4 w-4" />رسالة جديدة</button></header>
      <div className="grid grid-cols-3 gap-3">{[{ icon: Gift, title: 'رسائل الشكر', count: announcements.filter(item => item.type === 'reward').length }, { icon: FileBadge, title: 'رسائل بمرفقات', count: announcements.filter(item => item.attachment).length }, { icon: Send, title: 'معروضة الآن', count: announcements.filter(item => item.isActive && !announcementExpired(item)).length }].map(item => <div key={item.title} className="ui-surface p-3 sm:p-4"><item.icon className="mb-2 h-5 w-5 text-[#00629B]" /><p className="text-2xl font-bold text-slate-900">{item.count}</p><p className="mt-1 text-xs text-slate-500">{item.title}</p></div>)}</div>
      <div ref={composer} className="scroll-mt-6">
      {isAdding && <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <form onSubmit={handleSubmit} className="ui-surface p-4 sm:p-6 space-y-6">
          <div className="flex items-center justify-between gap-3"><h2 className="ui-section-title">{editing ? 'تعديل الرسالة' : 'رسالة تستحق أن تصل'}</h2><button type="button" disabled={saving} aria-label="إغلاق المحرر" onClick={() => setIsAdding(false)} className="ui-button ui-button-secondary p-2"><X className="h-4 w-4" /></button></div>
          <fieldset disabled={saving} className="space-y-6 disabled:opacity-60">
          <div><p className="text-xs font-bold text-slate-500 mb-2">ابدأ بقالب</p><div className="flex flex-wrap gap-2">{RECOGNITION_TEMPLATES.map(template => <button key={template.name} type="button" onClick={() => setDraft({ ...draft, title: template.title, message: template.message, type: template.type, icon: template.icon })} className="ui-button ui-button-secondary text-xs">{template.name}</button>)}</div></div>
          <section className="space-y-3"><h3 className="font-bold text-slate-800 flex gap-2 items-center"><Users className="h-4 w-4" />لمن الرسالة؟</h3><div className="flex flex-wrap gap-4 text-sm"><label className="flex min-h-[44px] items-center gap-2 cursor-pointer"><input type="radio" name="audience" checked={audience === 'selected'} onChange={() => setAudience('selected')} />أعضاء محددون</label><label className="flex min-h-[44px] items-center gap-2 cursor-pointer"><input type="radio" name="audience" checked={audience === 'all'} onChange={() => setAudience('all')} />كل الفريق</label></div>
          {audience === 'selected' && <div className="rounded-xl border border-slate-200 p-3 space-y-2"><input aria-label="البحث عن مستلم" className={field} value={memberSearch} onChange={event => setMemberSearch(event.target.value)} placeholder="ابحث بالاسم أو القسم أو البريد…" type="search" /><div className="max-h-48 overflow-y-auto space-y-1">{visibleMembers.map(member => <label key={member.id} className="flex min-h-[44px] items-center gap-3 rounded-lg p-2 hover:bg-slate-50 cursor-pointer"><input type="checkbox" checked={recipientIds.includes(member.id)} onChange={event => setRecipientIds(event.target.checked ? [...recipientIds, member.id] : recipientIds.filter(id => id !== member.id))} /><span className="min-w-0"><span className="block text-sm font-semibold text-slate-800">{member.displayName || member.name}</span><span className="block text-xs text-slate-500 break-all">{member.email} · {member.area}</span></span></label>)}{!visibleMembers.length && <p className="ui-description p-2">لا توجد نتائج.</p>}</div></div>}
          <p className="text-xs font-semibold text-[#00629B]" role="status">{audience === 'all' ? `للجميع · ${recipients.length} عضوًا حاليًا` : `${recipients.length} مستلم محدد`}</p></section>
          <div className="grid sm:grid-cols-2 gap-4"><label className={label}>نوع الرسالة<select className={field} value={draft.type} onChange={event => setDraft({ ...draft, type: event.target.value as Announcement['type'] })}><option value="reward">شكر وتقدير</option><option value="welcome">ترحيب</option><option value="info">إعلان</option><option value="alert">تنبيه</option></select></label><label className={label}>آخر يوم للعرض في الرئيسية<input className={field} type="date" value={draft.expiresAt} onChange={event => setDraft({ ...draft, expiresAt: event.target.value })} /><span className="text-xs font-normal text-slate-500">اختياري. تبقى رسائل الشكر في سجل العضو.</span></label></div>
          <label className={label}>العنوان<input required maxLength={500} className={field} value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} placeholder="شكرًا {الاسم} على عطائك" /></label>
          <label className={label}>اسم المرسل الظاهر<input maxLength={200} className={field} value={draft.senderName} onChange={event => setDraft({ ...draft, senderName: event.target.value })} placeholder={profile?.displayName || profile?.name || 'مثال: قسم التنظيم'} /><span className="text-xs font-normal text-slate-500">يظهر في توقيع الرسالة وبدل {'{المرسل}'}. يمكنك كتابة اسم شخص أو قسم.</span></label>
          <label className={label}>نص الرسالة<textarea required maxLength={100000} rows={5} className={field} value={draft.message} onChange={event => setDraft({ ...draft, message: event.target.value })} placeholder="اكتب كلمة تترك أثرًا…" /></label>
          <p className="text-xs text-slate-500 leading-6">للتخصيص اكتب {'{الاسم}'} أو {'{القسم}'} أو {'{المسمى}'} أو {'{المرسل}'}. تتبدل تلقائيًا ببيانات كل مستلم.</p>
          <section className="space-y-3 border-t border-slate-100 pt-5"><h3 className="flex items-center gap-2 font-bold text-slate-800"><Paperclip className="h-4 w-4" />شهادة أو مرفق</h3><div className="flex flex-wrap gap-2" role="group" aria-label="نوع المرفق">{[['none', 'بدون مرفق'], ['file', 'رفع شهادة'], ['link', 'رابط مرفق']].map(([value, title]) => <button key={value} type="button" aria-pressed={attachmentMode === value} onClick={() => setAttachmentMode(value as typeof attachmentMode)} className={`ui-button text-xs ${attachmentMode === value ? 'ui-button-primary' : 'ui-button-secondary'}`}>{title}</button>)}</div>
          {attachmentMode === 'file' && <label className={`${label} rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4`}>ملف PDF أو صورة · حتى 10 MB<input key={editing?.id || 'new-file'} type="file" accept="application/pdf,image/png,image/jpeg,image/webp" className="w-full min-h-[44px] text-xs" onChange={event => { const selected = event.target.files?.[0]; if (selected) { const issue = certificateFileError(selected); if (issue) { toast.error(issue); event.target.value = ''; return; } setFile(selected); } }} />{attachment?.kind === 'file' && <span className="text-xs break-all text-slate-600">المرفق: {attachment.name}</span>}</label>}
          {attachmentMode === 'link' && <div className="space-y-3"><label className={label}>رابط الشهادة<input type="url" required className={field} dir="ltr" placeholder="https://…" value={attachmentUrl} onChange={event => setAttachmentUrl(event.target.value)} /></label><label className={label}>اسم المرفق<input className={field} maxLength={200} value={attachmentName} onChange={event => setAttachmentName(event.target.value)} /></label><p className="text-xs text-slate-500">تأكد من منح المستلم صلاحية فتح رابط Drive أو OneDrive.</p></div>}
          {attachmentMode !== 'none' && <p className="text-xs text-slate-500 leading-6">المرفق نفسه يصل لكل المستلمين المحددين. للشهادة الفردية اختر عضوًا واحدًا.</p>}</section>
          <section className="space-y-4 border-t border-slate-100 pt-5"><div className="grid sm:grid-cols-2 gap-3"><label className={label}>لون البطاقة<select className={field} value={draft.gradient} onChange={event => setDraft({ ...draft, gradient: event.target.value })}>{RECOGNITION_STYLES.map(style => <option key={style.id} value={style.gradient}>{style.name}</option>)}</select></label><label className={label}>الأيقونة<select className={field} value={draft.icon} onChange={event => setDraft({ ...draft, icon: event.target.value })}>{[['Trophy', 'كأس'], ['Gift', 'هدية'], ['Star', 'نجمة'], ['Megaphone', 'إعلان'], ['PartyPopper', 'احتفال'], ['Sparkles', 'لمعان']].map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></label></div><label className="flex min-h-[44px] items-center gap-3 text-sm text-slate-700 cursor-pointer"><input type="checkbox" checked={draft.withConfetti} onChange={event => setDraft({ ...draft, withConfetti: event.target.checked })} />قصاصات احتفالية في الرئيسية (تحترم تقليل الحركة)</label></section>
          </fieldset>
          <div className="border-t border-slate-100 pt-4 space-y-3"><p className="text-xs text-slate-500">{editing ? 'الحفظ يعدّل الرسالة الحالية دون تكرار إشعار المستلمين.' : `جاهزة للنشر إلى ${recipients.length} مستلم${attachment ? ' مع المرفق' : ''}.`}</p><button type="submit" disabled={saving || !recipients.length} className="ui-button ui-button-primary w-full"><Send className="h-4 w-4" />{saving ? 'جاري الرفع والحفظ…' : editing ? 'حفظ التعديلات' : 'نشر الرسالة وإشعار المستلمين'}</button></div>
        </form>
        <aside className="space-y-3 xl:sticky xl:top-6 min-w-0"><h2 className="text-sm font-bold text-slate-700 flex items-center gap-2"><Eye className="h-4 w-4" />كما يراها المستلم</h2>{recipients.length > 1 && <label className={label}>المعاينة باسم<select className={field} value={previewMember?.id || ''} onChange={event => setPreviewId(event.target.value)}>{recipients.map(member => <option key={member.id} value={member.id}>{member.displayName || member.name}</option>)}</select></label>}<RecognitionCard announcement={preview} member={previewMember} preview /><p className="text-xs text-slate-500">هذه معاينة فقط. لا تُرسل رسالة قبل الضغط على النشر.</p></aside>
      </div>}
      </div>
      <section className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="ui-section-title">سجل الرسائل والشهادات</h2><span className="text-xs text-slate-500">{history.length} رسالة</span></div><div className="ui-toolbar flex flex-wrap gap-3"><label className="ui-search flex-1 min-w-[180px]"><Search aria-hidden="true" className="h-4 w-4 text-slate-400" /><input type="search" aria-label="البحث في الرسائل" value={search} onChange={event => setSearch(event.target.value)} placeholder="ابحث في الرسائل أو المستلمين…" /></label><select aria-label="تصفية حالة الرسالة" className={`${field} sm:w-auto`} value={status} onChange={event => setStatus(event.target.value)}><option value="all">كل الحالات</option><option value="active">معروضة الآن</option><option value="paused">متوقفة</option><option value="expired">انتهى عرضها</option></select></div>
        {error ? <p role="alert" className="ui-surface p-5 text-red-600">{error}</p> : fetching ? <p role="status" className="ui-description p-6">جاري تحميل الرسائل…</p> : !history.length ? <div className="ui-surface ui-empty"><Gift className="h-9 w-9 text-amber-500" /><h3>{announcements.length ? 'لا توجد نتائج مطابقة' : 'ابدأ برسالة شكر تستحق أن تصل'}</h3><p>اختر قالبًا، حدّد المستلم، وأرفق شهادته.</p></div> : <div className="grid items-start gap-4 lg:grid-cols-2">{history.map(announcement => { const targets = members.filter(member => matchesAnnouncementAudience(announcement, member)); const targeted = !!(announcement.targetUserIds?.length || announcement.targetUser || announcement.targetUsers?.length || announcement.targetDepartments?.length || (announcement.targetRole && announcement.targetRole !== 'all')); return <div key={announcement.id} className="ui-surface p-3 space-y-3"><div className="flex flex-wrap justify-between gap-2 px-1 text-xs"><span className={`ui-badge ${!announcement.isActive ? 'bg-slate-100 text-slate-600' : announcementExpired(announcement) ? 'bg-orange-50 text-orange-700' : 'bg-green-50 text-green-700'}`}>{!announcement.isActive ? 'متوقفة في الرئيسية' : announcementExpired(announcement) ? 'انتهى العرض في الرئيسية' : 'معروضة الآن'}</span><span className="text-slate-500 self-center">{announcement.createdAt?.seconds ? new Date(announcement.createdAt.seconds * 1000).toLocaleDateString('ar-SA', { calendar: 'gregory' }) : ''}</span></div><RecognitionCard announcement={announcement} member={targets[0]} /><p className="px-1 text-xs text-slate-600 break-words">إلى: {targeted ? targets.map(member => member.displayName || member.name).join('، ') || 'مستلمون غير متاحين' : 'كل الفريق'}</p><div className="flex flex-wrap gap-1 border-t border-slate-100 pt-2"><button type="button" onClick={() => openComposer(announcement)} disabled={saving} className="ui-button ui-button-secondary text-xs"><Edit2 className="h-4 w-4" />تعديل</button><button type="button" onClick={() => openComposer(announcement, true)} disabled={saving} className="ui-button ui-button-secondary text-xs"><Copy className="h-4 w-4" />استخدام النص</button><button type="button" disabled={busyId === announcement.id} onClick={() => void toggleActive(announcement)} className="ui-button ui-button-secondary text-xs">{announcement.isActive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{announcement.isActive ? 'إيقاف العرض' : 'تفعيل'}</button><button type="button" aria-label={`حذف ${announcement.title}`} onClick={() => setDeleting(announcement)} className="ui-button text-red-600"><Trash2 className="h-4 w-4" /></button></div></div>; })}</div>}
      </section>
      <ConfirmDeleteModal isOpen={!!deleting} onClose={() => setDeleting(null)} itemName={deleting?.title || ''} onConfirm={async () => { if (deleting) await deleteAnnouncement(deleting.id); }} />
    </div>
  );
}

'use client';

import { useState } from 'react';
import { Gift, Trophy, Star, Megaphone, Sparkles, PartyPopper, FileBadge, ExternalLink, Download, LoaderCircle } from 'lucide-react';
import type { Announcement, UserProfile } from '@/lib/hooks';
import { personalizeRecognition, RECOGNITION_STYLES, safeAttachmentUrl } from '@/lib/announcements';
import toast from 'react-hot-toast';

const icons = { Gift, Trophy, Star, Megaphone, Sparkles, PartyPopper };
export function RecognitionCard({ announcement, member, preview = false }: { announcement: Announcement; member?: UserProfile | null; preview?: boolean }) {
  const [downloading, setDownloading] = useState(false);
  const Icon = icons[announcement.icon as keyof typeof icons] || (announcement.type === 'reward' ? Trophy : Megaphone);
  const style = RECOGNITION_STYLES.find(item => announcement.gradient?.includes(item.gradient.split(' ')[0])) || RECOGNITION_STYLES[announcement.type === 'reward' ? 0 : 1];
  const attachment = announcement.attachment;
  const sender = announcement.senderName?.trim() || announcement.createdByName;
  const url = attachment?.kind === 'link' ? safeAttachmentUrl(attachment.url) : null;
  const download = async () => {
    if (preview || downloading || attachment?.kind !== 'file') return;
    setDownloading(true);
    try {
      const { downloadAnnouncementFile } = await import('@/lib/announcement-files');
      await downloadAnnouncementFile(attachment);
    } catch { toast.error('تعذر تحميل المرفق. تحقق من اتصالك وصلاحية الوصول ثم أعد المحاولة.'); }
    finally { setDownloading(false); }
  };
  return (
    <article id={preview ? undefined : `recognition-${announcement.id}`} className={`recognition-message rounded-2xl border bg-gradient-to-br p-5 sm:p-6 scroll-mt-6 ${style.gradient}`} dir="rtl">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/50"><Icon aria-hidden="true" className="h-6 w-6" /></span>
        <div className="min-w-0 flex-1">
          <p className="mb-1 text-xs font-semibold">{announcement.type === 'reward' ? 'شكر وتقدير' : announcement.type === 'welcome' ? 'أهلًا بك في الفريق' : 'إعلان الفريق'}</p>
          <h3 className="text-lg font-bold break-words">{personalizeRecognition(announcement.title || 'عنوان الرسالة', member, sender)}</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-7 break-words">{personalizeRecognition(announcement.message || 'تظهر رسالتك هنا أثناء الكتابة.', member, sender)}</p>
        </div>
      </div>
      {attachment && <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-current/20 bg-white/50 p-3">
        <FileBadge aria-hidden="true" className="h-6 w-6 shrink-0" />
        <div className="min-w-0 flex-1"><p className="text-sm font-bold break-words">{attachment.name || 'شهادة الشكر'}</p><p className="mt-1 text-xs">{attachment.kind === 'file' ? `${(attachment.size / 1024 / 1024).toFixed(1)} MB · ${attachment.contentType === 'application/pdf' ? 'PDF' : 'صورة'}` : 'رابط مرفق'}</p></div>
        {attachment.kind === 'file' ? <button type="button" disabled={preview || downloading} onClick={() => void download()} className="ui-button ui-button-secondary text-xs">{downloading ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Download aria-hidden="true" className="h-4 w-4" />}{downloading ? 'جاري التحميل…' : 'تحميل الشهادة'}</button> : url && <a href={url} target="_blank" rel="noopener noreferrer" className="ui-button ui-button-secondary text-xs">فتح المرفق <ExternalLink aria-hidden="true" className="h-4 w-4" /></a>}
      </div>}
      {sender && <p className="mt-4 text-xs font-semibold">بكل تقدير، {sender}</p>}
    </article>
  );
}

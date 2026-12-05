import type { Announcement, UserProfile } from './hooks';

export type AnnouncementAttachment =
  | { kind: 'link'; url: string; name: string }
  | { kind: 'file'; storagePath: string; name: string; size: number; contentType: string };

export const MAX_CERTIFICATE_SIZE = 10 * 1024 * 1024;
export const CERTIFICATE_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
export const RECOGNITION_STYLES = [
  { id: 'gold', name: 'ذهبي', gradient: 'from-amber-100 to-orange-100 text-amber-900 border-amber-200' },
  { id: 'blue', name: 'أزرق', gradient: 'from-blue-100 to-indigo-100 text-blue-900 border-blue-200' },
  { id: 'green', name: 'زمردي', gradient: 'from-emerald-100 to-teal-100 text-emerald-900 border-emerald-200' },
  { id: 'purple', name: 'بنفسجي', gradient: 'from-purple-100 to-pink-100 text-purple-900 border-purple-200' },
  { id: 'rose', name: 'وردي', gradient: 'from-rose-100 to-red-100 text-rose-900 border-rose-200' },
] as const;
export const RECOGNITION_TEMPLATES = [
  { name: 'شكر على التنظيم', title: 'شكرًا {الاسم} على التنظيم المميز', message: 'نقدّر جهودك في التنظيم وحرصك على أدق التفاصيل. مساهمتك مع قسم {القسم} صنعت فرقًا في نجاح الفعالية، وهذه شهادة شكر تقديرًا لعطائك.', type: 'reward', icon: 'Trophy' },
  { name: 'عضو متميز', title: 'عطاء يستحق التقدير، {الاسم}', message: 'شكرًا لمبادرتك والتزامك وجودة عملك. نفخر بوجودك ضمن فريق IEEE Qassim، ونتطلع إلى إنجازاتك القادمة.', type: 'reward', icon: 'Star' },
  { name: 'ترحيب بعضو', title: 'أهلًا {الاسم} في الفريق', message: 'سعداء بانضمامك إلى قسم {القسم}. نتمنى لك تجربة مليئة بالتعلّم والإنجاز والأثر الجميل.', type: 'welcome', icon: 'PartyPopper' },
] as const;

export function safeAttachmentUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
export function certificateFileError(file: Pick<File, 'size' | 'type'>): string | null {
  if (!CERTIFICATE_TYPES.includes(file.type)) return 'اختر ملف PDF أو صورة PNG أو JPG أو WebP.';
  if (file.size <= 0 || file.size > MAX_CERTIFICATE_SIZE) return 'حجم المرفق يجب أن يكون أكبر من صفر ولا يتجاوز 10 ميجابايت.';
  return null;
}
export function personalizeRecognition(text: string, member?: UserProfile | null, sender = '') {
  const values: Record<string, string> = {
    'الاسم': member?.displayName || member?.name || 'عضو الفريق',
    'القسم': member?.areas?.join(' و ') || member?.area || 'الفريق',
    'المسمى': member?.position || 'عضو الفريق',
    'المرسل': sender || 'إدارة الفريق',
  };
  return text.replace(/\{(الاسم|القسم|المسمى|المرسل)\}/g, (_, key: string) => values[key]);
}
export function matchesAnnouncementAudience(announcement: Announcement, member?: UserProfile | null) {
  if (!member) return false;
  // IDs take precedence so renames or duplicate names cannot change new recipients.
  if (announcement.targetUserIds?.length) return announcement.targetUserIds.includes(member.id);
  const names = [member.name, member.displayName, member.email].filter(Boolean);
  if (announcement.targetUser) return names.includes(announcement.targetUser);
  if (announcement.targetUsers?.length) return announcement.targetUsers.some(name => names.includes(name));
  const leader = member.role === 'admin' || member.role === 'manager';
  if (announcement.targetRole === 'leaders' && !leader) return false;
  if (announcement.targetRole === 'members' && leader) return false;
  if (announcement.targetDepartments?.length) return announcement.targetDepartments.some(area => (member.areas?.length ? member.areas : [member.area]).includes(area));
  return true;
}
export function announcementExpired(announcement: Pick<Announcement, 'expiresAt'>, now = Date.now()) {
  if (!announcement.expiresAt) return false;
  const end = new Date(`${announcement.expiresAt}T23:59:59.999`).getTime();
  return Number.isFinite(end) && end < now;
}
export function announcementVisible(announcement: Announcement, member?: UserProfile | null, now = Date.now()) {
  return announcement.isActive && !announcementExpired(announcement, now) && matchesAnnouncementAudience(announcement, member);
}

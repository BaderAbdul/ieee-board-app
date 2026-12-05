import { ref, uploadBytes, getBlob, deleteObject } from 'firebase/storage';
import { storage } from './firebase';
import { certificateFileError, type AnnouncementAttachment } from './announcements';

export async function uploadAnnouncementFile(id: string, file: File): Promise<AnnouncementAttachment & { kind: 'file' }> {
  const error = certificateFileError(file);
  if (error) throw new Error(error);
  const storagePath = `announcementAttachments/${id}/${crypto.randomUUID()}`;
  await uploadBytes(ref(storage, storagePath), file, { contentType: file.type });
  return { kind: 'file', storagePath, name: file.name, size: file.size, contentType: file.type };
}
export async function removeAnnouncementFile(storagePath: string) {
  await deleteObject(ref(storage, storagePath));
}
export async function downloadAnnouncementFile(attachment: AnnouncementAttachment & { kind: 'file' }) {
  const blob = await getBlob(ref(storage, attachment.storagePath));
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = attachment.name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

import { collection, addDoc, serverTimestamp, getDocs } from 'firebase/firestore';
import { auth, db } from './firebase';
import { resolveAudience, AudienceConfig } from './audience';
import { UserProfile } from './hooks';

export interface NotifyParams {
  title: string;
  body: string;
  link?: string;
  audience: AudienceConfig;
  allUsers?: UserProfile[]; // Optional. Will fetch from Firestore if missing.
  sourceId?: string; // e.g. event ID, task ID
  type?: 'system' | 'event' | 'task' | 'project' | 'announcement';
}

/**
 * Centralized notification service.
 * 1. Resolves audience to specific user IDs.
 * 2. Writes an AppNotification to Firestore.
 * 3. Triggers Apps Script webhook to send FCM/Email if applicable.
 */
export async function notify({
  title,
  body,
  link,
  audience,
  allUsers,
  sourceId,
  type = 'system'
}: NotifyParams) {
  let usersToSearch = allUsers;

  if (!usersToSearch) {
    const snap = await getDocs(collection(db, 'users'));
    usersToSearch = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserProfile));
  }

  // 1. Resolve audience
  const userIds = resolveAudience(audience, usersToSearch);
  if (userIds.length === 0) return null;

  // 2. Add to Firestore notifications collection
  const notifRef = await addDoc(collection(db, 'notifications'), {
    title,
    message: body,
    link: link || null,
    userIds,
    readBy: [],
    sourceId: sourceId || null,
    type,
    createdAt: serverTimestamp()
  });

  // 3. Trigger Apps Script for Push Notifications and Emails
  const emails: string[] = [];
  const fcmTokens: string[] = [];

  const isAll = userIds.includes('all');

  usersToSearch.forEach(u => {
    if (isAll || userIds.includes(u.id)) {
      if (u.email) emails.push(u.email);
      if (u.fcmTokens && Array.isArray(u.fcmTokens)) {
        fcmTokens.push(...u.fcmTokens);
      }
    }
  });

  const webhookUrl = process.env.NEXT_PUBLIC_APPS_SCRIPT_URL;
  if (webhookUrl && (emails.length > 0 || fcmTokens.length > 0)) {
    try {
      fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'send_notifications',
          idToken: await auth.currentUser?.getIdToken(),
          title,
          body,
          link: link || "https://ieeequ.web.app/notifications",
          emails,
          tokens: fcmTokens,
        })
      }).catch(err => console.error("Apps script fetch error:", err));
      // We don't await the fetch so we don't block the UI
    } catch (err) {
      console.error("Failed to trigger webhook for notifications:", err);
    }
  }

  return notifRef.id;
}

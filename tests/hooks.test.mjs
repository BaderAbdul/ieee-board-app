import { test } from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
const requireDependency = createRequire(import.meta.url);

function loadHooks(options = {}) {
  const notifications = [];
  const writes = [];
  const uploaded = [];
  const removed = [];
  const hooksPath = path.resolve('src/lib/hooks.ts');
  const output = ts.transpileModule(fs.readFileSync(hooksPath, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = new Module(hooksPath);
  mod.filename = hooksPath;
  mod.paths = requireDependency.resolve.paths('firebase') || [];
  const realRequire = mod.require.bind(mod);
  mod.require = id => {
    if (id === 'react') return { useState: initial => [initial, () => {}], useEffect: () => {} };
    if (id === '@/context/AuthContext') return { useAuth: () => ({ profile: { role: 'manager' } }) };
    if (id === './firebase') return { db: {} };
    if (id === './notify') return { notify: async payload => { if (options.notificationFails) throw new Error('notification failed'); notifications.push(payload); } };
    if (id === './announcement-files') return { uploadAnnouncementFile: async (id, file) => { const attachment = { kind: 'file', storagePath: `announcementAttachments/${id}/file`, name: file.name, contentType: file.type, size: file.size }; uploaded.push(attachment); return attachment; }, removeAnnouncementFile: async storagePath => { removed.push(storagePath); } };
    if (id === './permissions') return { isApproved: () => true };
    if (id === './links') return {
      projectLink: key => `/projects/details?id=${key}`,
      taskLink: key => `/tasks?task=${key}`,
    };
    if (id === 'firebase/firestore') return {
      collection: (_db, name) => name,
      serverTimestamp: () => 'server-time',
      doc: (...parts) => ({ id: parts.length === 1 ? 'generated-announcement' : parts.at(-1), collection: 'announcements' }),
      setDoc: async (ref, data, settings) => { if (options.writeFails) throw new Error('write failed'); writes.push({ collection: ref.collection, data, options: settings }); },
      updateDoc: async (ref, data) => { writes.push({ collection: ref.collection, data, updated: true }); },
      addDoc: async (collection, data) => { writes.push({ collection, data }); return { id: 'generated-id' }; },
    };
    return realRequire(id);
  };
  mod._compile(output, hooksPath);
  return { hooks: mod.exports, notifications, writes, uploaded, removed };
}

test('auto-created projects return their ID so tasks can link to the saved project', async () => {
  const { hooks, writes, notifications } = loadHooks();
  const id = await hooks.useProjects().addProject({ title: 'New project', owners: ['Alice'] });
  assert.equal(id, 'generated-id');
  assert.equal(writes[0].collection, 'projects');
  assert.equal(notifications[0].link, '/projects/details?id=generated-id');
});
test('new task notifications carry the ID of the saved task', async () => {
  const { hooks, notifications } = loadHooks();
  const id = await hooks.useTasks().addTask({ title: 'New task', owner: 'Alice' });
  assert.equal(id, 'generated-id');
  assert.equal(notifications[0].link, '/tasks?task=generated-id');
});


test('zero-point task evaluations retain their parameters and receive a neutral notification', async () => {
  const { hooks, writes, notifications } = loadHooks();
  const evaluation = { model: 'events-task-v1', taskSize: 'major', ratings: { deadline: 2, requirements: 5, quality: 5, communication: 5 }, total: 17, label: 'تحقق جزئي', capped: true, notes: 'سياق التقييم' };
  await hooks.usePoints().awardPoints({ userId: 'member1', userName: 'Member', amount: 0, reason: 'Task', departmentId: 'الفعاليات والأنشطة', awardedByEmail: 'manager@example.test', awardedByName: 'Manager', evaluation });
  assert.equal(writes[0].collection, 'points_transactions');
  assert.equal(writes[0].data.amount, 0);
  assert.deepEqual(writes[0].data.evaluation, evaluation);
  assert.equal(writes[0].data.createdAt, 'server-time');
  assert.match(notifications[0].body, /بدون تغيير رصيد النقاط/);
  assert.deepEqual(notifications[0].audience.userIds, ['member1']);
});

test('negative evaluation notifications describe a deduction', async () => {
  const { hooks, notifications, writes } = loadHooks();
  await hooks.usePoints().awardPoints({ userId: 'member1', userName: 'Member', amount: -8, reason: 'Task', departmentId: 'الفعاليات والأنشطة', awardedByEmail: 'manager@example.test', awardedByName: 'Manager' });
  assert.equal(writes[0].data.amount, -8);
  assert.match(notifications[0].body, /تم خصم 8 نقاط/);
});


test('recognition notifications use stable recipient IDs and link to the certificate record', async () => {
  const { hooks, notifications, writes } = loadHooks();
  const result = await hooks.useAnnouncements().addAnnouncement({ title: 'Thanks {الاسم}', message: 'Thank you', type: 'reward', targetUserIds: ['member1'], isActive: true, attachment: { kind: 'link', name: 'Certificate', url: 'https://example.test/certificate' } });
  assert.equal(result.id, 'generated-announcement');
  assert.equal(result.notificationSent, true);
  assert.deepEqual(notifications[0].audience.userIds, ['member1']);
  assert.equal(notifications[0].audience.type, 'users');
  assert.equal(notifications[0].link, '/profile#recognition-generated-announcement');
  assert.equal(writes[0].data.attachment.name, 'Certificate');
  assert.deepEqual(writes[0].data.targetUserIds, ['member1']);
});
test('editing a recognition record preserves creation time and does not resend notifications', async () => {
  const { hooks, notifications, writes } = loadHooks();
  await hooks.useAnnouncements().addAnnouncement({ title: 'Edited', message: 'Text', type: 'reward', targetUserIds: ['member1'], isActive: true, attachment: null, senderName: 'قسم التنظيم', createdByName: 'Original admin', createdByEmail: 'admin@example.test' }, null, 'existing-id');
  assert.equal(notifications.length, 0);
  assert.equal('createdAt' in writes[0].data, false);
  assert.equal(writes[0].data.attachment, null);
  assert.equal(writes[0].updated, true);
  assert.equal(writes[0].data.senderName, 'قسم التنظيم');
  assert.equal(writes[0].data.createdByName, 'Original admin');
  assert.equal(writes[0].data.createdByEmail, 'admin@example.test');
});


test('a saved recognition record is not reported as failed when notification delivery fails', async () => {
  const { hooks, writes } = loadHooks({ notificationFails: true });
  const result = await hooks.useAnnouncements().addAnnouncement({ title: 'Thanks', message: 'Text', type: 'reward', targetUserIds: ['member1'], isActive: true });
  assert.equal(writes.length, 1);
  assert.equal(result.notificationSent, false);
});
test('uploaded certificate is attached only after upload succeeds and cleaned up on failed publication', async () => {
  const data = { title: 'Thanks', message: 'Text', type: 'reward', targetUserIds: ['member1'], isActive: true };
  const file = { name: 'certificate.pdf', type: 'application/pdf', size: 8 };
  const success = loadHooks();
  await success.hooks.useAnnouncements().addAnnouncement(data, file);
  assert.equal(success.writes[0].data.attachment.storagePath, 'announcementAttachments/generated-announcement/file');
  const failed = loadHooks({ writeFails: true });
  await assert.rejects(failed.hooks.useAnnouncements().addAnnouncement(data, file));
  assert.equal(failed.notifications.length, 0);
  assert.deepEqual(failed.removed, ['announcementAttachments/generated-announcement/file']);
});

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { initializeApp, deleteApp } from 'firebase/app';
import {
  initializeFirestore, connectFirestoreEmulator, doc, getDoc, getDocs,
  setDoc, updateDoc, deleteDoc, collection, query, where, arrayUnion, orderBy, setLogLevel,
} from 'firebase/firestore';

// Tests never fall back to production: use a demo project and loopback only.
const host = process.env.FIRESTORE_EMULATOR_HOST;
if (host && !/^(127\.0\.0\.1|localhost):\d+$/.test(host)) throw new Error('Use a local emulator only');
const project = 'demo-ieee-review';
setLogLevel('silent');
const apps = [];
const profiles = {
  admin: { role: 'admin', name: 'Admin' },
  manager: { role: 'manager', name: 'Manager' },
  member: { role: 'member', name: 'Member' },
  other: { role: 'member', name: 'Other' },
  pending: { role: 'user', name: 'Pending' },
};
const databases = {};
async function seed(path, data) {
  const fields = {};
  for (const [key, value] of Object.entries(data)) {
    fields[key] = Array.isArray(value)
      ? { arrayValue: { values: value.map(stringValue => ({ stringValue })) } }
      : { stringValue: value };
  }
  const result = await fetch(`http://${host}/v1/projects/${project}/databases/(default)/documents/${path}`, {
    method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
  });
  assert.equal(result.ok, true, await result.text());
}
function client(uid) {
  const app = initializeApp({ projectId: project, apiKey: 'demo' }, `rules-${uid}`);
  apps.push(app);
  const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
  connectFirestoreEmulator(db, host.split(':')[0], Number(host.split(':')[1]), {
    mockUserToken: { sub: uid, email: `${uid}@example.test` },
  });
  return db;
}
async function denied(operation) {
  await assert.rejects(operation, error => error.code === 'permission-denied');
}

before(async () => {
  if (!host) return;
  const content = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
  const loaded = await fetch(`http://${host}/emulator/v1/projects/${project}:securityRules`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content }] } }),
  });
  assert.equal(loaded.ok, true, await loaded.text());
  const cleared = await fetch(`http://${host}/emulator/v1/projects/${project}/databases/(default)/documents`, { method: 'DELETE', headers: { Authorization: 'Bearer owner' } });
  assert.equal(cleared.ok, true);
  for (const [id, data] of Object.entries(profiles)) {
    await seed(`users/${id}`, { ...data, email: `${id}@example.test`, position: 'Member', area: 'Engineering' });
    databases[id] = client(id);
  }
  databases.new = client('new');
  await seed('tasks/assigned', { title: 'Task', owner: 'Member', status: 'To Do' });
  await seed('projects/example', { title: 'Example', owner: 'Member' });
  await seed('notifications/public', { title: 'Public', userIds: ['all'], readBy: [], createdAt: '2026-10-27T10:00:00Z' });
  await seed('notifications/private', { title: 'Private', userIds: ['other'], readBy: [], createdAt: '2026-10-27T10:00:00Z' });
});
after(async () => { await Promise.all(apps.map(deleteApp)); });
const rulesTest = (name, run) => test(name, { skip: !host }, run);

rulesTest('new accounts cannot self-approve, but can create a pending profile', async () => {
  const profile = { email: 'new@example.test', name: 'New', position: 'Member', area: 'قيد الانتظار' };
  await denied(setDoc(doc(databases.new, 'users/new'), { ...profile, role: 'member' }));
  await setDoc(doc(databases.new, 'users/new'), { ...profile, role: 'user' });
  await denied(updateDoc(doc(databases.new, 'users/new'), { role: 'admin' }));
});
rulesTest('pending accounts cannot read, create, or delete team work', async () => {
  await denied(getDoc(doc(databases.pending, 'tasks/assigned')));
  await denied(setDoc(doc(databases.pending, 'projects/bypass'), { title: 'Bypass' }));
  await denied(deleteDoc(doc(databases.pending, 'tasks/assigned')));
  await denied(getDocs(collection(databases.pending, 'users')));
});
rulesTest('managers cannot promote themselves or other members to admin', async () => {
  await denied(updateDoc(doc(databases.manager, 'users/manager'), { role: 'admin' }));
  await denied(updateDoc(doc(databases.manager, 'users/other'), { role: 'admin' }));
});
rulesTest('administrators can approve a member', async () => {
  await updateDoc(doc(databases.admin, 'users/new'), { role: 'member' });
  assert.equal((await getDoc(doc(databases.new, 'users/new'))).data().role, 'member');
});
rulesTest('members can change their display name but cannot impersonate an assignee', async () => {
  await updateDoc(doc(databases.other, 'users/other'), { displayName: 'My display name' });
  await denied(updateDoc(doc(databases.other, 'users/other'), { name: 'Member' }));
  await denied(updateDoc(doc(databases.other, 'users/other'), { areas: ['Leadership'] }));
});
rulesTest('assignees can move and submit tasks; unrelated members cannot', async () => {
  await updateDoc(doc(databases.member, 'tasks/assigned'), { status: 'Doing', submissionLink: 'https://example.test/work' });
  await denied(updateDoc(doc(databases.other, 'tasks/assigned'), { status: 'Done' }));
  await denied(updateDoc(doc(databases.member, 'tasks/assigned'), { owner: 'Other' }));
  await denied(updateDoc(doc(databases.member, 'tasks/assigned'), { isArchived: true }));
});
rulesTest('managers retain project and task management', async () => {
  await updateDoc(doc(databases.manager, 'projects/example'), { title: 'Updated' });
  await updateDoc(doc(databases.manager, 'tasks/assigned'), { title: 'Updated' });
  await denied(deleteDoc(doc(databases.member, 'projects/example')));
});
rulesTest('archived tasks stay readable but assignees cannot change or submit them', async () => {
  const ref = doc(databases.manager, 'tasks/archived-readonly');
  await setDoc(ref, { title: 'Archived', owner: 'Member', status: 'Done', isArchived: true });
  const memberRef = doc(databases.member, 'tasks/archived-readonly');
  assert.equal((await getDoc(memberRef)).data().status, 'Done');
  await denied(updateDoc(memberRef, { status: 'Doing' }));
  await denied(updateDoc(memberRef, { submissionLink: 'https://example.test/changed' }));
  await denied(updateDoc(memberRef, { isArchived: false, status: 'Doing' }));
  await updateDoc(ref, { isArchived: false });
  await updateDoc(memberRef, { status: 'Doing' });
});
rulesTest('camelCase deliverable collections work and optional links do not prevent saving', async () => {
  const ref = doc(databases.manager, 'projectTasks/deliverable');
  await setDoc(ref, { title: 'Deliverable', projectId: 'example', status: 'To Do', linkedTaskId: undefined });
  assert.equal((await getDoc(ref)).data().linkedTaskId, undefined);
  await updateDoc(doc(databases.member, 'projectTasks/deliverable'), { status: 'Review', submissionText: 'Done' });
  await denied(updateDoc(doc(databases.member, 'projectTasks/deliverable'), { status: 'Done', rating: 5 }));
  await updateDoc(ref, { status: 'Done', rating: 5 });
});
rulesTest('managers can save points without a linked task and manage handoffs', async () => {
  await setDoc(doc(databases.manager, 'points_transactions/award'), { amount: 10, userId: 'member', taskId: undefined });
  assert.equal((await getDoc(doc(databases.member, 'points_transactions/award'))).data().amount, 10);
  await setDoc(doc(databases.manager, 'projectHandoffs/handoff'), { title: 'Handoff', status: 'Not Ready' });
  assert.equal((await getDoc(doc(databases.member, 'projectHandoffs/handoff'))).exists(), true);
  await denied(deleteDoc(doc(databases.member, 'projectHandoffs/handoff')));
});
rulesTest('notification queries expose only a user’s own and public notifications', async () => {
  const q = query(collection(databases.member, 'notifications'), where('userIds', 'array-contains-any', ['all', 'member']), orderBy('createdAt', 'desc'));
  const result = await getDocs(q);
  assert.deepEqual(result.docs.map(item => item.id), ['public']);
  await denied(getDoc(doc(databases.member, 'notifications/private')));
  await denied(getDocs(collection(databases.member, 'notifications')));
});
rulesTest('notification read receipts preserve other readers and cannot be forged', async () => {
  await Promise.all([
    updateDoc(doc(databases.member, 'notifications/public'), { readBy: arrayUnion('member') }),
    updateDoc(doc(databases.other, 'notifications/public'), { readBy: arrayUnion('other') }),
  ]);
  const ref = doc(databases.member, 'notifications/public');
  assert.deepEqual(new Set((await getDoc(ref)).data().readBy), new Set(['member', 'other']));
  await denied(updateDoc(ref, { readBy: ['member'] }));
  await denied(updateDoc(ref, { message: 'Forged message' }));
});

rulesTest('calculated evaluations preserve zero and negative points; members cannot award or edit them', async () => {
  const evaluation = { model: 'events-task-v1', taskSize: 'major', ratings: { deadline: 2, requirements: 5, quality: 5, communication: 5 }, total: 17, label: 'تحقق جزئي', capped: true, notes: 'Test' };
  const ref = doc(databases.manager, 'points_transactions/calculated');
  await setDoc(ref, { userId: 'member', amount: 0, reason: 'Test', departmentId: 'الفعاليات والأنشطة', evaluation });
  const stored = (await getDoc(doc(databases.member, 'points_transactions/calculated'))).data();
  assert.equal(stored.amount, 0);
  assert.deepEqual(stored.evaluation, evaluation);
  await denied(setDoc(doc(databases.member, 'points_transactions/forged'), { userId: 'member', amount: 10, evaluation }));
  await denied(updateDoc(doc(databases.member, 'points_transactions/calculated'), { amount: 10 }));
  await updateDoc(ref, { amount: -8, evaluation: { ...evaluation, ratings: { deadline: 1, requirements: 1, quality: 1, communication: 1 }, total: 4, label: 'قصور شديد', capped: false } });
  assert.equal((await getDoc(ref)).data().amount, -8);
});

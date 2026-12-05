import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { initializeApp, deleteApp } from 'firebase/app';
import { getStorage, connectStorageEmulator, ref, uploadBytes, getBytes, deleteObject } from 'firebase/storage';

const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST;
const storageHost = process.env.FIREBASE_STORAGE_EMULATOR_HOST;
for (const host of [firestoreHost, storageHost]) if (host && !/^(127\.0\.0\.1|localhost):\d+$/.test(host)) throw new Error('Loopback emulators only');
const enabled = !!firestoreHost && !!storageHost;
const project = 'demo-ieee-review';
const apps = [];
const stores = {};
const fixture = new Uint8Array([37, 80, 68, 70, 45, 49, 46, 55]);
async function seed(path, data) {
  const fields = Object.fromEntries(Object.entries(data).map(([key, value]) => [key, Array.isArray(value) ? { arrayValue: { values: value.map(stringValue => ({ stringValue })) } } : { stringValue: value }]));
  const response = await fetch(`http://${firestoreHost}/v1/projects/${project}/databases/(default)/documents/${path}`, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }) });
  assert.equal(response.ok, true, await response.text());
}
async function denied(promise) { await assert.rejects(promise, error => error.code === 'storage/unauthorized'); }
before(async () => {
  if (!enabled) return;
  for (const [uid, role] of [['certificate-admin', 'admin'], ['certificate-member', 'member'], ['certificate-other', 'member'], ['certificate-pending', 'user']]) {
    await seed(`users/${uid}`, { role, name: uid });
    const app = initializeApp({ projectId: project, apiKey: 'demo', storageBucket: `${project}.appspot.com` }, `certificate-${uid}`);
    apps.push(app);
    const storage = getStorage(app);
    connectStorageEmulator(storage, storageHost.split(':')[0], Number(storageHost.split(':')[1]), { mockUserToken: { sub: uid, email: `${uid}@example.test` } });
    stores[uid.replace('certificate-', '')] = storage;
  }
  await seed('announcements/certificate-targeted', { targetUserIds: ['certificate-member'] });
  await seed('announcements/certificate-public', { targetUserIds: [] });
});
after(async () => { await Promise.all(apps.map(deleteApp)); });
const rulesTest = (name, fn) => test(name, { skip: !enabled }, fn);
rulesTest('admin uploads a certificate, recipient downloads exact bytes, other members and pending accounts are denied', async () => {
  const path = 'announcementAttachments/certificate-targeted/document';
  await uploadBytes(ref(stores.admin, path), fixture, { contentType: 'application/pdf' });
  assert.deepEqual(new Uint8Array(await getBytes(ref(stores.member, path))), fixture);
  await denied(getBytes(ref(stores.other, path)));
  await denied(getBytes(ref(stores.pending, path)));
  await denied(uploadBytes(ref(stores.member, path), fixture, { contentType: 'application/pdf' }));
  await denied(deleteObject(ref(stores.member, path)));
});
rulesTest('certificate uploads reject executable images, empty files and oversized files', async () => {
  const path = 'announcementAttachments/certificate-targeted/invalid';
  await denied(uploadBytes(ref(stores.admin, path), fixture, { contentType: 'image/svg+xml' }));
  await denied(uploadBytes(ref(stores.admin, path), new Uint8Array(), { contentType: 'application/pdf' }));
  await denied(uploadBytes(ref(stores.admin, path), new Uint8Array(10 * 1024 * 1024 + 1), { contentType: 'application/pdf' }));
});
rulesTest('public attachments work for approved members and changing recipients revokes prior access', async () => {
  const path = 'announcementAttachments/certificate-public/document';
  await uploadBytes(ref(stores.admin, path), fixture, { contentType: 'image/png' });
  assert.deepEqual(new Uint8Array(await getBytes(ref(stores.other, path))), fixture);
  await seed('announcements/certificate-public', { targetUserIds: ['certificate-member'] });
  await denied(getBytes(ref(stores.other, path)));
  assert.deepEqual(new Uint8Array(await getBytes(ref(stores.member, path))), fixture);
});
rulesTest('legacy upload paths retain existing permissions and cannot grant certificate access', async () => {
  await uploadBytes(ref(stores.member, 'deliverables/legacy-review.pdf'), fixture, { contentType: 'application/pdf' });
  assert.deepEqual(new Uint8Array(await getBytes(ref(stores.other, 'deliverables/legacy-review.pdf'))), fixture);
  await denied(getBytes(ref(stores.other, 'announcementAttachments/certificate-targeted/document')));
});

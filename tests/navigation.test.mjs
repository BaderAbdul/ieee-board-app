import { test } from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const requireTypeScript = createRequire(import.meta.url);
const loadTypeScript = (module, filename) => {
  module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText, filename);
};
requireTypeScript.extensions['.ts'] = loadTypeScript;
const { isAssignedTo, canManage } = requireTypeScript('../src/lib/permissions.ts');
const { normalizeTask, normalizeProject, normalizeProjectTask, normalizeEvent } = requireTypeScript('../src/lib/calendar-utils.ts');
test('profile ownership includes both legacy and multiple owners, without matching blank names', () => {
  assert.equal(isAssignedTo({ owners: ['Alice', 'Bob'] }, 'Bob'), true);
  assert.equal(isAssignedTo({ owner: 'Alice' }, 'Alice'), true);
  assert.equal(isAssignedTo({ owner: 'Other', owners: ['Alice'] }, 'Bob'), false);
  assert.equal(isAssignedTo({ owner: '' }, ''), false);
});
test('manager role grants management controls', () => {
  assert.equal(canManage({ role: 'manager' }), true);
  assert.equal(canManage({ role: 'admin' }), true);
  assert.equal(canManage({ role: 'member' }), false);
  assert.equal(canManage({ role: 'user' }), false);
});
test('calendar items point to the actual item routes, with encoded IDs', () => {
  assert.equal(normalizeTask({ id: 'task & 1', deadline: '2026-11-01' }).link, '/tasks?task=task%20%26%201');
  assert.equal(normalizeProject({ id: 'project1', deadline: '2026-11-01' }).link, '/projects/details?id=project1');
  assert.equal(normalizeProjectTask({ id: 'deliverable1', projectId: 'project1', deadline: '2026-11-01' }).link, '/projects/details?id=project1&task=deliverable1');
  assert.equal(normalizeEvent({ id: 'event1', start: '2026-11-01' }).link, '/calendar?event=event1');
});

test('calendar status labels match task values and preserve legacy project statuses', () => {
  const { calendarStatus } = requireTypeScript('../src/lib/calendar-utils.ts');
  assert.equal(calendarStatus('Doing').label, 'قيد التنفيذ');
  assert.equal(calendarStatus('Blocked').label, 'متوقفة');
  assert.notEqual(calendarStatus('Blocked').className, calendarStatus('To Do').className);
  assert.equal(calendarStatus('In Progress').label, calendarStatus('Doing').label);
  assert.equal(calendarStatus('Review').label, 'للمراجعة');
  assert.equal(calendarStatus('Done').label, 'مكتملة');
  assert.equal(calendarStatus('To Do').label, 'قيد الانتظار');
  assert.equal(calendarStatus('Custom').label, 'Custom');
});

test('personal dashboard prioritizes overdue work and excludes archived, done and unassigned tasks', () => {
  const { personalTaskQueue } = requireTypeScript('../src/lib/dashboard.ts');
  const now = new Date('2026-10-27T12:00:00');
  const base = { status: 'To Do', priority: 'Medium', owners: ['Alice'] };
  const queue = personalTaskQueue([
    { ...base, id: 'future', deadline: '2026-10-30' },
    { ...base, id: 'today', deadline: '2026-10-27' },
    { ...base, id: 'overdue', deadline: '2026-10-26' },
    { ...base, id: 'blocked', status: 'Blocked', deadline: '2026-10-29' },
    { ...base, id: 'done', status: 'Done', deadline: '2026-10-20' },
    { ...base, id: 'archived', isArchived: true, deadline: '2026-10-20' },
    { ...base, id: 'other', owners: ['Bob'], deadline: '2026-10-20' },
  ], 'Alice', now);
  assert.deepEqual(queue.map(task => task.id), ['overdue', 'blocked', 'today', 'future']);
  assert.deepEqual(personalTaskQueue(queue, '', now), []);
});

test('a date-only deadline stays current throughout its local due day', () => {
  const { taskIsOverdue } = requireTypeScript('../src/lib/dashboard.ts');
  const task = { deadline: '2026-10-27', status: 'Doing' };
  assert.equal(taskIsOverdue(task, new Date('2026-10-27T23:59:00')), false);
  assert.equal(taskIsOverdue(task, new Date('2026-10-28T00:00:00')), true);
  assert.equal(taskIsOverdue({ ...task, status: 'Done' }, new Date('2026-10-28T12:00:00')), false);
  assert.equal(taskIsOverdue({ ...task, deadline: 'invalid' }), false);
});


test('leaderboards merge department IDs and names and preserve deductions', () => {
  const { buildDepartmentLeaderboards } = requireTypeScript('../src/lib/leaderboard.ts');
  const groups = buildDepartmentLeaderboards([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], [
    { userId: 'a', departmentId: 'events', amount: 10 },
    { userId: 'a', departmentId: 'الفعاليات', amount: -3 },
    { userId: 'b', departmentId: 'events', amount: 5 },
    { userId: 'b', departmentId: 'events', amount: NaN },
  ], [{ id: 'events', name: 'الفعاليات' }]);
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].members.map(row => [row.member.id, row.points, row.rank]), [['a', 7, 1], ['b', 5, 2]]);
});

test('hidden departments stay out of summary and tabs for ID and name transactions without changing points', () => {
  const { buildDepartmentLeaderboards } = requireTypeScript('../src/lib/leaderboard.ts');
  const users = [{ id: 'a', name: 'A' }];
  const points = [
    { userId: 'a', departmentId: 'hidden', amount: 10 },
    { userId: 'a', departmentId: 'مخفي', amount: 5 },
    { userId: 'a', departmentId: 'visible', amount: 3 },
  ];
  const departments = [
    { id: 'hidden', name: 'مخفي', showInLeaderboard: false },
    { id: 'visible', name: 'ظاهر' },
  ];
  const snapshot = JSON.stringify(points);
  assert.deepEqual(buildDepartmentLeaderboards(users, points, departments).map(group => group.key), ['visible']);
  assert.equal(JSON.stringify(points), snapshot);
  const restored = buildDepartmentLeaderboards(users, points, departments.map(department => ({ ...department, showInLeaderboard: true })));
  assert.equal(restored.find(group => group.key === 'hidden').members[0].points, 15);
});

test('equal scores share a competition rank, including all tied podium members', () => {
  const { buildDepartmentLeaderboards } = requireTypeScript('../src/lib/leaderboard.ts');
  const users = ['a','b','c','d','e'].map(id => ({ id, name: id }));
  const points = [10,10,5,5,1].map((amount, i) => ({ userId: users[i].id, amount, departmentId: 'dept' }));
  const [group] = buildDepartmentLeaderboards(users, points, [{ id: 'dept', name: 'Department' }]);
  assert.deepEqual(group.members.map(row => row.rank), [1,1,3,3,5]);
  assert.deepEqual(group.members.map(row => row.tied), [true,true,true,true,false]);
  assert.equal(group.members.filter(row => row.rank <= 3).length, 4);
});

test('summary retains legacy departments and general points without fabricated winners', () => {
  const { buildDepartmentLeaderboards } = requireTypeScript('../src/lib/leaderboard.ts');
  const users = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }];
  const groups = buildDepartmentLeaderboards(users, [
    { userId: 'a', departmentId: 'قسم سابق', amount: 3 },
    { userId: 'b', amount: 4 },
    { userId: 'a', departmentId: 'empty', amount: -2 },
    { userId: 'missing-user', departmentId: 'empty', amount: 100 },
  ], [{ id: 'empty', name: 'Empty' }]);
  assert.equal(groups.find(group => group.key === 'empty').members.length, 0);
  assert.equal(groups.find(group => group.name === 'قسم سابق').members[0].points, 3);
  assert.equal(groups.find(group => group.name === 'عام').members[0].points, 4);
  assert.deepEqual(buildDepartmentLeaderboards(users, [], []), []);
});


test('archives include only archived entries and distinguish task/project IDs', () => {
  const { buildArchiveEntries } = requireTypeScript('../src/lib/archive.ts');
  const entries = buildArchiveEntries([
    { id: 'same', title: 'Archived task', isArchived: true, projectId: 'same', owners: [], owner: 'Alice', departmentIds: ['events','الفعاليات'] },
    { id: 'active', title: 'Active task', isArchived: false },
  ], [{ id: 'same', title: 'Archived project', isArchived: true }, { id: 'active', title: 'Active project' }], [{ id: 'events', name: 'الفعاليات' }]);
  assert.deepEqual(entries.map(entry => entry.key), ['project:same','task:same']);
  assert.equal(entries[1].projectTitle, 'Archived project');
  assert.deepEqual(entries[1].owners, ['Alice']);
  assert.deepEqual(entries[1].departments, [{ id: 'events', name: 'الفعاليات' }]);
});

test('archive search matches Arabic variants, owners, departments and project names with combined filters', () => {
  const { buildArchiveEntries, filterArchiveEntries } = requireTypeScript('../src/lib/archive.ts');
  const entries = buildArchiveEntries([{ id: 't', title: 'إعْلان لقاء', isArchived: true, projectId: 'p', owners: ['Alice'], departmentIds: ['events'] }], [{ id: 'p', title: 'IEEE Day', isArchived: true }], [{ id: 'events', name: 'الفعاليات' }]);
  const base = { type: 'all', search: '', department: '', sort: 'newest' };
  for (const search of ['اعلان','Alice','الفعاليات']) assert.equal(filterArchiveEntries(entries, { ...base, search }).length, 1);
  assert.equal(filterArchiveEntries(entries, { ...base, type: 'task', department: 'events', search: 'IEEE' }).length, 1);
  assert.equal(filterArchiveEntries(entries, { ...base, type: 'project', department: 'events' }).length, 0);
  assert.equal(filterArchiveEntries(entries, { ...base, search: 'missing' }).length, 0);
});

test('archive sorting preserves source order and puts undated entries last for deadline order', () => {
  const { buildArchiveEntries, filterArchiveEntries } = requireTypeScript('../src/lib/archive.ts');
  const entries = buildArchiveEntries([], [
    { id: 'old', title: 'A', isArchived: true, createdAt: { seconds: 1 } },
    { id: 'new', title: 'B', isArchived: true, deadline: '2026-11-01', createdAt: { seconds: 2 } },
  ], []);
  const base = { type: 'all', search: '', department: '' };
  assert.deepEqual(filterArchiveEntries(entries, { ...base, sort: 'newest' }).map(entry => entry.id), ['new','old']);
  assert.deepEqual(filterArchiveEntries(entries, { ...base, sort: 'deadline' }).map(entry => entry.id), ['new','old']);
  assert.deepEqual(filterArchiveEntries(entries, { ...base, sort: 'title' }).map(entry => entry.id), ['old','new']);
  assert.deepEqual(entries.map(entry => entry.id), ['old','new']);
});


test('recognition targeting uses IDs before legacy names and supports legacy recipients', () => {
  const { matchesAnnouncementAudience } = requireTypeScript('../src/lib/announcements.ts');
  const member = { id: 'alice-id', name: 'Alice', displayName: 'Renamed', email: 'alice@example.test', role: 'member', area: 'Events' };
  assert.equal(matchesAnnouncementAudience({ targetUserIds: ['alice-id'] }, member), true);
  assert.equal(matchesAnnouncementAudience({ targetUserIds: ['other-id'], targetUsers: ['Alice'] }, member), false);
  assert.equal(matchesAnnouncementAudience({ targetUser: 'alice@example.test' }, member), true);
  assert.equal(matchesAnnouncementAudience({ targetUsers: ['Renamed'] }, member), true);
  assert.equal(matchesAnnouncementAudience({ targetDepartments: ['Events'] }, member), true);
  assert.equal(matchesAnnouncementAudience({ targetRole: 'leaders' }, member), false);
  assert.equal(matchesAnnouncementAudience({}, null), false);
});
test('recognition expiration hides dashboard messages without removing personal history membership', () => {
  const { announcementVisible, matchesAnnouncementAudience } = requireTypeScript('../src/lib/announcements.ts');
  const member = { id: 'a', name: 'A', role: 'member' };
  const announcement = { targetUserIds: ['a'], isActive: true, expiresAt: '2026-11-05' };
  assert.equal(announcementVisible(announcement, member, new Date('2026-11-05T18:00:00').getTime()), true);
  assert.equal(announcementVisible(announcement, member, new Date('2026-11-06T00:00:00').getTime()), false);
  assert.equal(matchesAnnouncementAudience(announcement, member), true);
  assert.equal(announcementVisible({ ...announcement, isActive: false }, member, 0), false);
});
test('certificate links reject active content and file validation enforces type and size', () => {
  const { safeAttachmentUrl, certificateFileError } = requireTypeScript('../src/lib/announcements.ts');
  for (const url of ['javascript:alert(1)', 'data:text/html,test', 'http://example.test', 'https://user:pass@example.test', '/relative']) assert.equal(safeAttachmentUrl(url), null);
  assert.equal(safeAttachmentUrl(' https://example.test/certificate '), 'https://example.test/certificate');
  assert.equal(certificateFileError({ type: 'application/pdf', size: 10 * 1024 * 1024 }), null);
  assert.ok(certificateFileError({ type: 'application/pdf', size: 10 * 1024 * 1024 + 1 }));
  assert.ok(certificateFileError({ type: 'image/svg+xml', size: 10 }));
  assert.ok(certificateFileError({ type: 'image/png', size: 0 }));
});
test('recognition personalization replaces tokens for each recipient without evaluating content', () => {
  const { personalizeRecognition } = requireTypeScript('../src/lib/announcements.ts');
  assert.equal(personalizeRecognition('{الاسم} / {القسم} / {المسمى} / {المرسل}', { name: 'Alice', displayName: 'A', areas: ['Events', 'Media'], position: 'Member' }, 'Board'), 'A / Events و Media / Member / Board');
  assert.equal(personalizeRecognition('{الاسم}', { name: '<script>alert(1)</script>' }), '<script>alert(1)</script>');
});

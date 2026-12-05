# IEEE Qassim Board

Arabic-first management app for the IEEE Qassim founding board. Next.js statically exports the UI; Google sign-in, live data and uploads use Firebase directly. The dashboard includes goals, projects, deliverables, task boards, check-ins, points, announcements and a unified calendar.

## Local development

```sh
npm ci
cp .env.example .env.local
# Fill in the public Firebase web-app configuration.
npm run dev
```

New accounts receive `role: user` and wait for an administrator to approve them. The first administrator must be provisioned through the Firebase Console by the project owner. Authorization uses the stored role, not a hardcoded email address. Administrators manage roles; managers manage team work; members can update the status and submission link of their assigned tasks. Approval and role changes update open sessions immediately.

`users.name` is the administrator-managed assignment name used by existing data. Members edit `displayName` without rewriting assignment references. Profile counts include both `owner` and `owners[]`.

## Build and deployment

```sh
npm run build
# Webpack is also supported when Turbopack workers are unavailable:
npm run build -- --webpack
firebase deploy --only firestore:rules,firestore:indexes,storage,hosting
```

Deploy the rules, notification index and UI together. The source fixes do not change deployed Firebase rules until deployment. `out/` is the hosting artifact; `next start` does not serve a static export. Firebase Hosting provides clean URLs.

The active collections are `projectTasks` and `projectHandoffs`. No collection migration is needed. The Sheets helper in `public/google-apps-script.js` uses the Firestore REST API directly. Its handoff collection mapping matches the app. The unused `/api/sheets-sync` server route was removed because Firebase static hosting cannot execute POST routes. The Apps Script integration must authenticate its Firestore requests; a web API key alone does not grant access under the rules.

## Notifications

In-app notifications work independently of device push. To enable device push, configure `NEXT_PUBLIC_FIREBASE_VAPID_KEY` with the public Web Push certificate key from Firebase Cloud Messaging, then rebuild. The user enables notifications explicitly from Notifications → Settings. Until the key is configured, the UI explains that device push is unavailable and does not ask for permission. The worker receives the same public Firebase configuration as the app.

Device delivery also requires a trusted sender: the existing `NEXT_PUBLIC_APPS_SCRIPT_URL` webhook must implement `send_notifications`, validate the caller's Firebase identity and role, and send FCM v1 messages. The bundled Sheets helper is not a notification sender. Do not put service-account credentials or private Web Push keys in `NEXT_PUBLIC_*` variables.

## Regression checks

```sh
npm test
npx tsc --noEmit
npm run lint
```

Permission tests use only a local demo project; they never fall back to production:

```sh
firebase emulators:start --project demo-ieee-review --config firebase.emulators.json --only auth,firestore,storage
FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 npm run test:rules
```

For browser verification, run the app with these overrides:

```sh
NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true \
NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-ieee-review \
NEXT_PUBLIC_FIREBASE_API_KEY=demo \
NEXT_PUBLIC_APPS_SCRIPT_URL= npm run dev
```

Emulator mode requires a `demo-` project ID and exposes a local-only test sign-in button for `review@example.test` / `local-review-only`. Create this disposable account in the Auth emulator before using it. It is excluded from ordinary production configuration. The browser can then test pending approval, live role changes, manager controls, deep links and profile counts against seeded demo records.

### Events and activities task points

In **إدارة الأعضاء → تقييم**, choosing an events/activities department uses the task evaluation calculator from `QU_IEEE_تقييم_المهام (3).xlsx`:

- Select the previously agreed task size and a score from 1–5 for deadline, requirements, quality, and communication.
- The total selects the points band for the task size. If any criterion is below 3 and the total is at least 12, the result is capped at partial achievement (0 points).
- Negative and zero-point evaluations are supported. The preview does not write anything; **اعتماد التقييم** saves the result and its versioned inputs together.
- Stored evaluations expose their breakdown in the member activity history. Editing them recalculates the amount from the criteria. Existing manual transactions remain manual, and other departments retain manual entry.
- Existing spreadsheet records are not imported. Department recognition uses events/activities names in Arabic or English; department IDs are resolved to names before matching.

`npm test` checks all 1,875 valid rating/size combinations and 24 anonymized input/result rows from the supplied workbook. The Firestore emulator tests verify that managers can persist evaluation details, including zero and negative points, while members cannot award or edit them.

### Recognition messages and certificates

**إعدادات النظام والتحفيز** supports templates, recipient IDs, per-recipient tokens (`{الاسم}`, `{القسم}`, `{المسمى}`, `{المرسل}`), preview, editing, text reuse, pausing and an optional dashboard expiry date. Reusing a message clears its attachment so a previous recipient's certificate is not copied accidentally. Attach one PDF/PNG/JPEG/WebP up to 10 MiB, or an HTTPS link. For different individual certificates, publish a separate message per recipient. All selected recipients share the attachment in a single message.

Recipients find reward messages in **البروفايل → رسائل الشكر والشهادات**, even when dashboard display is paused or expired. Stable user IDs prevent duplicate names or display-name changes from changing new recipients. Existing name-based messages remain supported. Edits do not resend notifications. Saving and in-app notification delivery have separate outcomes to prevent accidental duplicate publication on a notification failure.

Uploaded files live under `announcementAttachments/<announcementId>/…`. The SDK downloads them with authentication; no public bearer download URL is stored in a message. Storage rules allow only admins to upload there and limit downloads to admins and the selected recipients (or approved users for explicitly public messages). Existing unrelated upload paths retain their permissions. Announcements themselves retain the application's existing approved-user read rules; recipient selection controls their display and notifications, rather than providing confidential message-body storage.

Deploy the updated Storage rules together with the UI. [Firebase requires bucket CORS configuration for direct browser downloads](https://firebase.google.com/docs/storage/web/download-files#cors_configuration). Merge `storage.cors.json` with any existing bucket CORS settings, adding any custom hosting domain, and apply to the configured `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`:

```sh
gcloud storage buckets update gs://YOUR_CONFIGURED_STORAGE_BUCKET --cors-file=storage.cors.json
```

The local permission regression test must use loopback emulators with this project's Storage rules loaded:

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 \
FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9198 \
node --test tests/recognition-storage.test.mjs
```

This test checks upload/download bytes, private recipient access, recipient changes, MIME/size validation, pending-user rejection, and unchanged legacy paths. `npm test` covers personalization, safe URLs, audience matching, expiry, stable notification links and file cleanup on failed publication. No production certificates or messages are imported or sent by these checks.

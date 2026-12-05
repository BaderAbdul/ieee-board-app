importScripts('https://www.gstatic.com/firebasejs/10.8.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.1/firebase-messaging-compat.js');

// Public Firebase configuration is supplied by the same app that registers this worker.
const rawConfig = new URL(self.location.href).searchParams.get('config');
if (!rawConfig) throw new Error('Missing Firebase messaging configuration');
const firebaseConfig = JSON.parse(rawConfig);

firebase.initializeApp(firebaseConfig);

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);

  const notificationTitle = payload.notification?.title || 'IEEE Qassim';
  const notificationOptions = {
    body: payload.notification?.body || '',
    icon: '/globe.svg',
    data: { url: payload.data?.url || payload.fcmOptions?.link || '/' }
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const urlToOpen = event.notification.data.url;

  if (urlToOpen) {
    const target = new URL(urlToOpen, self.location.origin);
    if (target.origin === self.location.origin) {
      event.waitUntil(clients.openWindow(target.href));
    }
  }
});

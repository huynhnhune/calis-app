// Service worker: shows push notifications sent by the send-push Edge Function.
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : { title: 'Calis Lê Văn Tám', body: '' };
  event.waitUntil(self.registration.showNotification(data.title, { body: data.body, icon: '/icon.svg', lang: 'vi', data: { url: data.url || '/' } }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow((event.notification.data && event.notification.data.url) || '/'));
});

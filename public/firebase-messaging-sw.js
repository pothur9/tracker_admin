// Firebase Messaging service worker
// This service worker handles background push notifications

self.addEventListener('push', function(event) {
  console.log('[Service Worker] Push Received.');
  
  let notificationData = {};
  
  try {
    if (event.data) {
      notificationData = event.data.json();
    }
  } catch (e) {
    console.error('[Service Worker] Error parsing push data:', e);
  }

  const title = notificationData?.notification?.title || notificationData?.title || 'New Notification';
  const options = {
    body: notificationData?.notification?.body || notificationData?.body || '',
    icon: notificationData?.notification?.icon || '/icon-192.png',
    badge: '/icon-192.png',
    data: notificationData?.data || {},
    tag: notificationData?.tag || 'default-tag',
    requireInteraction: false
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener('notificationclick', function(event) {
  console.log('[Service Worker] Notification click received.');
  
  event.notification.close();
  
  // Handle notification click - open the app
  event.waitUntil(
    clients.openWindow(event.notification.data?.url || '/')
  );
});

// Handle service worker activation
self.addEventListener('activate', function(event) {
  console.log('[Service Worker] Activated');
  event.waitUntil(clients.claim());
});

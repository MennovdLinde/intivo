// Service worker voor pushmeldingen van het interne platform van Intivo.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch (x) { d = { tekst: e.data ? e.data.text() : '' }; }
  // cijfertje bij het icoon van de app (iPhone vanaf iOS 16.4 en Android, als de app op het beginscherm staat)
  const badge = typeof d.badge === 'number' && self.navigator && 'setAppBadge' in self.navigator ? (d.badge > 0 ? self.navigator.setAppBadge(d.badge) : self.navigator.clearAppBadge()).catch(() => {}) : Promise.resolve();
  e.waitUntil(Promise.all([badge, self.registration.showNotification(d.titel || 'Intivo', { body: d.tekst || '', icon: '/public/ring.png', badge: '/public/ring.png', tag: d.tag, data: { url: d.url || '/intern' } })]));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/intern';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((lijst) => {
    for (const c of lijst) if (c.url.includes('/intern') && 'focus' in c) { c.navigate(url); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});

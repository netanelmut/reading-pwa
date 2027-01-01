/* Service Worker: גם מטמון Offline לאפליקציה ולטקסטי Sefaria,
   וגם קבלת התראות Push מ-Firebase Cloud Messaging כשהאפליקציה סגורה. */
importScripts("config.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

const APP_CACHE = "reading-pwa-v8";
const TEXT_CACHE = "sefaria-texts-v1";
const APP_SHELL = [
  "./", "./index.html", "./styles.css", "./app.js", "./config.js",
  "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png",
  "./icons/apple-touch-icon.png", "./icons/logo.jpg",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(APP_CACHE).then((c) => c.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((k) => k !== APP_CACHE && k !== TEXT_CACHE)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET") return;

  if (url.hostname === "www.gstatic.com" && url.pathname.startsWith("/firebasejs/")) {
    event.respondWith(
      caches.open(APP_CACHE).then(async (cache) => {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        const res = await fetch(event.request);
        if (res.ok || res.type === "opaque") cache.put(event.request, res.clone());
        return res;
      })
    );
    return;
  }

  // טקסטי Sefaria: מטמון תחילה (הטקסט לא משתנה), רענון ברקע
  if (url.hostname === "www.sefaria.org" && url.pathname.startsWith("/api/")) {
    event.respondWith(
      caches.open(TEXT_CACHE).then(async (cache) => {
        const cached = await cache.match(event.request);
        const network = fetch(event.request)
          .then((res) => { if (res.ok) cache.put(event.request, res.clone()); return res; })
          .catch(() => cached);
        return cached || network;
      })
    );
    return;
  }

  // קבצי האפליקציה מאותו מקור: רשת תחילה, מטמון כגיבוי Offline
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(APP_CACHE).then((c) => c.put(event.request, clone));
          }
          return res;
        })
        .catch(async () => (await caches.match(event.request)) ||
          (event.request.mode === "navigate" ? caches.match("./index.html") : Response.error()))
    );
  }
});

/* --- Firebase Cloud Messaging (רק אם הוגדר config אמיתי) --- */
const cfg = self.APP_CONFIG || {};
if (cfg.firebase && cfg.firebase.apiKey && !String(cfg.firebase.apiKey).startsWith("PASTE_")) {
  firebase.initializeApp(cfg.firebase);
  const messaging = firebase.messaging();
  messaging.onBackgroundMessage((payload) => {
    const n = payload.notification || {};
    const data = payload.data || {};
    return self.registration.showNotification(n.title || data.title || "תזכורת קריאה 📖", {
      body: n.body || data.body || "",
      icon: "https://netanelmut.github.io/reading-pwa/icons/icon-192.png",
      badge: "https://netanelmut.github.io/reading-pwa/icons/badge2.png",
      dir: "rtl",
      lang: "he",
      vibrate: [200, 100, 200, 100, 400],
      tag: "reading-reminder",
      renotify: true,
      data: { url: data.url || "./index.html" },
    });
  });
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "./index.html";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client) return client.focus();
      }
      return clients.openWindow(target);
    })
  );
});

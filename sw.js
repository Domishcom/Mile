/* Mile — service worker (tryb offline).
   WAŻNE: po każdej zmianie plików aplikacji podbij CACHE_VERSION (np. "mile-v2"),
   żeby telefony pobrały nową wersję. */
var CACHE_VERSION = "mile-v1";

var ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./core.js",
  "./app.js",
  "./manifest.webmanifest",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then(function (cache) { return cache.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE_VERSION; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Strony (nawigacja): najpierw pamięć podręczna, w tle sieć nie jest potrzebna.
  if (req.mode === "navigate") {
    event.respondWith(
      caches.match("./index.html").then(function (cached) {
        if (cached) return cached;
        return fetch(req).then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE_VERSION).then(function (cache) { cache.put("./index.html", copy); });
          }
          return res;
        });
      }).catch(function () { return caches.match("./index.html"); })
    );
    return;
  }

  // Pozostałe pliki: z pamięci podręcznej, a przy braku — z sieci (i zapis do pamięci).
  event.respondWith(
    caches.match(req).then(function (cached) {
      if (cached) return cached;
      return fetch(req).then(function (res) {
        if (res && res.ok && res.type === "basic") {
          var copy = res.clone();
          caches.open(CACHE_VERSION).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      });
    })
  );
});

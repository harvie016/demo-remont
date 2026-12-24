/* Service Worker оболочки сайта «Ремонт квартир. Строительство домов»: кэширует страницы и ассеты, отдаёт офлайн. */
const CACHE = "shell-e4c9da5e";
const ASSETS = [
  "index.html",
  "uslugi/index.html",
  "uslugi/remont-kvartir-pod-klyuch/index.html",
  "uslugi/kosmeticheskiy-remont/index.html",
  "ceny/index.html",
  "raboty/index.html",
  "otzyvy/index.html",
  "kontakty/index.html",
  "assets/style.css",
  "assets/app.js",
  "assets/quiz.js",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "manifest.webmanifest",
  "assets/img/works/01-cover.svg",
  "assets/img/works/02-cover.svg",
  "assets/img/works/03-cover.svg",
  "assets/img/works/04-cover.svg",
  "assets/img/works/05-cover.svg",
  "assets/img/works/06-cover.svg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (key) { return key !== CACHE; }).map(function (key) { return caches.delete(key); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  event.respondWith(
    caches.match(request).then(function (hit) {
      if (hit) return hit;
      return fetch(request).then(function (response) {
        if (response && response.ok && response.type === "basic") {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      }).catch(function () {
        return caches.match("index.html");
      });
    })
  );
});

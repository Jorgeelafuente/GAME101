const CACHE_NAME = "game101-core-1.8.5";

const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.json",

  "./assets/css/tokens.css",
  "./assets/css/reset.css",
  "./assets/css/layout.css",
  "./assets/css/components.css",
  "./assets/css/navigation.css",
  "./assets/css/responsive.css",
  "./assets/css/intro.css",

  "./assets/css/profiles.css",
  "./assets/js/avatars.js",
  "./assets/js/statistics.js",
  "./assets/js/profiles.js",
  "./assets/js/rewards.js",
  "./assets/js/groups.js",
  "./assets/js/championship.js",
  "./games/buscador/index.js",
  "./games/buscador/orders.js",
  "./games/buscador/jalm.js",
  "./games/buscador/places.js",
  "./games/buscador/qr.js",
  "./games/buscador/book.js",
  "./games/buscador/tools.js",
  "./games/buscador/vendor.js",
  "./games/buscador/inventory.css",
  "./assets/js/app.js",
  "./assets/js/fullscreen.js",
  "./assets/js/intro.js",
  "./assets/js/router.js",
  "./assets/js/registry.js",
  "./assets/js/storage.js",
  "./assets/js/players.js",
  "./assets/js/settings.js",
  "./assets/js/game-engine.js",
  "./assets/js/module-loader.js",
  "./assets/js/game-launcher.js",

  "./games/impostor/index.js",
  "./games/impostor/rules.js",
  "./games/impostor/words.js",
  "./games/impostor/impostor.css",
  "./games/bomb/fuse.js",
  "./games/bomb/index.js",
  "./games/bomb/challenges.js",
  "./games/bomb/bomb.css",

  "./games/taboo/words.js",
  "./games/taboo/index.js",
  "./games/taboo/taboo.css"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES.map(path => new Request(path, { cache: "reload" }))))

  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key =>
            key.startsWith("game101-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(cache => cache.match(request)).then(cached => {
      if (cached) {
        return cached;
      }

      return fetch(request).then(response => {
        if (
          response &&
          response.ok &&
          response.type === "basic"
        ) {
          const copy = response.clone();

          caches.open(CACHE_NAME).then(cache => {
            cache.put(request, copy);
          });
        }

        return response;
      });
    }).catch(() => {
      if (request.mode === "navigate") {
        return caches.open(CACHE_NAME).then(cache => cache.match("./index.html"));
      }

      return new Response("", {
        status: 503,
        statusText: "Recurso no disponible sin conexión"
      });
    })
  );
});

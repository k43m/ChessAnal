const VERSION = "chessnuts-pwa-v20";
const PIECE_ASSETS = ["wk", "wq", "wr", "wb", "wn", "wp", "bk", "bq", "br", "bb", "bn", "bp"].map((piece) => `./pieces/wood/${piece}.png`);
const SHELL = [
  "./",
  "./index.html",
  "./theme/tokens.css",
  "./theme/palette.js",
  "./theme/theme.js",
  "./theme/index.js",
  "./style.css",
  "./app.js",
  "./academy_ui.js",
  "./opening_library.json",
  "./academy_content.json",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./logo.png",
  "./coach_nutty.png",
  "./stage_1_acorn.png",
  "./stage_2_sprout.png",
  "./stage_3_sapling.png",
  "./stage_4_oak.png",
  ...PIECE_ASSETS,
];
const CHESS_MODULE = "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";
self.addEventListener("install", (event) => event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(SHELL.concat(CHESS_MODULE))).then(() => self.skipWaiting())));
self.addEventListener("activate", (event) => event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  const isSameOrigin = url.origin === self.location.origin;
  const isAppShell = isSameOrigin && (
    event.request.mode === "navigate" ||
    url.pathname.endsWith("/") ||
    /\.(html|js|css|json|webmanifest)$/i.test(url.pathname)
  );
  if (isAppShell) {
    event.respondWith(
      fetch(event.request, { cache: "no-cache" })
        .then((response) => {
          if (response.ok) caches.open(VERSION).then((cache) => cache.put(event.request, response.clone()));
          return response;
        })
        .catch(() => caches.match(event.request).then((cached) => cached || caches.match("./index.html")))
    );
    return;
  }
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
    if (response.ok && isSameOrigin) caches.open(VERSION).then((cache) => cache.put(event.request, response.clone()));
    return response;
  }).catch(() => caches.match("./index.html"))));
});

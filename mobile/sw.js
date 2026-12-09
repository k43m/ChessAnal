const VERSION = "chessanal-pwa-v17";
const PIECE_ASSETS = ["wk", "wq", "wr", "wb", "wn", "wp", "bk", "bq", "br", "bb", "bn", "bp"].map((piece) => `./pieces/wood/${piece}.png`);
const SHELL = [
  "./",
  "./index.html",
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
  ...PIECE_ASSETS,
];
const CHESS_MODULE = "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";
self.addEventListener("install", (event) => event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(SHELL.concat(CHESS_MODULE))).then(() => self.skipWaiting())));
self.addEventListener("activate", (event) => event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
    if (response.ok && new URL(event.request.url).origin === self.location.origin) caches.open(VERSION).then((cache) => cache.put(event.request, response.clone()));
    return response;
  }).catch(() => caches.match("./index.html"))));
});

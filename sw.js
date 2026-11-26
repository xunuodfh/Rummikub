// Keeps a copy of the game on the device, so it opens without a network.
// Put this file next to the game's page on the web server.
const CACHE = "rummikub-offline-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  // One copy per page, whatever follows the "?" in its address.
  const key = url.origin + url.pathname;
  const cache = caches.open(CACHE);
  // Ask the network first, so a new version of the game arrives whenever there is a connection.
  const fresh = fetch(key, {cache: "no-cache"}).then(async response => {
    if (response.ok) await (await cache).put(key, response.clone());
    return response;
  });
  event.waitUntil(fresh.catch(() => {}));
  event.respondWith((async () => {
    const stored = await (await cache).match(key);
    if (!stored) return fresh;
    // Offline, or a connection too slow to wait for: play the stored copy.
    const slow = new Promise(resolve => setTimeout(resolve, 3000));
    const answer = await Promise.race([fresh, slow]).catch(() => null);
    return answer && answer.ok ? answer : stored;
  })());
});

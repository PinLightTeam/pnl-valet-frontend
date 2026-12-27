const version = 'valet-shell-BUILD_ID'
const assets = [/* assets */].flat()
globalThis.addEventListener('install', (event) => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(assets)))
})
globalThis.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('valet-shell-') && key !== version).map(key => caches.delete(key))))
    .then(() => globalThis.clients.claim()))
})
globalThis.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (url.origin !== globalThis.location.origin || event.request.method !== 'GET')
    return
  const path = event.request.mode === 'navigate' ? url.pathname.replace(/\/?$/, '/index.html') : url.pathname
  if (assets.includes(path))
    event.respondWith(caches.open(version).then(cache => cache.match(path)).then(response => response || fetch(event.request)))
})

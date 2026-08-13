/* ------------------------------------------------------------------ *
 * Service worker
 *
 * The scene itself is built from primitives — no models, no textures,
 * no fonts off the network — so once the app shell is cached the whole
 * ride works with the phone in flight mode. Only the song needs the
 * network, and it fails on its own.
 *
 * Written by hand rather than generated: it is short enough to read,
 * and it has to know two Next-specific things (immutable build assets,
 * and RSC payloads that must never be served stale).
 * ------------------------------------------------------------------ */

/* Bump to roll every cached copy. */
const VERSION = "v1"
const SHELL = `shell-${VERSION}`
const ASSETS = `assets-${VERSION}`

/* Fetched on install, so the first offline launch has something to open.
   The fallback is a plain file, not a route: a Next page would need its
   build-hashed chunks, which a page you have never visited has never had
   cached, and it would hydrate into an error instead of a fallback. */
const FALLBACK = "/offline.html"
const PRECACHE = ["/", "/stills", FALLBACK, "/icons/icon-192.png"]

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      /* One at a time and forgiving: a single 404 would otherwise throw
         away the whole install and leave no worker at all. */
      .then((cache) =>
        Promise.all(
          PRECACHE.map((url) =>
            cache.add(new Request(url, { cache: "reload" })).catch(() => {})
          )
        )
      )
      .then(() => self.skipWaiting())
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== SHELL && k !== ASSETS)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  )
})

/** Build output under /_next/static is content-hashed, so it never goes stale. */
function isImmutable(url) {
  return url.pathname.startsWith("/_next/static/")
}

/** Things worth keeping but not worth blocking a page on. */
function isAsset(url) {
  return (
    isImmutable(url) ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/renders/") ||
    /\.(png|jpg|jpeg|svg|webp|ico|woff2?)$/.test(url.pathname)
  )
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSETS)
  const hit = await cache.match(request)
  if (hit) {
    /* Refresh in the background for anything that isn't hashed. */
    if (!isImmutable(new URL(request.url))) {
      fetch(request)
        .then((res) => res.ok && cache.put(request, res.clone()))
        .catch(() => {})
    }
    return hit
  }
  const res = await fetch(request)
  if (res.ok) cache.put(request, res.clone())
  return res
}

async function networkFirst(request) {
  const cache = await caches.open(SHELL)
  try {
    const res = await fetch(request)
    if (res.ok) cache.put(request, res.clone())
    return res
  } catch {
    return (
      (await cache.match(request)) ||
      (await cache.match(FALLBACK)) ||
      Response.error()
    )
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event
  if (request.method !== "GET") return

  const url = new URL(request.url)
  /* The song's iframe and its artwork are someone else's origin — leave
     them to the network and let them fail politely when there isn't one. */
  if (url.origin !== self.location.origin) return

  /* React Server Component payloads are per-navigation and must not be
     answered from a cache, or the app renders a page it already left. */
  if (url.searchParams.has("_rsc")) return

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request))
    return
  }
  if (isAsset(url)) {
    event.respondWith(cacheFirst(request))
  }
})

/* Lets the page tell a waiting worker to take over straight away. */
self.addEventListener("message", (event) => {
  if (event.data === "skip-waiting") self.skipWaiting()
})

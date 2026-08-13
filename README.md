# अरनिको यातायात · Araniko Yatayat

A 3D Nepali long-route bus on the Kathmandu–Banepa road, with the song that
made those rides. Built on Next.js + shadcn/ui, with the scene in
react-three-fiber.

```bash
pnpm dev
```

## Routes

| Route     | What it is                                                         |
| --------- | ------------------------------------------------------------------ |
| `/`       | The live scene: orbit the bus, stop/start the drive, play the song |
| `/stills` | Rendered views of the bus, from `public/renders`                   |

## The scene

`components/bus/bus-scene.tsx` builds everything from primitives — no models,
no textures, no external assets, so it loads instantly and works offline. The
Devanagari lettering on the bus (name, route board, number plate, and the
`फेरि भेटौंला` on the rear panel) is drawn to a `<canvas>` at runtime and used
as a texture, so it needs no font files either.

Query params on `/`:

- `?cam=hero|side|front|rear|high` — start from a fixed camera angle
- `?bare=1` — hide the overlay UI, for clean captures

The stills in `public/renders` were captured from those URLs at 2400×1500.
The scene sets `window.__busReady = true` after 40 drawn frames, which is the
signal to wait on if you re-shoot them with a headless browser.

## Installing it

The ride is a PWA, which suits it: the scene needs nothing from the network
once it has loaded, so an installed copy works in a tunnel, on a bus, in
flight mode.

| Piece                               | What it does                                                   |
| ----------------------------------- | -------------------------------------------------------------- |
| `app/manifest.ts`                   | Name, colours, icons, and the long-press shortcuts             |
| `public/sw.js`                      | Precaches the shell, caches assets, falls back when offline    |
| `public/offline.html`               | The fallback — a plain file, so it needs no build chunks       |
| `components/pwa/service-worker.tsx` | Registers the worker after load (production only)              |
| `components/pwa/install-prompt.tsx` | The install button, and the Share-sheet hint iOS needs instead |

Icons in `public/icons` are rasterised from `app/icon.svg`. The maskable one
sits at 64% inside a full-bleed field so launchers can crop it to any shape.

Bump `VERSION` in `public/sw.js` to retire every cached copy. The worker is
skipped in development, where it would serve yesterday's build back over
whatever you just changed.

**Home-screen widgets:** there is no web API for one on Android or iOS — a
real widget is native code (App Widgets / WidgetKit) and would need this
wrapped in a native shell. The manifest `shortcuts` are the closest the
platform goes: long-press the installed icon for Ride, Aboard and Stills.

## The song

`components/bus/nostalgia-player.tsx` embeds the playlist. Browsers only allow
audio to start from a real click, so the iframe is mounted on press rather than
on load.

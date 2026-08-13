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
as a texture, so it needs no font files either. So are the sky, the cumulus
and the falling water.

The rest of the scene splits by what it is rather than where it sits:

| File                             | What's in it                                                   |
| -------------------------------- | -------------------------------------------------------------- |
| `components/bus/folk.tsx`        | The people — planting, walking a bund, riding on the roof      |
| `components/bus/paddy-field.tsx` | The flooded plots, the village, the palms                      |
| `components/bus/hillside.tsx`    | The rock cut, its waterfall, the gorge wall, the river         |
| `components/bus/paint.tsx`       | Palette (including what everyone wears), dimensions, lettering |

Query params on `/`:

- `?cam=hero|side|front|rear|high|paddy|cut` — start from a fixed camera angle
  (`paddy` looks out at the transplanting, `cut` at the hillside and its fall)
- `?bare=1` — hide the overlay UI, for clean captures

The stills in `public/renders` were captured from those URLs at 2400×1500.
The scene sets `window.__busReady = true` after 40 drawn frames, which is the
signal to wait on if you re-shoot them with a headless browser.

## The song

`components/bus/nostalgia-player.tsx` embeds the playlist. Browsers only allow
audio to start from a real click, so the iframe is mounted on press rather than
on load.

"use client"

import { useEffect, useMemo } from "react"
import { type ThreeElements } from "@react-three/fiber"
import * as THREE from "three"

/* ------------------------------------------------------------------ *
 * Shared palette, dimensions and painted-text helpers. Everything the
 * bus, its cabin and the fields are built from lives here so the parts
 * can be split across files without importing each other in a circle.
 * ------------------------------------------------------------------ */

export const PAINT = {
  teal: "#159a9e",
  deepTeal: "#0b6b6f",
  cream: "#f5ebd2",
  saffron: "#e9a022",
  red: "#c5322b",
  green: "#1e7a41",
  blue: "#1c4f9c",
  pink: "#d8477f",
  chrome: "#c9d1d6",
  rubber: "#141416",
  glass: "#1c3f4d",
  roof: "#ece2cc",
  dirt: "#8a7a5e",
  /* cabin */
  vinyl: "#7c2230",
  vinylDark: "#5b1722",
  panel: "#e8dcc0",
  mat: "#26242a",
  /* fields — flooded plots under a midday sky, so the water carries more
     of the blue above it than the mud below it */
  water: "#9fbfc6",
  paddy: "#7fc247",
  paddyDeep: "#63a63c",
  paddyYoung: "#a2d35d",
  mud: "#6d5b41",
  straw: "#c9a45c",
  /* the village at the edge of the plots */
  tile: "#a8503a",
  tileDark: "#8c3f2d",
  whitewash: "#e4dac4",
  frond: "#2f7038",
} as const

/* ------------------------------------------------------------------ *
 * What people out in the paddy are wearing: a white daura and a dhaka
 * topi over a blue lungi on the men, a sari with the pallu pulled over
 * the head on the women, and a bamboo doko on whoever is walking back.
 * ------------------------------------------------------------------ */

export const FOLK = {
  skin: "#b07c50",
  skinDark: "#96653c",
  kurta: "#eae3d3",
  kurtaShade: "#d7cdb8",
  vest: "#2a2a30", // the black waistcoat over the shirt
  topi: "#d9a9b4",
  topiTrim: "#f2e8e6",
  lungi: "#4a86bb",
  dhoti: "#ded6c3",
  sariPink: "#d24a86",
  sariRose: "#c2385e",
  sariOrange: "#d97b2f",
  blouseGreen: "#2e7d4e",
  scarfPink: "#e0577f",
  scarfBlue: "#3f74a8",
  seedling: "#57bb3c",
  doko: "#b58343",
  namlo: "#8a6a3c",
} as const

/** The four ways you see someone dressed out there. */
export const DRESS = [
  {
    top: FOLK.kurta,
    vest: FOLK.vest,
    lower: FOLK.lungi,
    head: FOLK.topi,
    topi: true,
  },
  {
    top: FOLK.blouseGreen,
    vest: null,
    lower: FOLK.sariPink,
    head: FOLK.scarfPink,
    topi: false,
  },
  {
    top: FOLK.kurta,
    vest: null,
    lower: FOLK.dhoti,
    head: FOLK.topi,
    topi: true,
  },
  {
    top: FOLK.sariRose,
    vest: null,
    lower: FOLK.sariOrange,
    head: FOLK.scarfBlue,
    topi: false,
  },
] as const

export type Dress = (typeof DRESS)[number]

/** Deterministic pseudo-random so the layout never changes between reloads. */
export function rand(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

/* Bus dimensions — length runs along X, width along Z, front at +X. */
export const L = 11 // length
export const W = 3.2 // width
export const SIDE = W / 2 + 0.014 // where side decals sit

/* Cabin reference planes, shared by the shell, the seats and the dash. */
export const CABIN = {
  floor: 1.64,
  ceiling: 3.34,
  sill: 2.58, // bottom of the window band
  wall: W / 2 - 0.07, // inner face of each flank
  front: 5.18, // front bulkhead / dash
  back: -5.3, // rear bulkhead
  aisle: 0.4, // half-width of the aisle
} as const

/** Passenger window panes down each flank — the cabin puts a pillar in
 *  every gap between them, so the two have to agree on the layout. */
export const PANES = (() => {
  const from = -4.85
  const to = 3.1
  const n = 6
  const gap = 0.16
  const paneW = (to - from - gap * (n - 1)) / n
  const list = Array.from({ length: n }, (_, i) => ({
    x: from + paneW / 2 + i * (paneW + gap),
    w: paneW,
  }))
  return { from, to, gap, paneW, list }
})()

export const DEVANAGARI =
  '"Nirmala UI", "Mangal", "Noto Sans Devanagari", "Kalimati", system-ui, sans-serif'

/* ------------------------------------------------------------------ *
 * Wear and weather
 * ------------------------------------------------------------------ */

/** Blotchy greyscale, tiling. Used as a roughness map so the paint has
 *  dull patches and polished ones instead of one plastic sheen. */
export function useWearTexture() {
  const tex = useMemo(() => {
    const s = 512
    const canvas = document.createElement("canvas")
    canvas.width = s
    canvas.height = s
    const c = canvas.getContext("2d")!
    c.fillStyle = "#8a8a8a"
    c.fillRect(0, 0, s, s)
    // soft blooms of dull and polished, wrapped so the tile joins up
    for (let i = 0; i < 120; i++) {
      const r = 18 + rand(i * 3.1) * 90
      const x = rand(i * 7.7) * s
      const y = rand(i * 13.3) * s
      const shade = rand(i * 5.9) > 0.5 ? 255 : 40
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, `rgba(${shade},${shade},${shade},0.16)`)
      g.addColorStop(1, "rgba(0,0,0,0)")
      c.fillStyle = g
      for (const dx of [-s, 0, s]) {
        for (const dy of [-s, 0, s]) {
          c.save()
          c.translate(dx, dy)
          c.fillRect(x - r, y - r, r * 2, r * 2)
          c.restore()
        }
      }
    }
    // the grain of a hand-painted panel, brushed lengthways
    c.globalAlpha = 0.12
    for (let i = 0; i < 260; i++) {
      const y = rand(i * 2.3) * s
      c.fillStyle = rand(i * 4.7) > 0.5 ? "#ffffff" : "#3a3a3a"
      c.fillRect(0, y, s, 1 + rand(i * 9.1) * 2)
    }
    c.globalAlpha = 1

    const t = new THREE.CanvasTexture(canvas)
    t.wrapS = THREE.RepeatWrapping
    t.wrapT = THREE.RepeatWrapping
    t.repeat.set(0.7, 0.7)
    t.anisotropy = 4
    return t
  }, [])
  useEffect(() => () => tex.dispose(), [tex])
  return tex
}

/* ------------------------------------------------------------------ *
 * Painted text, drawn to a canvas and used as a texture — no font
 * files, so the scene still needs nothing from the network.
 * ------------------------------------------------------------------ */

export function useTextTexture(
  text: string,
  {
    fg = "#1b2b3a",
    bg = PAINT.cream,
    weight = 700,
    px = 150,
    w = 1024,
    h = 256,
    font = DEVANAGARI,
    transparent = false,
  }: {
    fg?: string
    bg?: string
    weight?: number
    px?: number
    w?: number
    h?: number
    font?: string
    transparent?: boolean
  } = {}
) {
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas")
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext("2d")!
    if (!transparent) {
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)
    }
    ctx.fillStyle = fg
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.font = `${weight} ${px}px ${font}`
    // Squeeze to fit rather than overflow the panel.
    const max = w * 0.9
    let size = px
    while (ctx.measureText(text).width > max && size > 12) {
      size -= 4
      ctx.font = `${weight} ${size}px ${font}`
    }
    ctx.fillText(text, w / 2, h / 2 + size * 0.04)
    const t = new THREE.CanvasTexture(canvas)
    t.anisotropy = 8
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [text, fg, bg, weight, px, w, h, font, transparent])

  // Labels that change (the track on the cassette) would otherwise leak.
  useEffect(() => () => tex.dispose(), [tex])
  return tex
}

export function TextPanel({
  text,
  size,
  fg,
  bg,
  px,
  font,
  transparent,
  ...props
}: {
  text: string
  size: [number, number]
  fg?: string
  bg?: string
  px?: number
  font?: string
  transparent?: boolean
} & ThreeElements["mesh"]) {
  const tex = useTextTexture(text, { fg, bg, px, font, transparent })
  return (
    <mesh {...props}>
      <planeGeometry args={size} />
      <meshStandardMaterial
        map={tex}
        roughness={0.45}
        metalness={0.05}
        transparent={transparent}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

/** Glyph on a transparent background — for the deck's ▶ ◀◀ ▶▶ ■ keys. */
export function Glyph({
  glyph,
  size,
  color = "#f3ece0",
  font = "system-ui, 'Segoe UI Symbol', sans-serif",
  ...props
}: {
  glyph: string
  size: [number, number]
  color?: string
  font?: string
} & ThreeElements["mesh"]) {
  const tex = useTextTexture(glyph, {
    fg: color,
    transparent: true,
    px: 190,
    w: 256,
    h: 256,
    weight: 500,
    font,
  })
  return (
    <mesh {...props}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} />
    </mesh>
  )
}

"use client"

import { useEffect, useMemo } from "react"
import * as THREE from "three"

import { DEVANAGARI, PAINT } from "@/components/bus/paint"

/* ------------------------------------------------------------------ *
 * The parts a modern tourist coach is trimmed with: quilted vinyl,
 * blue fabric facings, a lit lattice ceiling and the strip of light
 * down the aisle.
 *
 * Every seat in the bus is the same seat, so the meshes here are built
 * once and drawn instanced — forty-odd seats cost about a dozen draw
 * calls instead of five hundred.
 * ------------------------------------------------------------------ */

export const CAB = {
  shell: "#ece6dc", // quilted cream vinyl on the seat shells
  shellLine: "#c3b9a9",
  fabric: "#1b2a6e", // the blue facings
  fabricLine: "#33469f",
  trim: "#14152a",
  metal: "#6d727c",
  ceiling: "#241340",
  cove: "#14091f",
  wall: "#1b1828",
  panel: "#2a2540",
  carpet: "#141119",
  led: "#3f7bff",
  glow: "#ffab3d",
  gold: "#f0c163",
} as const

/* --- canvas helpers ------------------------------------------------ */

function surface(w: number, h: number) {
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  return [canvas, canvas.getContext("2d")!] as const
}

function toTexture(
  canvas: HTMLCanvasElement,
  repeat: [number, number] = [1, 1]
) {
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeat[0], repeat[1])
  tex.anisotropy = 8
  return tex
}

/** Diamond-stitched upholstery: dimples between the seams. Tiles, so the
 *  same square works on a headrest and on a seat base. */
function quiltCanvas(base: string, seam: string, dimple: string) {
  const s = 256
  const cell = s / 4
  const [canvas, c] = surface(s, s)
  c.fillStyle = base
  c.fillRect(0, 0, s, s)

  for (let i = -1; i <= 4; i++) {
    for (let j = -1; j <= 4; j++) {
      const x = i * cell + cell / 2
      const y = j * cell + cell / 2
      const g = c.createRadialGradient(x, y, 1, x, y, cell * 0.66)
      g.addColorStop(0, dimple)
      g.addColorStop(1, "rgba(0,0,0,0)")
      c.fillStyle = g
      c.fillRect(x - cell, y - cell, cell * 2, cell * 2)
    }
  }

  c.strokeStyle = seam
  c.lineWidth = 3
  for (let k = -s; k <= s * 2; k += cell) {
    c.beginPath()
    c.moveTo(k, 0)
    c.lineTo(k + s, s)
    c.stroke()
    c.beginPath()
    c.moveTo(k, s)
    c.lineTo(k + s, 0)
    c.stroke()
  }
  return canvas
}

/** The lit ceiling panel: an amber lattice behind smoked violet. */
function latticeCanvas() {
  const w = 512
  const h = 256
  const cell = 64
  const [canvas, c] = surface(w, h)
  c.fillStyle = "#1b0b2c"
  c.fillRect(0, 0, w, h)

  const diagonals = (width: number, color: string) => {
    c.lineWidth = width
    c.strokeStyle = color
    for (let k = -h; k <= w + h; k += cell) {
      c.beginPath()
      c.moveTo(k, 0)
      c.lineTo(k + h, h)
      c.stroke()
      c.beginPath()
      c.moveTo(k, h)
      c.lineTo(k + h, 0)
      c.stroke()
    }
  }
  // the bloom around each rib, then the hot core inside it
  diagonals(13, "rgba(255,140,40,0.20)")
  diagonals(6, "rgba(255,178,80,0.55)")
  diagonals(2.5, "#ffd79a")

  // warmer towards the middle of the panel, the way a cove throws light
  const wash = c.createLinearGradient(0, 0, 0, h)
  wash.addColorStop(0, "rgba(90,40,140,0.45)")
  wash.addColorStop(0.5, "rgba(255,170,70,0.16)")
  wash.addColorStop(1, "rgba(90,40,140,0.45)")
  c.fillStyle = wash
  c.fillRect(0, 0, w, h)
  return canvas
}

/** The strip of light let into the floor of the aisle. */
function aisleCanvas() {
  const w = 256
  const h = 64
  const [canvas, c] = surface(w, h)
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, "#2a1806")
  g.addColorStop(0.16, "#7d4a0e")
  g.addColorStop(0.5, "#ffd484")
  g.addColorStop(0.84, "#7d4a0e")
  g.addColorStop(1, "#2a1806")
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  // the tread lines that break the strip up as it runs away from you
  c.fillStyle = "rgba(18,9,2,0.55)"
  for (let x = 0; x < w; x += 32) c.fillRect(x, 0, 7, h)
  return canvas
}

/** The badge stitched into every headrest. */
function badgeCanvas() {
  const w = 256
  const h = 128
  const [canvas, c] = surface(w, h)
  c.clearRect(0, 0, w, h)

  c.fillStyle = "rgba(16,22,58,0.92)"
  c.beginPath()
  c.roundRect(6, 10, w - 12, h - 20, 16)
  c.fill()
  c.strokeStyle = CAB.gold
  c.lineWidth = 2.5
  c.stroke()

  c.strokeStyle = CAB.gold
  c.lineWidth = 3
  c.beginPath()
  c.arc(52, h / 2, 26, 0, Math.PI * 2)
  c.stroke()
  c.fillStyle = CAB.gold
  c.textAlign = "center"
  c.textBaseline = "middle"
  c.font = `700 34px ${DEVANAGARI}`
  c.fillText("अ", 52, h / 2 + 2)
  c.font = "600 26px system-ui, sans-serif"
  c.fillText("ARANIKO", 158, h / 2 - 12)
  c.font = "500 15px system-ui, sans-serif"
  c.fillStyle = "rgba(240,193,99,0.75)"
  c.fillText("TRAVELS", 158, h / 2 + 16)
  return canvas
}

/* --- geometry ------------------------------------------------------ *
 * A rounded box, built the way drei's <RoundedBox> builds one, but as a
 * plain geometry so it can be handed to an InstancedMesh. Extrude puts
 * the UVs in object units, which is what keeps the quilt the same size
 * on a headrest as on a seat base.
 * ------------------------------------------------------------------ */

export function roundedBox(w: number, h: number, d: number, r = 0.03) {
  const eps = 1e-5
  const radius = Math.min(r, w / 2 - eps, h / 2 - eps, d / 2 - eps) - eps
  const shape = new THREE.Shape()
  shape.absarc(eps, eps, eps, -Math.PI / 2, -Math.PI, true)
  shape.absarc(eps, h - radius * 2, eps, Math.PI, Math.PI / 2, true)
  shape.absarc(w - radius * 2, h - radius * 2, eps, Math.PI / 2, 0, true)
  shape.absarc(w - radius * 2, eps, eps, 0, -Math.PI / 2, true)
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d - radius * 2,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: radius,
    bevelThickness: radius,
    curveSegments: 2,
  })
  geo.center()
  return geo
}

export type CabinKit = ReturnType<typeof useCabinKit>

export function useCabinKit() {
  const kit = useMemo(() => {
    const quilt = toTexture(
      quiltCanvas(CAB.shell, CAB.shellLine, "rgba(120,105,84,0.30)"),
      [5, 5]
    )
    const weave = toTexture(
      quiltCanvas(CAB.fabric, CAB.fabricLine, "rgba(0,0,0,0.35)"),
      [5, 5]
    )
    const lattice = toTexture(latticeCanvas(), [7, 1])
    const aisle = toTexture(aisleCanvas(), [12, 1])
    const badge = toTexture(badgeCanvas())

    const mat = {
      shell: new THREE.MeshStandardMaterial({
        map: quilt,
        bumpMap: quilt,
        bumpScale: 0.5,
        roughness: 0.58,
        metalness: 0.05,
      }),
      fabric: new THREE.MeshStandardMaterial({
        map: weave,
        bumpMap: weave,
        bumpScale: 0.4,
        roughness: 0.86,
      }),
      trim: new THREE.MeshStandardMaterial({
        color: CAB.trim,
        roughness: 0.55,
        metalness: 0.18,
      }),
      chrome: new THREE.MeshStandardMaterial({
        color: PAINT.chrome,
        roughness: 0.22,
        metalness: 0.9,
      }),
      metal: new THREE.MeshStandardMaterial({
        color: CAB.metal,
        roughness: 0.45,
        metalness: 0.7,
      }),
      /* the seat-back pocket, a shade off the armrests so it reads as a
         pocket rather than a hole cut in the seat */
      pocket: new THREE.MeshStandardMaterial({
        color: "#2b3465",
        roughness: 0.8,
      }),
      badge: new THREE.MeshStandardMaterial({
        map: badge,
        transparent: true,
        roughness: 0.35,
        metalness: 0.4,
      }),
    }

    const geo = {
      cushion: roundedBox(0.54, 0.13, 0.5, 0.045),
      squab: roundedBox(0.44, 0.04, 0.38, 0.018),
      back: roundedBox(0.14, 0.7, 0.46, 0.05),
      facing: roundedBox(0.07, 0.58, 0.32, 0.03),
      wing: roundedBox(0.16, 0.64, 0.08, 0.035),
      head: roundedBox(0.16, 0.26, 0.36, 0.05),
      arm: roundedBox(0.44, 0.07, 0.09, 0.03),
      leg: roundedBox(0.08, 0.36, 0.08, 0.02),
      badge: new THREE.PlaneGeometry(0.22, 0.115).rotateY(-Math.PI / 2),
      pocket: new THREE.PlaneGeometry(0.36, 0.26).rotateY(-Math.PI / 2),
      rail: new THREE.CylinderGeometry(0.018, 0.018, 0.34, 10).rotateX(
        Math.PI / 2
      ),
    }

    /* Keyed by the name the seat then instances them under. */
    const seatParts: Record<string, THREE.Object3D> = {
      Cushion: new THREE.Mesh(geo.cushion, mat.shell),
      Squab: new THREE.Mesh(geo.squab, mat.fabric),
      Back: new THREE.Mesh(geo.back, mat.shell),
      Facing: new THREE.Mesh(geo.facing, mat.fabric),
      Wing: new THREE.Mesh(geo.wing, mat.shell),
      Head: new THREE.Mesh(geo.head, mat.shell),
      Badge: new THREE.Mesh(geo.badge, mat.badge),
      Pocket: new THREE.Mesh(geo.pocket, mat.pocket),
      Rail: new THREE.Mesh(geo.rail, mat.chrome),
      Arm: new THREE.Mesh(geo.arm, mat.trim),
      Leg: new THREE.Mesh(geo.leg, mat.metal),
    }

    return {
      seatParts,
      tex: { quilt, weave, lattice, aisle, badge },
      mat,
      geo,
    }
  }, [])

  useEffect(
    () => () => {
      Object.values(kit.tex).forEach((t) => t.dispose())
      Object.values(kit.mat).forEach((m) => m.dispose())
      Object.values(kit.geo).forEach((g) => g.dispose())
    },
    [kit]
  )

  return kit
}

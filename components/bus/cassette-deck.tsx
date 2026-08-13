"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { RoundedBox } from "@react-three/drei"
import { useFrame, type ThreeElements } from "@react-three/fiber"
import * as THREE from "three"

import { DEVANAGARI, Glyph, PAINT } from "@/components/bus/paint"
import type { DeckMeter } from "@/components/bus/use-tape-deck"

/* ------------------------------------------------------------------ *
 * The tape deck bolted into the dashboard, and the cassette in it.
 *
 * Built face-up in local X (width) / Y (height) / Z (out of the face);
 * the dash rotates the whole thing round to face back down the aisle.
 * ------------------------------------------------------------------ */

const FACE_W = 0.44
const FACE_H = 0.3
const DEPTH = 0.17

/* The cassette window, and the cassette that sits behind it. */
const WIN = { x: -0.055, y: 0.065, w: 0.3, h: 0.15 }
const CASS = { w: 0.21, h: 0.128, t: 0.013 }

/* Reel spacing and spool radii, kept inside the printed window. */
const REEL_X = 0.043
const REEL_MIN = 0.011
const REEL_MAX = 0.0195

/* Transport keys, left to right along the bottom of the face. */
const KEY_Y = -0.082
const KEY_W = 0.052
const KEY_H = 0.058
const KEY_X0 = -0.19
const KEY_DX = 0.0585

/* ------------------------------------------------------------------ *
 * The cassette's printed face — the smoky shell, the index card, the
 * orange band and the CHF90 lettering, drawn to one canvas.
 * ------------------------------------------------------------------ */

function useCassetteFace(title: string) {
  const tex = useMemo(() => {
    const w = 1024
    const h = 624
    const canvas = document.createElement("canvas")
    canvas.width = w
    canvas.height = h
    const c = canvas.getContext("2d")!

    /* smoky translucent shell */
    const shell = c.createLinearGradient(0, 0, 0, h)
    shell.addColorStop(0, "#d5d0c9")
    shell.addColorStop(0.55, "#c2bcb3")
    shell.addColorStop(1, "#a9a29a")
    c.fillStyle = shell
    c.fillRect(0, 0, w, h)

    /* index card */
    c.fillStyle = "#f5f3ee"
    c.fillRect(34, 22, w - 68, 150)
    c.strokeStyle = "#b7b2a8"
    c.lineWidth = 3
    c.strokeRect(34, 22, w - 68, 150)
    c.fillStyle = "#6c675f"
    c.font = "500 26px ui-monospace, monospace"
    c.textAlign = "left"
    c.textBaseline = "alphabetic"
    c.fillText("INDEX", 54, 60)
    c.strokeStyle = "#cfc9bd"
    c.lineWidth = 2
    for (const y of [104, 148]) {
      c.beginPath()
      c.moveTo(54, y)
      c.lineTo(w - 54, y)
      c.stroke()
    }
    /* the track, written on the first line like a biro would */
    c.fillStyle = "#26303c"
    let px = 40
    c.font = `italic 600 ${px}px ${DEVANAGARI}`
    const room = w - 130
    while (c.measureText(title).width > room && px > 16) {
      px -= 2
      c.font = `italic 600 ${px}px ${DEVANAGARI}`
    }
    c.fillText(title, 62, 96)

    /* orange band */
    c.fillStyle = "#ec661d"
    c.fillRect(0, 196, w, 232)
    c.fillStyle = "rgba(0,0,0,0.08)"
    c.fillRect(0, 196, w, 8)

    /* the black reel window the tape shows through */
    c.fillStyle = "#0d0c0b"
    c.beginPath()
    c.roundRect(200, 214, 624, 196, 14)
    c.fill()

    /* side letter */
    c.fillStyle = "#1c1a17"
    c.font = "700 104px system-ui, sans-serif"
    c.textAlign = "center"
    c.fillText("A", 108, 350)

    /* play direction arrow */
    c.fillStyle = "#e2571a"
    c.beginPath()
    c.moveTo(392, 462)
    c.lineTo(392, 512)
    c.lineTo(470, 487)
    c.closePath()
    c.fill()
    c.fillRect(330, 476, 66, 22)

    /* grade + length, and the tape type */
    c.fillStyle = "#2a2723"
    c.textAlign = "right"
    c.font = "700 78px system-ui, sans-serif"
    c.fillText("CHF90", w - 46, 516)
    c.textAlign = "left"
    c.font = "500 22px system-ui, sans-serif"
    c.fillText("TYPE I (NORMAL) POSITION", 40, 566)

    /* shell screws and the head opening along the bottom edge */
    c.fillStyle = "#8d867d"
    for (const x of [56, w - 56]) {
      c.beginPath()
      c.arc(x, 588, 13, 0, Math.PI * 2)
      c.fill()
    }
    c.fillStyle = "#6f6a63"
    for (let i = 0; i < 4; i++) {
      c.beginPath()
      c.roundRect(360 + i * 82, 578, 54, 30, 8)
      c.fill()
    }

    const t = new THREE.CanvasTexture(canvas)
    t.anisotropy = 8
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [title])

  useEffect(() => () => tex.dispose(), [tex])
  return tex
}

/* ------------------------------------------------------------------ *
 * Reels — they turn while the tape runs, and the tape moves from the
 * left spool to the right one as the song plays out.
 * ------------------------------------------------------------------ */

function Reel({
  x,
  playing,
  fill,
  meter,
}: {
  x: number
  playing: boolean
  /** 1 = this spool holds the whole tape, 0 = empty. */
  fill: (progress: number) => number
  meter: React.RefObject<DeckMeter>
}) {
  const spin = useRef<THREE.Group>(null!)
  const tape = useRef<THREE.Mesh>(null!)

  useFrame((_, dt) => {
    const { elapsed, duration } = meter.current
    const progress = duration > 0 ? Math.min(1, elapsed / duration) : 0
    const r = REEL_MIN + fill(progress) * (REEL_MAX - REEL_MIN)
    // Scale before rotation, so the two radial axes are the local X and Z.
    tape.current.scale.set(r / REEL_MAX, 1, r / REEL_MAX)
    // A fuller spool turns slower — it's the tape speed that's constant.
    if (playing) spin.current.rotation.z -= (dt * 0.5) / Math.max(r, REEL_MIN)
  })

  return (
    <group position={[x, 0, CASS.t / 2 + 0.0014]}>
      <group ref={spin}>
        <mesh ref={tape} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[REEL_MAX, REEL_MAX, 0.004, 24]} />
          <meshStandardMaterial color="#2a1c14" roughness={0.75} />
        </mesh>
        {/* the six-tooth hub */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0092, 0.0092, 0.006, 18]} />
          <meshStandardMaterial color="#efece6" roughness={0.5} />
        </mesh>
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * 0.0082, Math.sin(a) * 0.0082, 0.003]}
              rotation={[0, 0, a]}
            >
              <boxGeometry args={[0.005, 0.003, 0.003]} />
              <meshStandardMaterial color="#d8d4cc" roughness={0.6} />
            </mesh>
          )
        })}
      </group>
    </group>
  )
}

function Cassette({
  playing,
  title,
  meter,
}: {
  playing: boolean
  title: string
  meter: React.RefObject<DeckMeter>
}) {
  const face = useCassetteFace(title)
  return (
    <group position={[WIN.x, WIN.y, -0.028]}>
      <mesh>
        <boxGeometry args={[CASS.w, CASS.h, CASS.t]} />
        <meshStandardMaterial
          color="#b9b3ab"
          roughness={0.35}
          metalness={0.05}
        />
      </mesh>
      <mesh position={[0, 0, CASS.t / 2 + 0.0008]}>
        <planeGeometry args={[CASS.w, CASS.h]} />
        <meshStandardMaterial map={face} roughness={0.4} metalness={0.05} />
      </mesh>
      <Reel x={-REEL_X} playing={playing} fill={(p) => 1 - p} meter={meter} />
      <Reel x={REEL_X} playing={playing} fill={(p) => p} meter={meter} />
    </group>
  )
}

/* ------------------------------------------------------------------ *
 * Keys
 * ------------------------------------------------------------------ */

function DeckKey({
  x,
  glyph,
  label,
  onPress,
  down = false,
}: {
  x: number
  glyph: string
  label: string
  onPress: () => void
  /** Latched in, the way a pressed play key stays down. */
  down?: boolean
}) {
  const cap = useRef<THREE.Group>(null!)
  const [hover, setHover] = useState(false)
  const push = useRef(0)

  useFrame((_, dt) => {
    const target = push.current > 0 ? 1 : down ? 0.72 : hover ? 0.25 : 0
    cap.current.position.z = THREE.MathUtils.damp(
      cap.current.position.z,
      -target * 0.013,
      14,
      dt
    )
    if (push.current > 0) push.current = Math.max(0, push.current - dt)
  })

  return (
    <group position={[x, KEY_Y, 0]}>
      {/* the recess the key sits in */}
      <mesh position={[0, 0, -0.006]}>
        <planeGeometry args={[KEY_W + 0.008, KEY_H + 0.008]} />
        <meshStandardMaterial color="#100f0e" roughness={0.9} />
      </mesh>
      <group
        ref={cap}
        name={label}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHover(true)
          document.body.style.cursor = "pointer"
        }}
        onPointerOut={() => {
          setHover(false)
          document.body.style.cursor = ""
        }}
        onClick={(e) => {
          e.stopPropagation()
          push.current = 0.12
          onPress()
        }}
      >
        <RoundedBox
          args={[KEY_W, KEY_H, 0.026]}
          radius={0.006}
          smoothness={3}
          position={[0, 0, 0.013]}
        >
          <meshStandardMaterial
            color={hover ? "#4a443c" : "#332f2a"}
            roughness={0.55}
            metalness={0.15}
          />
        </RoundedBox>
        <Glyph
          glyph={glyph}
          size={[KEY_W * 0.72, KEY_W * 0.72]}
          color={hover ? "#fff3d8" : "#d8cfbd"}
          position={[0, 0, 0.0265]}
        />
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ *
 * The mechanical tape counter — redrawn only when a digit changes.
 * ------------------------------------------------------------------ */

function TapeCounter({
  meter,
  ...props
}: { meter: React.RefObject<DeckMeter> } & ThreeElements["mesh"]) {
  const { ctx, tex } = useMemo(() => {
    const canvas = document.createElement("canvas")
    canvas.width = 256
    canvas.height = 96
    const c = canvas.getContext("2d")!
    const t = new THREE.CanvasTexture(canvas)
    t.anisotropy = 4
    t.colorSpace = THREE.SRGBColorSpace
    return { ctx: c, tex: t }
  }, [])

  const draw = useCallback(
    (n: number) => {
      ctx.fillStyle = "#0e120f"
      ctx.fillRect(0, 0, 256, 96)
      ctx.fillStyle = "#8ff0b0"
      ctx.font = "600 62px ui-monospace, monospace"
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText(n.toString().padStart(3, "0"), 128, 52)
      tex.needsUpdate = true
    },
    [ctx, tex]
  )

  const last = useRef(-1)
  useEffect(() => {
    draw(0)
    return () => tex.dispose()
  }, [draw, tex])

  useFrame(() => {
    const n = Math.floor(meter.current.elapsed) % 1000
    if (n !== last.current) {
      last.current = n
      draw(n)
    }
  })

  return (
    <mesh {...props}>
      <planeGeometry args={[0.085, 0.032]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  )
}

/* ------------------------------------------------------------------ *
 * The deck
 * ------------------------------------------------------------------ */

export type DeckControls = {
  playing: boolean
  loaded: boolean
  title: string
  meter: React.RefObject<DeckMeter>
  toggle: () => void
  next: () => void
  prev: () => void
  seek: (delta: number) => void
  eject: () => void
}

export function CassetteDeck({
  deck,
  ...props
}: { deck: DeckControls } & ThreeElements["group"]) {
  const knob = useRef<THREE.Group>(null!)
  useFrame((_, dt) => {
    // The volume knob creeps up the louder the ride gets. It never quite
    // comes back down.
    if (deck.playing) knob.current.rotation.z -= dt * 0.06
  })

  return (
    <group {...props}>
      {/* housing */}
      <mesh position={[0, 0, -DEPTH / 2]}>
        <boxGeometry args={[FACE_W, FACE_H, DEPTH]} />
        <meshStandardMaterial color="#1a1815" roughness={0.7} metalness={0.2} />
      </mesh>

      {/* brushed face plate */}
      <RoundedBox
        args={[FACE_W, FACE_H, 0.012]}
        radius={0.008}
        smoothness={3}
        position={[0, 0, 0.004]}
      >
        <meshStandardMaterial color="#2a2724" roughness={0.45} metalness={0.5} />
      </RoundedBox>
      {/* chrome trim */}
      <RoundedBox
        args={[FACE_W + 0.014, FACE_H + 0.014, 0.006]}
        radius={0.008}
        smoothness={3}
        position={[0, 0, -0.002]}
      >
        <meshStandardMaterial
          color={PAINT.chrome}
          roughness={0.3}
          metalness={0.9}
        />
      </RoundedBox>

      {/* the well behind the door */}
      <mesh position={[WIN.x, WIN.y, -0.045]}>
        <planeGeometry args={[WIN.w, WIN.h]} />
        <meshStandardMaterial color="#0a0a09" roughness={0.95} />
      </mesh>

      {deck.loaded ? (
        <Cassette
          playing={deck.playing}
          title={deck.title || "अरनिको — साइड A"}
          meter={deck.meter}
        />
      ) : null}

      {/* smoked door glass */}
      <mesh position={[WIN.x, WIN.y, 0.012]}>
        <planeGeometry args={[WIN.w, WIN.h]} />
        <meshStandardMaterial
          color="#20211f"
          transparent
          opacity={0.34}
          roughness={0.12}
          metalness={0.4}
        />
      </mesh>
      {/* door frame */}
      {(
        [
          [WIN.x, WIN.y + WIN.h / 2, WIN.w, 0.008],
          [WIN.x, WIN.y - WIN.h / 2, WIN.w, 0.008],
          [WIN.x - WIN.w / 2, WIN.y, 0.008, WIN.h],
          [WIN.x + WIN.w / 2, WIN.y, 0.008, WIN.h],
        ] as const
      ).map(([x, y, w, h]) => (
        <mesh key={`${x}-${y}`} position={[x, y, 0.013]}>
          <planeGeometry args={[w, h]} />
          <meshStandardMaterial
            color={PAINT.chrome}
            roughness={0.3}
            metalness={0.85}
          />
        </mesh>
      ))}

      <TapeCounter meter={deck.meter} position={[0.155, 0.128, 0.011]} />

      {/* volume, worn smooth */}
      <group ref={knob} position={[0.155, 0.045, 0.012]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.031, 0.033, 0.022, 20]} />
          <meshStandardMaterial
            color="#3a352f"
            roughness={0.5}
            metalness={0.35}
          />
        </mesh>
        <mesh position={[0, 0.02, 0.012]}>
          <boxGeometry args={[0.004, 0.016, 0.003]} />
          <meshStandardMaterial color="#f0e4c8" roughness={0.5} />
        </mesh>
      </group>

      {/* the little red eye that tells you the tape is running */}
      <mesh position={[0.155, -0.012, 0.012]}>
        <circleGeometry args={[0.008, 12]} />
        <meshStandardMaterial
          color={deck.playing ? "#ff5a3c" : "#4a221c"}
          emissive={deck.playing ? "#ff3a1c" : "#000000"}
          emissiveIntensity={deck.playing ? 1.6 : 0}
          toneMapped={false}
        />
      </mesh>

      <DeckKey
        x={KEY_X0}
        glyph="⏮"
        label="previous song"
        onPress={deck.prev}
      />
      <DeckKey
        x={KEY_X0 + KEY_DX}
        glyph="◀◀"
        label="rewind"
        onPress={() => deck.seek(-10)}
      />
      <DeckKey
        x={KEY_X0 + KEY_DX * 2}
        glyph={deck.playing ? "❚❚" : "▶"}
        label="play or pause"
        onPress={deck.toggle}
        down={deck.playing}
      />
      <DeckKey
        x={KEY_X0 + KEY_DX * 3}
        glyph="▶▶"
        label="fast forward"
        onPress={() => deck.seek(10)}
      />
      <DeckKey
        x={KEY_X0 + KEY_DX * 4}
        glyph="⏭"
        label="next song"
        onPress={deck.next}
      />
      <DeckKey
        x={KEY_X0 + KEY_DX * 5}
        glyph="⏏"
        label="eject the tape"
        onPress={deck.eject}
      />

      {/* the sticker the workshop put on */}
      <mesh position={[-0.09, -0.132, 0.011]}>
        <planeGeometry args={[0.15, 0.03]} />
        <meshStandardMaterial color="#151412" roughness={0.8} />
      </mesh>
      <Glyph
        glyph="अरनिको स्टीरियो"
        size={[0.14, 0.026]}
        color="#e6b45c"
        font={DEVANAGARI}
        position={[-0.09, -0.132, 0.0122]}
      />
    </group>
  )
}

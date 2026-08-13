"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import {
  ContactShadows,
  OrbitControls,
  RoundedBox,
  Sky,
  Sparkles,
} from "@react-three/drei"
import { Canvas, useFrame } from "@react-three/fiber"
import * as THREE from "three"

import { BusInterior, CABIN_VIEWS } from "@/components/bus/bus-interior"
import type { DeckControls } from "@/components/bus/cassette-deck"
import {
  L,
  PAINT,
  PANES,
  rand,
  SIDE,
  TextPanel,
  useWearTexture,
  W,
} from "@/components/bus/paint"
import { PaddyField } from "@/components/bus/paddy-field"
import { ScrollRow } from "@/components/bus/scroll-row"

/* ------------------------------------------------------------------ *
 * Araniko Yatayat — a Kathmandu-valley long-route bus, from memory,
 * on the flat stretch where the road runs between the paddy.
 * Everything here is built from primitives: no external assets, so it
 * loads instantly and works offline.
 * ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ *
 * Wheels
 * ------------------------------------------------------------------ */

function Wheel({
  position,
  moving,
  radius = 0.62,
  thickness = 0.4,
}: {
  position: [number, number, number]
  moving: boolean
  radius?: number
  thickness?: number
}) {
  const spin = useRef<THREE.Group>(null!)
  useFrame((_, dt) => {
    if (moving) spin.current.rotation.y -= dt * 7
  })
  return (
    // Rotating the group puts the cylinder axis along world Z (bus width).
    <group position={position} rotation={[Math.PI / 2, 0, 0]}>
      <group ref={spin}>
        <mesh castShadow>
          <cylinderGeometry args={[radius, radius, thickness, 26]} />
          <meshStandardMaterial color={PAINT.rubber} roughness={0.9} />
        </mesh>
        {/* sidewall inset */}
        {[1, -1].map((s) => (
          <group key={s}>
            <mesh position={[0, s * (thickness / 2 + 0.005), 0]}>
              <cylinderGeometry
                args={[radius * 0.66, radius * 0.66, 0.02, 24]}
              />
              <meshStandardMaterial color="#2a2a2e" roughness={0.8} />
            </mesh>
            <mesh position={[0, s * (thickness / 2 + 0.02), 0]}>
              <cylinderGeometry
                args={[radius * 0.42, radius * 0.42, 0.04, 24]}
              />
              <meshStandardMaterial
                color={PAINT.chrome}
                metalness={0.9}
                roughness={0.25}
              />
            </mesh>
            {Array.from({ length: 6 }, (_, i) => {
              const a = (i / 6) * Math.PI * 2
              return (
                <mesh
                  key={i}
                  position={[
                    Math.cos(a) * radius * 0.3,
                    s * (thickness / 2 + 0.05),
                    Math.sin(a) * radius * 0.3,
                  ]}
                >
                  <cylinderGeometry args={[0.035, 0.035, 0.05, 8]} />
                  <meshStandardMaterial
                    color="#8e979d"
                    metalness={0.9}
                    roughness={0.3}
                  />
                </mesh>
              )
            })}
          </group>
        ))}
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ *
 * Livery: the stacked stripes every valley bus wears
 * ------------------------------------------------------------------ */

function Stripe({
  y,
  h,
  color,
  len = L - 0.45,
  metal = 0.2,
}: {
  y: number
  h: number
  color: string
  len?: number
  metal?: number
}) {
  return (
    <>
      {[1, -1].map((s) => (
        <mesh key={s} position={[0, y, s * SIDE]}>
          <planeGeometry args={[len, h]} />
          <meshStandardMaterial
            color={color}
            roughness={0.35}
            metalness={metal}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </>
  )
}

/* ------------------------------------------------------------------ *
 * Roof rack — sacks, tin trunks, a spare tyre, rope
 * ------------------------------------------------------------------ */

function RoofLoad() {
  const cargo = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const r = rand(i * 5.13)
        const r2 = rand(i * 9.71)
        return {
          x: -4.1 + i * 1.05,
          z: (r - 0.5) * 1.4,
          kind: r2 > 0.55 ? "sack" : "trunk",
          rot: (r2 - 0.5) * 0.9,
          scale: 0.8 + r * 0.5,
          color: [PAINT.saffron, PAINT.red, PAINT.blue, "#5c7d3a", "#9c6b3f"][
            Math.floor(r2 * 5)
          ],
        }
      }),
    []
  )

  return (
    <group position={[0, 3.68, 0]}>
      {/* rack rails */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[0, 0.34, s * (W / 2 - 0.06)]} castShadow>
          <boxGeometry args={[L - 0.6, 0.07, 0.07]} />
          <meshStandardMaterial
            color={PAINT.chrome}
            metalness={0.85}
            roughness={0.35}
          />
        </mesh>
      ))}
      {/* slatted deck */}
      {[-1.32, -0.88, -0.44, 0, 0.44, 0.88, 1.32].map((z) => (
        <mesh key={z} position={[0, 0.04, z]} castShadow>
          <boxGeometry args={[L - 0.6, 0.05, 0.15]} />
          <meshStandardMaterial
            color="#9aa3a8"
            metalness={0.7}
            roughness={0.45}
          />
        </mesh>
      ))}
      {/* corner posts holding the rails up */}
      {[-4.9, -2.45, 0, 2.45, 4.9].map((x) =>
        [1, -1].map((s) => (
          <mesh
            key={`${x}-${s}`}
            position={[x, 0.19, s * (W / 2 - 0.06)]}
            castShadow
          >
            <boxGeometry args={[0.06, 0.34, 0.06]} />
            <meshStandardMaterial
              color={PAINT.chrome}
              metalness={0.8}
              roughness={0.4}
            />
          </mesh>
        ))
      )}

      {cargo.map((c, i) =>
        c.kind === "sack" ? (
          <mesh
            key={i}
            position={[c.x, 0.42 * c.scale + 0.05, c.z]}
            rotation={[0, c.rot, 0]}
            scale={[1.05, 0.72, 0.95]}
            castShadow
          >
            <sphereGeometry args={[0.42 * c.scale, 14, 10]} />
            <meshStandardMaterial color={c.color} roughness={0.95} />
          </mesh>
        ) : (
          <mesh
            key={i}
            position={[c.x, 0.28 * c.scale + 0.05, c.z]}
            rotation={[0, c.rot, 0]}
            castShadow
          >
            <boxGeometry
              args={[0.8 * c.scale, 0.55 * c.scale, 0.62 * c.scale]}
            />
            <meshStandardMaterial
              color={c.color}
              metalness={0.35}
              roughness={0.5}
            />
          </mesh>
        )
      )}

      {/* spare tyre lashed to the back of the rack */}
      <group position={[-4.9, 0.24, 0]} rotation={[0, 0, Math.PI / 2]}>
        <mesh castShadow>
          <torusGeometry args={[0.5, 0.17, 10, 20]} />
          <meshStandardMaterial color={PAINT.rubber} roughness={0.9} />
        </mesh>
      </group>

      {/* rope lashed over the load */}
      {[-2.6, 0.2, 3.0].map((x) => (
        <mesh key={x} position={[x, 0.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.022, W - 0.3, 6]} />
          <meshStandardMaterial color="#6f5a38" roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ *
 * What the paint and the chrome have to look at
 *
 * Everything metal in here was rendering black: with nothing in the
 * scene to reflect, a polished surface reflects nothing. This is the
 * valley painted onto an equirectangular strip — sky, haze, the sun and
 * the dust below — cheap enough to build on the fly and enough for the
 * chrome to catch.
 * ------------------------------------------------------------------ */

function useValleyEnvironment() {
  const tex = useMemo(() => {
    const w = 512
    const h = 256
    const canvas = document.createElement("canvas")
    canvas.width = w
    canvas.height = h
    const c = canvas.getContext("2d")!

    const sky = c.createLinearGradient(0, 0, 0, h / 2)
    sky.addColorStop(0, "#6f9ed0")
    sky.addColorStop(0.72, "#cfd8dc")
    sky.addColorStop(1, "#f6dcb0")
    c.fillStyle = sky
    c.fillRect(0, 0, w, h / 2)

    const ground = c.createLinearGradient(0, h / 2, 0, h)
    ground.addColorStop(0, "#c9a877")
    ground.addColorStop(0.35, "#8a7a56")
    ground.addColorStop(1, "#4a4030")
    c.fillStyle = ground
    c.fillRect(0, h / 2, w, h / 2)

    // the low sun, off the near flank
    const sun = c.createRadialGradient(w * 0.17, h * 0.34, 2, w * 0.17, h * 0.34, 62)
    sun.addColorStop(0, "rgba(255,246,214,1)")
    sun.addColorStop(0.25, "rgba(255,214,150,0.55)")
    sun.addColorStop(1, "rgba(255,200,140,0)")
    c.fillStyle = sun
    c.fillRect(0, 0, w, h)

    // the hills, roughly where the scene puts them
    c.fillStyle = "rgba(120,120,96,0.5)"
    for (let i = 0; i < 26; i++) {
      const x = (i / 26) * w
      const peak = h / 2 - 8 - rand(i * 4.3) * 26
      c.beginPath()
      c.moveTo(x - 26, h / 2)
      c.lineTo(x, peak)
      c.lineTo(x + 26, h / 2)
      c.fill()
    }

    const t = new THREE.CanvasTexture(canvas)
    t.mapping = THREE.EquirectangularReflectionMapping
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  useEffect(() => () => tex.dispose(), [tex])
  return tex
}

function ValleyEnvironment() {
  const tex = useValleyEnvironment()
  return <primitive object={tex} attach="environment" />
}

/* ------------------------------------------------------------------ *
 * The bus
 * ------------------------------------------------------------------ */

/* The volume the bodywork encloses, in bus-space. Used both to dissolve
 * the shell and to work out whether the camera is aboard. */
const HULL = { x: L / 2, y: 0.93, z: W / 2, mid: 2.55 }
const DISSOLVE = 1.4 // metres of clearance the shell fades over

/** How far outside the bodywork a point is — 0 once it's inside. */
function outsideHull(p: THREE.Vector3) {
  const dx = Math.max(Math.abs(p.x) - HULL.x, 0)
  const dy = Math.max(Math.abs(p.y - HULL.mid) - HULL.y, 0)
  const dz = Math.max(Math.abs(p.z) - HULL.z, 0)
  return Math.sqrt(dx * dx + dy * dy + dz * dz)
}

type Coat = { opacity: number; transparent: boolean; depthWrite: boolean }

/**
 * The bodywork, which thins out as the camera closes on it and is gone by
 * the time you're aboard — otherwise going inside means shoving the camera
 * through a wall that fills the screen on the way past.
 */
function Cutaway({ children }: { children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null!)
  const paint = useRef(new Map<THREE.Material, Coat>())
  const shown = useRef(-1)

  useFrame(({ camera }) => {
    const want = Math.min(1, outsideHull(camera.position) / DISSOLVE)
    if (Math.abs(want - shown.current) < 0.004) return
    shown.current = want

    /* Thinned to nothing rather than hidden: an invisible object is out of
       the shadow map too, and the cabin would suddenly be sitting in full
       sun with no bus around it. */
    group.current.traverse((o) => {
      const mesh = o as THREE.Mesh
      const material = mesh.material
      if (!material || Array.isArray(material)) return
      let coat = paint.current.get(material)
      if (!coat) {
        // Remember how it was painted before we started thinning it.
        coat = {
          opacity: material.opacity,
          transparent: material.transparent,
          depthWrite: material.depthWrite,
        }
        paint.current.set(material, coat)
      }
      const solid = want > 0.996
      material.opacity = coat.opacity * want
      material.depthWrite = solid ? coat.depthWrite : false
      const transparent = coat.transparent || !solid
      if (material.transparent !== transparent) {
        material.transparent = transparent
        material.needsUpdate = true
      }
    })
  })

  return <group ref={group}>{children}</group>
}

function Bus({ moving, deck }: { moving: boolean; deck: DeckControls }) {
  const body = useRef<THREE.Group>(null!)
  const wear = useWearTexture()

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    // Idling diesel shudder, plus a rougher ride once we're rolling.
    const amp = moving ? 1 : 0.35
    body.current.position.y =
      Math.sin(t * 9.5) * 0.008 * amp + Math.sin(t * 1.6) * 0.02 * amp
    body.current.rotation.z = Math.sin(t * 1.9) * 0.006 * amp
    body.current.rotation.x = Math.sin(t * 2.7 + 1) * 0.004 * amp
  })

  return (
    <group ref={body}>
      {/* ---------- chassis skirt ---------- */}
      <RoundedBox
        args={[L - 0.15, 0.9, W - 0.14]}
        radius={0.08}
        smoothness={3}
        position={[0, 1.16, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={PAINT.deepTeal}
          metalness={0.3}
          roughness={0.78}
          roughnessMap={wear}
          envMapIntensity={0.6}
        />
      </RoundedBox>


      {/* ---------- roof ---------- */}
      <RoundedBox
        args={[L - 0.12, 0.32, W + 0.05]}
        radius={0.13}
        smoothness={4}
        position={[0, 3.52, 0]}
        castShadow
      >
        <meshStandardMaterial
          color={PAINT.roof}
          roughness={0.85}
          roughnessMap={wear}
          envMapIntensity={0.5}
          side={THREE.DoubleSide}
        />
      </RoundedBox>

      {/* ---------- the cabin ---------- */}
      <BusInterior moving={moving} deck={deck} />

      {/* ---------- everything the bodywork is made of ----------
          Grouped so it can dissolve as you push the camera through
          it: the wall you are about to pass through stops being in
          the way, and you end up in the cabin. */}
      <Cutaway>
      {/* ---------- main body ----------
          Double-sided, so from a seat inside you're looking at painted
          tin rather than straight out through the wall. */}
      <RoundedBox
        args={[L, 1.85, W]}
        radius={0.22}
        smoothness={4}
        position={[0, 2.55, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={PAINT.teal}
          metalness={0.45}
          roughness={0.62}
          roughnessMap={wear}
          envMapIntensity={0.85}
          side={THREE.DoubleSide}
        />
      </RoundedBox>

      {/* ---------- livery ---------- */}
      <Stripe y={1.98} h={0.5} color={PAINT.cream} />
      <Stripe y={2.28} h={0.08} color={PAINT.red} />
      <Stripe y={2.36} h={0.05} color={PAINT.saffron} />
      <Stripe y={1.72} h={0.1} color={PAINT.green} />
      <Stripe y={1.63} h={0.05} color={PAINT.saffron} />
      <Stripe y={2.52} h={0.06} color={PAINT.chrome} metal={0.95} />
      <Stripe y={3.36} h={0.07} color={PAINT.chrome} metal={0.95} />

      {/* painted company name along both flanks */}
      {[1, -1].map((s) => (
        <TextPanel
          key={s}
          text="अरनिको यातायात"
          size={[4.4, 0.42]}
          fg={PAINT.red}
          bg={PAINT.cream}
          position={[-1.25, 1.98, s * (SIDE + 0.004)]}
          rotation={[0, s > 0 ? 0 : Math.PI, 0]}
        />
      ))}

      {/* little painted flourishes between the stripes */}
      {[1, -1].map((s) =>
        Array.from({ length: 5 }, (_, i) => (
          <mesh
            key={`${s}-${i}`}
            position={[2.2 - i * 0.3, 1.98, s * (SIDE + 0.006)]}
            rotation={[0, s > 0 ? 0 : Math.PI, Math.PI / 4]}
          >
            <planeGeometry args={[0.16, 0.16]} />
            <meshStandardMaterial
              color={i % 2 ? PAINT.pink : PAINT.blue}
              side={THREE.DoubleSide}
              roughness={0.4}
            />
          </mesh>
        ))
      )}


      {/* Folding door on the kerb side — Nepal drives on the left, so the door
          is the +Z flank. Each layer steps outward or the frame hides the door. */}
      <group position={[3.0, 0, W / 2 + 0.01]}>
        <mesh position={[0, 2.05, 0]}>
          <planeGeometry args={[1.14, 2.16]} />
          <meshStandardMaterial
            color="#09565a"
            side={THREE.DoubleSide}
            roughness={0.5}
            metalness={0.3}
          />
        </mesh>
        <mesh position={[0, 1.52, 0.012]}>
          <planeGeometry args={[1.0, 0.98]} />
          <meshStandardMaterial
            color={PAINT.deepTeal}
            side={THREE.DoubleSide}
            roughness={0.4}
            metalness={0.3}
          />
        </mesh>
        <mesh position={[0, 2.56, 0.012]}>
          <planeGeometry args={[1.0, 1.0]} />
          <meshStandardMaterial
            color={PAINT.glass}
            side={THREE.DoubleSide}
            metalness={0.55}
            roughness={0.12}
            transparent
            opacity={0.6}
          />
        </mesh>
        {/* centre split of the folding leaves */}
        <mesh position={[0, 2.05, 0.022]}>
          <planeGeometry args={[0.04, 2.1]} />
          <meshStandardMaterial
            color={PAINT.chrome}
            side={THREE.DoubleSide}
            metalness={0.9}
            roughness={0.3}
          />
        </mesh>
        {/* grab rail */}
        <mesh position={[-0.62, 2.05, 0.06]}>
          <cylinderGeometry args={[0.03, 0.03, 1.95, 8]} />
          <meshStandardMaterial
            color={PAINT.chrome}
            metalness={0.9}
            roughness={0.25}
          />
        </mesh>
      </group>
      </Cutaway>

      {/* ---------- glazing ----------
          Left out of the cutaway on purpose: the paint dissolves on the
          way in but the glass stays, so from a seat you're looking out
          through a tinted window rather than a hole. */}
      {[1, -1].map((s) =>
        PANES.list.map((p, i) => (
          <group key={`${s}-${i}`}>
            <mesh position={[p.x, 3.0, s * (W / 2 + 0.004)]}>
              <planeGeometry args={[p.w + 0.1, 0.9]} />
              <meshStandardMaterial
                color={PAINT.cream}
                side={THREE.DoubleSide}
                roughness={0.5}
              />
            </mesh>
            <mesh position={[p.x, 2.98, s * (W / 2 + 0.02)]}>
              <planeGeometry args={[p.w, 0.78]} />
              <meshStandardMaterial
                color={PAINT.glass}
                metalness={0.55}
                roughness={0.12}
                side={THREE.DoubleSide}
                transparent
                opacity={0.62}
              />
            </mesh>
            {/* the top half always slid open */}
            <mesh position={[p.x, 3.24, s * (W / 2 + 0.03)]}>
              <planeGeometry args={[p.w * 0.94, 0.2]} />
              <meshStandardMaterial
                color="#0b1f27"
                side={THREE.DoubleSide}
                roughness={0.4}
                transparent
                opacity={0.25}
              />
            </mesh>
          </group>
        ))
      )}

      {/* driver's window */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[4.05, 2.98, s * (W / 2 + 0.02)]}>
          <planeGeometry args={[0.95, 0.78]} />
          <meshStandardMaterial
            color={PAINT.glass}
            metalness={0.55}
            roughness={0.12}
            side={THREE.DoubleSide}
            transparent
            opacity={0.6}
          />
        </mesh>
      ))}


      {/* ---------- front ---------- */}
      <group>
        {/* windshield, split down the middle */}
        {[0.72, -0.72].map((z) => (
          <mesh
            key={z}
            position={[L / 2 + 0.02, 3.0, z]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <planeGeometry args={[1.36, 0.86]} />
            <meshStandardMaterial
              color={PAINT.glass}
              metalness={0.6}
              roughness={0.1}
              side={THREE.DoubleSide}
              transparent
              opacity={0.5}
            />
          </mesh>
        ))}
        <mesh position={[L / 2 + 0.03, 3.0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.08, 0.9]} />
          <meshStandardMaterial
            color={PAINT.chrome}
            metalness={0.9}
            roughness={0.3}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* wipers */}
        {[0.6, -0.85].map((z) => (
          <mesh
            key={z}
            position={[L / 2 + 0.06, 2.68, z]}
            rotation={[0, Math.PI / 2, 0.4]}
          >
            <boxGeometry args={[0.7, 0.03, 0.03]} />
            <meshStandardMaterial color="#20242a" roughness={0.7} />
          </mesh>
        ))}

        {/* sun visor + destination board */}
        <mesh
          position={[L / 2 + 0.12, 3.48, 0]}
          rotation={[0, 0, -0.1]}
          castShadow
        >
          <boxGeometry args={[0.62, 0.1, W - 0.02]} />
          <meshStandardMaterial
            color={PAINT.red}
            roughness={0.45}
            metalness={0.2}
          />
        </mesh>
        <TextPanel
          text="काठमाडौँ – बनेपा"
          size={[2.6, 0.34]}
          fg="#12242f"
          bg={PAINT.saffron}
          position={[L / 2 + 0.44, 3.42, 0]}
          rotation={[0, Math.PI / 2, 0]}
        />

        {/* grille */}
        <mesh position={[L / 2 + 0.02, 1.85, 0]}>
          <boxGeometry args={[0.06, 0.5, 2.1]} />
          <meshStandardMaterial
            color={PAINT.chrome}
            metalness={0.9}
            roughness={0.3}
          />
        </mesh>
        {Array.from({ length: 5 }, (_, i) => (
          <mesh key={i} position={[L / 2 + 0.06, 1.68 + i * 0.11, 0]}>
            <boxGeometry args={[0.04, 0.05, 1.95]} />
            <meshStandardMaterial color="#2b3238" roughness={0.6} />
          </mesh>
        ))}

        {/* headlights + indicators */}
        {[1, -1].map((s) => (
          <group key={s}>
            <mesh
              position={[L / 2 + 0.05, 1.42, s * 1.05]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.24, 0.24, 0.12, 20]} />
              <meshStandardMaterial
                color="#fff6d8"
                emissive="#ffd99a"
                emissiveIntensity={0.7}
                roughness={0.15}
                metalness={0.3}
              />
            </mesh>
            <mesh
              position={[L / 2 + 0.05, 1.42, s * 1.05]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <torusGeometry args={[0.26, 0.035, 8, 20]} />
              <meshStandardMaterial
                color={PAINT.chrome}
                metalness={0.95}
                roughness={0.2}
              />
            </mesh>
            <mesh
              position={[L / 2 + 0.05, 1.42, s * 1.48]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.1, 0.1, 0.1, 14]} />
              <meshStandardMaterial
                color="#e8891c"
                emissive="#c25e08"
                emissiveIntensity={0.5}
                roughness={0.3}
              />
            </mesh>
          </group>
        ))}

        {/* bumper + painted decor, and the number plate */}
        <RoundedBox
          args={[0.4, 0.34, W + 0.16]}
          radius={0.08}
          smoothness={3}
          position={[L / 2 + 0.1, 1.02, 0]}
          castShadow
        >
          <meshStandardMaterial
            color={PAINT.chrome}
            metalness={0.85}
            roughness={0.35}
          />
        </RoundedBox>
        {Array.from({ length: 9 }, (_, i) => (
          <mesh
            key={i}
            position={[L / 2 + 0.31, 1.02, -1.4 + i * 0.35]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <circleGeometry args={[0.09, 12]} />
            <meshStandardMaterial
              color={[PAINT.red, PAINT.blue, PAINT.green, PAINT.pink][i % 4]}
              roughness={0.4}
            />
          </mesh>
        ))}
        <TextPanel
          text="बा १ ख २७२९"
          size={[1.3, 0.3]}
          fg="#101418"
          bg="#f0f2ee"
          position={[L / 2 + 0.32, 1.42, 0]}
          rotation={[0, Math.PI / 2, 0]}
        />

        {/* mirrors on long arms */}
        {[1, -1].map((s) => (
          <group key={s} position={[L / 2 - 0.1, 3.1, s * (W / 2 + 0.05)]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.55, 8]} />
              <meshStandardMaterial
                color={PAINT.chrome}
                metalness={0.9}
                roughness={0.3}
              />
            </mesh>
            <mesh position={[0, 0.05, s * 0.32]} rotation={[0, 0.35 * s, 0]}>
              <boxGeometry args={[0.06, 0.42, 0.26]} />
              <meshStandardMaterial
                color="#aeb8bf"
                metalness={0.85}
                roughness={0.25}
              />
            </mesh>
          </group>
        ))}

        {/* prayer flags strung across the windshield */}
        {Array.from({ length: 9 }, (_, i) => {
          const t = i / 8
          const z = -1.5 + t * 3.0
          const sag = Math.sin(t * Math.PI) * 0.16
          return (
            <mesh
              key={i}
              position={[L / 2 + 0.06, 3.3 - sag, z]}
              rotation={[0, Math.PI / 2, 0.05]}
            >
              <planeGeometry args={[0.24, 0.2]} />
              <meshStandardMaterial
                color={
                  ["#2b6bd4", "#f2f2f2", PAINT.red, PAINT.green, PAINT.saffron][
                    i % 5
                  ]
                }
                side={THREE.DoubleSide}
                roughness={0.8}
              />
            </mesh>
          )
        })}
      </group>

      {/* ---------- rear ---------- */}
      <group>
        <mesh
          position={[-L / 2 - 0.02, 3.0, 0]}
          rotation={[0, -Math.PI / 2, 0]}
        >
          <planeGeometry args={[2.3, 0.8]} />
          <meshStandardMaterial
            color={PAINT.glass}
            metalness={0.55}
            roughness={0.15}
            side={THREE.DoubleSide}
            transparent
            opacity={0.6}
          />
        </mesh>
        {/* the line every rear panel carries */}
        <TextPanel
          text="फेरि भेटौंला"
          size={[2.5, 0.44]}
          fg={PAINT.red}
          bg={PAINT.cream}
          position={[-L / 2 - 0.03, 2.0, 0]}
          rotation={[0, -Math.PI / 2, 0]}
        />
        <TextPanel
          text="बा १ ख २७२९"
          size={[1.25, 0.3]}
          fg="#101418"
          bg="#f0f2ee"
          position={[-L / 2 - 0.03, 1.45, -0.35]}
          rotation={[0, -Math.PI / 2, 0]}
        />
        {[1, -1].map((s) => (
          <mesh
            key={s}
            position={[-L / 2 - 0.05, 1.5, s * 1.3]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.13, 0.13, 0.1, 14]} />
            <meshStandardMaterial
              color="#d1352c"
              emissive="#7a1410"
              emissiveIntensity={0.6}
              roughness={0.3}
            />
          </mesh>
        ))}
        {/* ladder to the roof — kept clear of the painted panel */}
        <group position={[-L / 2 - 0.06, 0, 1.15]}>
          {[0.16, -0.16].map((z) => (
            <mesh key={z} position={[0, 2.6, z]}>
              <cylinderGeometry args={[0.035, 0.035, 2.6, 8]} />
              <meshStandardMaterial
                color={PAINT.chrome}
                metalness={0.85}
                roughness={0.35}
              />
            </mesh>
          ))}
          {Array.from({ length: 6 }, (_, i) => (
            <mesh
              key={i}
              position={[0, 1.5 + i * 0.4, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry args={[0.028, 0.028, 0.34, 6]} />
              <meshStandardMaterial
                color={PAINT.chrome}
                metalness={0.85}
                roughness={0.35}
              />
            </mesh>
          ))}
        </group>
        {/* exhaust */}
        <mesh
          position={[-L / 2 + 0.1, 0.85, -1.2]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.09, 0.09, 0.5, 12]} />
          <meshStandardMaterial
            color="#4a4a4d"
            metalness={0.7}
            roughness={0.6}
          />
        </mesh>
      </group>

      <RoofLoad />

      {/* ---------- wheels: single front axle, twin rear ---------- */}
      {[1, -1].map((s) => (
        <group key={s}>
          <Wheel position={[3.55, 0.62, s * 1.42]} moving={moving} />
          <Wheel position={[-2.85, 0.62, s * 1.3]} moving={moving} />
          <Wheel position={[-2.85, 0.62, s * 1.72]} moving={moving} />
        </group>
      ))}

      {/* mudflaps */}
      {[1, -1].map((s) => (
        <mesh
          key={s}
          position={[-3.62, 0.34, s * 1.5]}
          rotation={[0, Math.PI / 2, 0]}
        >
          <planeGeometry args={[0.5, 0.42]} />
          <meshStandardMaterial
            color="#242428"
            side={THREE.DoubleSide}
            roughness={0.9}
          />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ *
 * The road through the fields
 * ------------------------------------------------------------------ */

function PineTree({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 0.8, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.19, 1.6, 8]} />
        <meshStandardMaterial color="#5a4028" roughness={0.9} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 1.7 + i * 0.95, 0]} castShadow>
          <coneGeometry args={[1.25 - i * 0.3, 1.7, 9]} />
          <meshStandardMaterial
            color={i === 0 ? "#245c31" : "#2c7038"}
            roughness={0.85}
          />
        </mesh>
      ))}
    </group>
  )
}

function Teahouse({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.2, 2.2, 2.6]} />
        <meshStandardMaterial color="#d9b98c" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.35, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[2.6, 0.9, 4]} />
        <meshStandardMaterial color="#8f4a34" roughness={0.8} metalness={0.2} />
      </mesh>
      {/* painted shutter */}
      <mesh position={[0, 0.9, 1.32]}>
        <planeGeometry args={[1.5, 1.2]} />
        <meshStandardMaterial color={PAINT.blue} roughness={0.6} />
      </mesh>
    </group>
  )
}

function Pole({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 2.6, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.12, 5.2, 7]} />
        <meshStandardMaterial color="#6d6355" roughness={0.95} />
      </mesh>
      <mesh position={[0, 4.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <boxGeometry args={[0.08, 0.08, 1.3]} />
        <meshStandardMaterial color="#5f564a" roughness={0.95} />
      </mesh>
    </group>
  )
}

function Milestone({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[0.34, 0.6, 0.2]} />
        <meshStandardMaterial color="#e7e2d4" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.5, 0.11]}>
        <planeGeometry args={[0.34, 0.2]} />
        <meshStandardMaterial color={PAINT.saffron} roughness={0.7} />
      </mesh>
    </group>
  )
}

function Bush({ scale = 1 }: { scale?: number }) {
  return (
    <mesh
      scale={[scale, scale * 0.7, scale]}
      position={[0, 0.28 * scale, 0]}
      castShadow
    >
      <sphereGeometry args={[0.45, 10, 8]} />
      <meshStandardMaterial color="#4f6b34" roughness={1} flatShading />
    </mesh>
  )
}

function Road({ moving }: { moving: boolean }) {
  return (
    <group>
      {/* the ground the whole valley floor sits on */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[620, 400]} />
        <meshStandardMaterial color="#6d7f46" roughness={1} />
      </mesh>
      {/* dirt shoulder */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.005, 0]}
        receiveShadow
      >
        <planeGeometry args={[620, 16]} />
        <meshStandardMaterial color={PAINT.dirt} roughness={1} />
      </mesh>
      {/* tarmac */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.01, 0]}
        receiveShadow
      >
        <planeGeometry args={[620, 11]} />
        <meshStandardMaterial color="#3b3b3e" roughness={0.95} />
      </mesh>
      {/* edge lines */}
      {[5.1, -5.1].map((z) => (
        <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, z]}>
          <planeGeometry args={[620, 0.16]} />
          <meshStandardMaterial color="#e6e2d2" roughness={0.8} />
        </mesh>
      ))}
      {/* centre dashes */}
      <ScrollRow
        moving={moving}
        z={0}
        count={40}
        spacing={7}
        seed={1}
        render={() => (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <planeGeometry args={[3.2, 0.18]} />
            <meshStandardMaterial color="#e9e4cf" roughness={0.8} />
          </mesh>
        )}
      />
    </group>
  )
}

function Hills() {
  const hills = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const r = rand(i * 7.7)
        const r2 = rand(i * 2.3 + 5)
        return {
          x: -240 + i * 32 + (r - 0.5) * 20,
          z: -78 - r2 * 70,
          s: 14 + r * 22,
          h: 10 + r2 * 20,
          c: r > 0.5 ? "#4d6b3c" : "#3f5c39",
        }
      }),
    []
  )
  const peaks = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const r = rand(i * 11.3 + 2)
        return {
          x: -300 + i * 78,
          z: -190 - r * 45,
          s: 44 + r * 32,
          h: 66 + r * 48,
        }
      }),
    []
  )
  /* The valley side needs a far shore too, or the view from behind the bus is
     nothing but empty ground. */
  const across = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => {
        const r = rand(i * 4.9 + 31)
        const r2 = rand(i * 8.2 + 17)
        return {
          x: -280 + i * 34 + (r - 0.5) * 18,
          z: 96 + r2 * 90,
          s: 16 + r * 26,
          h: 12 + r2 * 26,
          c: r > 0.55 ? "#516d3e" : "#44603a",
        }
      }),
    []
  )

  return (
    <group>
      {/* near green hills */}
      {hills.map((h, i) => (
        <mesh key={i} position={[h.x, -1, h.z]}>
          <coneGeometry args={[h.s, h.h, 7]} />
          <meshStandardMaterial color={h.c} roughness={1} flatShading />
        </mesh>
      ))}
      {/* the paddy climbing the near slope in terraces, each step held up
          by its own wall and holding its own sheet of water */}
      {Array.from({ length: 7 }, (_, i) => (
        <group key={i} position={[-20, 0, -38 - i * 4.6]}>
          <mesh position={[0, (i + 1) * 0.42, 0]} receiveShadow>
            <boxGeometry args={[220, (i + 1) * 0.84, 4.6]} />
            <meshStandardMaterial color="#8a6f45" roughness={1} />
          </mesh>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, (i + 1) * 0.84 + 0.01, 0]}
          >
            <planeGeometry args={[220, 4.4]} />
            <meshStandardMaterial
              color={i % 2 ? "#8fb047" : "#a8bd6a"}
              roughness={0.55}
              metalness={0.15}
            />
          </mesh>
        </group>
      ))}
      {/* hills across the valley, so no camera angle looks out at nothing */}
      {across.map((h, i) => (
        <mesh key={i} position={[h.x, -2, h.z]}>
          <coneGeometry args={[h.s, h.h, 7]} />
          <meshStandardMaterial color={h.c} roughness={1} flatShading />
        </mesh>
      ))}
      {/* himal on the horizon */}
      {peaks.map((p, i) => (
        <group key={i} position={[p.x, -6, p.z]}>
          <mesh>
            <coneGeometry args={[p.s, p.h, 6]} />
            <meshStandardMaterial
              color="#3d4a70"
              roughness={0.95}
              flatShading
            />
          </mesh>
          <mesh position={[0, p.h * 0.41, 0]}>
            <coneGeometry args={[p.s * 0.18, p.h * 0.18, 6]} />
            <meshStandardMaterial
              color="#fdfeff"
              emissive="#cfe0f5"
              emissiveIntensity={0.25}
              roughness={0.7}
              flatShading
            />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Roadside({ moving }: { moving: boolean }) {
  return (
    <group>
      {/* the shoulder on the field side: stones, bushes, the odd tree */}
      <ScrollRow
        moving={moving}
        z={6.9}
        count={16}
        spacing={11}
        seed={7}
        render={(_i, r) =>
          r > 0.62 ? <Milestone scale={1.1} /> : <Bush scale={0.7 + r} />
        }
      />
      {/* power poles marching along the far shoulder */}
      <ScrollRow
        moving={moving}
        z={-7.4}
        count={10}
        spacing={24}
        seed={5}
        render={(_i, r) => <Pole scale={0.9 + r * 0.25} />}
      />
      <ScrollRow
        moving={moving}
        z={-7.6}
        count={12}
        spacing={19}
        seed={17}
        render={(_i, r) =>
          r > 0.8 ? <Teahouse scale={0.85 + r * 0.25} /> : <Bush scale={0.8 + r} />
        }
      />
      {/* a treeline where the fields give out */}
      <ScrollRow
        moving={moving}
        z={-33}
        count={12}
        spacing={17}
        seed={9}
        render={(_i, r) => <PineTree scale={1.1 + r} />}
      />
      <ScrollRow
        moving={moving}
        z={74}
        count={10}
        spacing={26}
        seed={23}
        render={(_i, r) => <PineTree scale={1.6 + r * 0.8} />}
      />
    </group>
  )
}

/* ------------------------------------------------------------------ *
 * Scene
 * ------------------------------------------------------------------ */

/** Flags the window once enough frames have drawn, so the still renderer knows
 *  the scene is actually on screen rather than a blank canvas. */
function ReadySignal() {
  const frames = useRef(0)
  useFrame(() => {
    frames.current += 1
    if (frames.current === 40) {
      ;(window as unknown as { __busReady?: boolean }).__busReady = true
    }
  })
  return null
}

/* ------------------------------------------------------------------ *
 * The camera. No views to pick from: you scroll in towards the bus, and
 * when you get close enough to be leaning on it you carry on through and
 * end up standing in the aisle. Scroll back out and you're on the verge
 * again. The bodywork dissolving (see Cutaway) is what makes the way in
 * legible rather than a camera shoved through a wall.
 * ------------------------------------------------------------------ */

/** Where you end up once you're aboard, and how far you can move about. */
const ABOARD = {
  pos: new THREE.Vector3(-2.4, 2.92, 0),
  target: new THREE.Vector3(0.6, 2.76, 0),
  fov: 50,
  min: 1.2,
  max: 4.6,
  leaveAt: 4.4, // scrolled back out this far and you step off
  swing: 0.24, // how far round you can look before you'd be in a seat
}

/** Out on the verge. Close in this far and you're getting on. */
const VERGE = { min: 6.2, boardAt: 6.6, max: 46 }

const BOARDING = 1.4 // seconds, in or out

type OrbitControlsImpl = {
  target: THREE.Vector3
  enabled: boolean
  minDistance: number
  maxDistance: number
  minPolarAngle: number
  maxPolarAngle: number
  minAzimuthAngle: number
  maxAzimuthAngle: number
  autoRotate: boolean
  rotateSpeed: number
}

function CameraRig({
  preset,
  orbit,
  onAboard,
}: {
  preset: CamPreset
  orbit: boolean
  onAboard?: (aboard: boolean) => void
}) {
  const opening = useMemo(
    () => ({
      pos: new THREE.Vector3(...preset.pos),
      target: new THREE.Vector3(...preset.target),
      fov: preset.fov ?? 30,
      /* ?cam=cabin|aisle|deck is how the interior stills are shot: those
         hold their exact framing instead of joining the boarding dance. */
      held: preset.inside === true,
    }),
    [preset]
  )

  const rig = useRef({
    placed: false,
    aboard: false,
    t: 1,
    from: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    fromFov: 30,
    to: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
    toFov: 30,
  })

  useFrame(({ camera, controls }, dt) => {
    const cam = camera as THREE.PerspectiveCamera
    const orbitControls = controls as OrbitControlsImpl | null
    const r = rig.current
    if (!orbitControls) return

    if (!r.placed) {
      r.placed = true
      r.aboard = opening.held
      cam.position.copy(opening.pos)
      orbitControls.target.copy(opening.target)
      cam.fov = opening.fov
      cam.updateProjectionMatrix()
      if (r.aboard) onAboard?.(true)
    }

    /* A still holds its framing: old limits, no boarding. */
    if (opening.held) {
      const reach = opening.pos.distanceTo(opening.target)
      orbitControls.minDistance = 0.3
      orbitControls.maxDistance = reach + 2.4
      orbitControls.minPolarAngle = 0.75
      orbitControls.maxPolarAngle = 1.95
      orbitControls.autoRotate = false
      return
    }

    const board = (
      to: THREE.Vector3,
      toTarget: THREE.Vector3,
      fov: number,
      aboard: boolean
    ) => {
      r.from.copy(cam.position)
      r.fromTarget.copy(orbitControls.target)
      r.fromFov = cam.fov
      r.to.copy(to)
      r.toTarget.copy(toTarget)
      r.toFov = fov
      r.t = 0
      r.aboard = aboard
      orbitControls.enabled = false
      onAboard?.(aboard)
    }

    if (r.t >= 1) {
      const reach = cam.position.distanceTo(orbitControls.target)
      if (!r.aboard && reach < VERGE.boardAt) {
        board(ABOARD.pos, ABOARD.target, ABOARD.fov, true)
      } else if (r.aboard && reach > ABOARD.leaveAt) {
        board(opening.pos, opening.target, opening.fov, false)
      }
    }

    if (r.t < 1) {
      r.t = Math.min(1, r.t + dt / BOARDING)
      // eased both ends, so it pulls away and settles rather than snapping
      const e = r.t < 0.5 ? 4 * r.t ** 3 : 1 - (-2 * r.t + 2) ** 3 / 2
      cam.position.lerpVectors(r.from, r.to, e)
      orbitControls.target.lerpVectors(r.fromTarget, r.toTarget, e)
      cam.fov = r.fromFov + (r.toFov - r.fromFov) * e
      cam.updateProjectionMatrix()
      if (r.t >= 1) orbitControls.enabled = true
    }

    /* How much freedom you get depends on where you are: out on the verge
       you can swing right over the roof, aboard you can only look about
       from where you're standing without ending up inside a seat. */
    if (r.aboard) {
      const facing = Math.atan2(
        ABOARD.pos.x - ABOARD.target.x,
        ABOARD.pos.z - ABOARD.target.z
      )
      orbitControls.minDistance = ABOARD.min
      orbitControls.maxDistance = ABOARD.max
      orbitControls.minPolarAngle = 1.3
      orbitControls.maxPolarAngle = 1.82
      orbitControls.minAzimuthAngle = facing - ABOARD.swing
      orbitControls.maxAzimuthAngle = facing + ABOARD.swing
      orbitControls.rotateSpeed = 0.4
      orbitControls.autoRotate = false
    } else {
      orbitControls.minDistance = VERGE.min
      orbitControls.maxDistance = VERGE.max
      orbitControls.minPolarAngle = 0.26
      orbitControls.maxPolarAngle = Math.PI / 2.12
      orbitControls.minAzimuthAngle = -Infinity
      orbitControls.maxAzimuthAngle = Infinity
      orbitControls.rotateSpeed = 1
      orbitControls.autoRotate = orbit && r.t >= 1
    }

    const near = r.aboard || r.t < 1 ? 0.03 : 0.12
    if (cam.near !== near) {
      cam.near = near
      cam.updateProjectionMatrix()
    }
  })

  return null
}

function Stage({
  moving,
  orbit,
  deck,
  preset,
  onAboard,
}: {
  moving: boolean
  orbit: boolean
  deck: DeckControls
  preset: CamPreset
  onAboard?: (aboard: boolean) => void
}) {
  return (
    <>
      <ReadySignal />
      <ValleyEnvironment />
      <color attach="background" args={["#f2d4a6"]} />
      <fog attach="fog" args={["#efc491", 65, 480]} />

      <Sky
        distance={450000}
        sunPosition={[80, 15, 30]}
        turbidity={9}
        rayleigh={2.6}
        mieCoefficient={0.02}
        mieDirectionalG={0.92}
      />

      <hemisphereLight args={["#ffdfae", "#55603a", 1.0]} />
      <ambientLight intensity={0.45} color="#ffe8c6" />
      {/* low sun on the camera side, so the painted flank catches the light */}
      <directionalLight
        position={[30, 17, 28]}
        intensity={2.8}
        color="#ffd8a6"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-bias={-0.0006}
      />
      {/* cool bounce off the hillside behind */}
      <directionalLight
        position={[-28, 14, -24]}
        intensity={0.55}
        color="#a8c4ff"
      />

      <Bus moving={moving} deck={deck} />
      <Road moving={moving} />
      <PaddyField moving={moving} />
      <Roadside moving={moving} />
      <Hills />

      <ContactShadows
        position={[0, 0.03, 0]}
        scale={30}
        opacity={0.55}
        blur={2.4}
        far={5}
        resolution={1024}
        color="#3a2a14"
      />

      {/* late-afternoon dust in the light */}
      <Sparkles
        count={110}
        scale={[26, 9, 16]}
        position={[0, 3.5, 0]}
        size={2.6}
        speed={0.3}
        opacity={0.5}
        color="#ffeec2"
      />

      {/* The rig owns the target and the limits — handing OrbitControls
          either as a prop would snap them back every render. */}
      <CameraRig preset={preset} orbit={orbit} onAboard={onAboard} />
      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        /* close enough to stand in the aisle, far enough to see the valley */
        minDistance={0.45}
        maxDistance={46}
        autoRotateSpeed={0.4}
      />
    </>
  )
}

export type CamPreset = {
  pos: [number, number, number]
  target: [number, number, number]
  /** Riding in the cabin rather than watching from the verge. */
  inside?: boolean
  fov?: number
}

/** Camera angles worth looking at — also used to render the stills in
 *  public/renders, and by ?cam= on the live scene. */
export const CAM_PRESETS: Record<string, CamPreset> = {
  hero: { pos: [14.5, 5.2, 13.5], target: [0, 2.2, 0] },
  side: { pos: [1, 3.6, 18.5], target: [0, 2.2, 0] },
  front: { pos: [16.5, 4.4, 5.5], target: [0, 2.2, 0] },
  rear: { pos: [-15, 5, -12], target: [0, 2.2, 0] },
  high: { pos: [11, 13.5, 13], target: [0, 2.2, 0] },
  cabin: { ...CABIN_VIEWS.cabin, inside: true, fov: 46 },
  deck: { ...CABIN_VIEWS.deck, inside: true, fov: 34 },
  aisle: { ...CABIN_VIEWS.aisle, inside: true, fov: 52 },
}

export const INSIDE_CAMS = Object.keys(CAM_PRESETS).filter(
  (k) => CAM_PRESETS[k].inside
)

export default function BusScene({
  moving,
  orbit,
  deck,
  cam = "hero",
  onAboard,
}: {
  moving: boolean
  orbit: boolean
  deck: DeckControls
  cam?: string
  /** Fires as the camera crosses into the bus, and again on the way out. */
  onAboard?: (aboard: boolean) => void
}) {
  const preset = CAM_PRESETS[cam] ?? CAM_PRESETS.hero
  /* Where the camera is *made*. Only the opening view: from then on the rig
     flies it, and re-applying these would yank it mid-flight. */
  const [start] = useState(() => ({
    position: preset.pos,
    fov: preset.fov ?? 30,
    near: preset.inside ? 0.02 : 0.1,
    far: 1400,
  }))

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true }}
      camera={start}
      /* The valley is there for the chrome to reflect, not to light the
         scene — the sun and the sky already do that. */
      scene={{ environmentIntensity: 0.35 }}
    >
      <Stage
        moving={moving}
        orbit={orbit}
        deck={deck}
        preset={preset}
        onAboard={onAboard}
      />
    </Canvas>
  )
}

"use client"

import { useEffect, useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"

import { PAINT, rand } from "@/components/bus/paint"

/* ------------------------------------------------------------------ *
 * The hill side of the road
 *
 * On the stretches where the valley closes in, the road is a shelf cut
 * into the hillside: rock on one flank, a drop and the river on the
 * other, and every few hundred metres a fall coming straight over the
 * cut and across the tarmac. None of it is fenced. What passes for a
 * barrier is a line of whitewashed stone blocks on the outside edge.
 * ------------------------------------------------------------------ */

/** Vertical streaks of falling water, scrolled down the sheet. */
function useFallTexture() {
  const tex = useMemo(() => {
    const w = 64
    const h = 256
    const canvas = document.createElement("canvas")
    canvas.width = w
    canvas.height = h
    const c = canvas.getContext("2d")!
    c.fillStyle = "rgba(255,255,255,0.16)"
    c.fillRect(0, 0, w, h)
    // ropes of water, each broken up down its length
    for (let i = 0; i < 26; i++) {
      const x = rand(i * 3.7) * w
      const width = 1 + rand(i * 5.3) * 4
      c.fillStyle = `rgba(255,255,255,${0.3 + rand(i * 9.1) * 0.6})`
      let y = rand(i * 2.9) * h
      while (y < h * 2) {
        const len = 20 + rand(i + y) * 90
        c.fillRect(x, y % h, width, Math.min(len, h - (y % h)))
        y += len + 10 + rand(i * 1.7 + y) * 60
      }
    }
    const t = new THREE.CanvasTexture(canvas)
    t.wrapS = THREE.RepeatWrapping
    t.wrapT = THREE.RepeatWrapping
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  useEffect(() => () => tex.dispose(), [tex])
  return tex
}

/**
 * A fall coming over the cut. Two sheets and a haze of spray — enough
 * that it reads as water without costing a particle system.
 */
export function Waterfall({
  height = 9,
  width = 1.6,
  seed = 0,
}: {
  height?: number
  width?: number
  seed?: number
}) {
  const tex = useFallTexture()
  const drift = useRef(0)

  useFrame((_, dt) => {
    drift.current = (drift.current + dt * 1.6) % 1
    tex.offset.y = -drift.current
  })

  const sheets = [
    { w: width, z: 0, o: 0.85, tilt: 0.02 },
    { w: width * 0.6, z: 0.35, o: 0.55, tilt: -0.05 },
  ]

  return (
    <group>
      {/* where it comes over the lip and loses its shape */}
      <mesh position={[0, height - 0.2, 0.12]} scale={[1, 0.34, 0.6]}>
        <sphereGeometry args={[width * 0.42, 10, 8]} />
        <meshStandardMaterial
          color="#eef6f8"
          roughness={0.4}
          transparent
          opacity={0.5}
          depthWrite={false}
        />
      </mesh>

      {sheets.map((s, i) => (
        <mesh key={i} position={[0, height / 2, s.z]} rotation={[0, 0, s.tilt]}>
          <planeGeometry args={[s.w, height]} />
          <meshStandardMaterial
            map={tex}
            color="#dfeef2"
            emissive="#9fc3cc"
            emissiveIntensity={0.25}
            roughness={0.25}
            metalness={0.1}
            transparent
            opacity={s.o}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* spray where it lands, and the wet ground it lands on */}
      {Array.from({ length: 5 }, (_, i) => {
        const r = rand(seed + i * 4.1)
        return (
          <mesh
            key={i}
            position={[(r - 0.5) * width * 1.6, 0.3 + r * 0.9, 0.2 + r * 0.5]}
            scale={[1, 0.7, 1]}
          >
            <sphereGeometry args={[0.45 + r * 0.5, 8, 6]} />
            <meshStandardMaterial
              color="#f2f8fa"
              roughness={0.9}
              transparent
              opacity={0.24}
              depthWrite={false}
            />
          </mesh>
        )
      })}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0.6]}>
        <circleGeometry args={[width * 1.1, 14]} />
        <meshStandardMaterial
          color="#5d6c6b"
          roughness={0.15}
          metalness={0.2}
          transparent
          opacity={0.75}
        />
      </mesh>
    </group>
  )
}

/**
 * The cut itself: rock stacked up off the shoulder, wet at the bottom,
 * green wherever anything could get a root in. The fall comes over it
 * and runs across the road into a stone drain.
 */
export function RockCut({
  seed = 0,
  scale = 1,
}: {
  seed?: number
  scale?: number
}) {
  const r0 = rand(seed * 1.3)
  const h = 6.5 + r0 * 5

  return (
    <group scale={scale}>
      {/* the apron of scree the cut sheds onto the verge */}
      <mesh position={[0, 0.16, -3.4]} receiveShadow>
        <boxGeometry args={[24, 0.32, 9]} />
        <meshStandardMaterial color="#6f6656" roughness={1} />
      </mesh>

      {/* the face, broken into slabs so it never reads as one wall.
          Cones rather than boxes: a blasted cut is all diagonals, and a
          row of upright boxes reads as masonry from every angle. */}
      {Array.from({ length: 9 }, (_, i) => {
        const r = rand(seed + i * 6.1)
        const r2 = rand(seed + i * 2.7)
        /* the middle of the cut stands highest — the fall comes over
           there, and it has to have rock behind it all the way up */
        const bh = h * (0.5 + r * 0.9) * (i >= 3 && i <= 5 ? 1.3 : 1)
        return (
          <mesh
            key={i}
            position={[
              -9 + i * 2.3 + (r - 0.5) * 1.4,
              bh * 0.42,
              -4.4 - r2 * 2.4,
            ]}
            rotation={[(r2 - 0.5) * 0.3, r * 6.28, (r - 0.5) * 0.34]}
            castShadow
            receiveShadow
          >
            <coneGeometry args={[2.2 + r * 1.6, bh, 5 + Math.round(r2 * 2)]} />
            <meshStandardMaterial
              color={
                i % 3 === 0 ? "#6a5f52" : i % 3 === 1 ? "#7b7062" : "#5f574c"
              }
              roughness={1}
              flatShading
            />
          </mesh>
        )
      })}

      {/* boulders that came down with it, sat at the foot of the cut */}
      {Array.from({ length: 6 }, (_, i) => {
        const r = rand(seed + i * 9.7)
        return (
          <mesh
            key={i}
            position={[
              -8 + i * 3.2 + (r - 0.5) * 2,
              0.3 + r * 0.5,
              -1.4 - r * 1.6,
            ]}
            rotation={[r * 2, r * 5, r * 1.4]}
            castShadow
          >
            <dodecahedronGeometry args={[0.5 + r * 1.1, 0]} />
            <meshStandardMaterial color="#7c7365" roughness={1} flatShading />
          </mesh>
        )
      })}

      {/* what grows on a wet rock face: moss, ferns, whatever holds */}
      {Array.from({ length: 12 }, (_, i) => {
        const r = rand(seed + i * 8.3)
        const r2 = rand(seed + i * 3.9)
        return (
          <mesh
            key={i}
            /* kept against the face — a clump hanging in mid-air reads
               as a bug from every angle */
            position={[
              -8.5 + i * 1.6 + (r - 0.5) * 1.2,
              0.6 + r2 * (h * (0.55 + rand(seed + (i % 7) * 6.1) * 0.75) - 1.4),
              -2.4 - r * 0.9,
            ]}
            scale={[1, 0.6, 0.7]}
          >
            <sphereGeometry args={[0.5 + r * 0.7, 7, 5]} />
            <meshStandardMaterial
              color={r > 0.5 ? "#3c6f31" : "#2f5c2c"}
              roughness={1}
              flatShading
            />
          </mesh>
        )
      })}

      {/* the fall, and the wet black stripe it leaves across the tarmac */}
      <group position={[(r0 - 0.5) * 3, 0, -1.9]}>
        <Waterfall height={h * 0.78} width={2.2 + r0 * 1.6} seed={seed} />
      </group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[(r0 - 0.5) * 3, 0.028, 5]}
      >
        <planeGeometry args={[3.4 + r0 * 2, 15]} />
        <meshStandardMaterial
          color="#22262a"
          roughness={0.2}
          metalness={0.15}
          transparent
          opacity={0.55}
        />
      </mesh>
      {/* the stone drain it all disappears into */}
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[(r0 - 0.5) * 3 + s * 1.9, 0.22, -0.6]}
          castShadow
        >
          <boxGeometry args={[0.6, 0.44, 1.6]} />
          <meshStandardMaterial color="#8d8578" roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

/** The whitewashed blocks that stand in for a barrier on the drop side. */
export function Parapet({ seed = 0 }: { seed?: number }) {
  return (
    <group>
      {Array.from({ length: 6 }, (_, i) => {
        const r = rand(seed + i * 5.9)
        return (
          <group key={i} position={[i * 2.4 - 6, 0, 0]}>
            <mesh
              position={[0, 0.34, 0]}
              rotation={[0, (r - 0.5) * 0.2, 0]}
              castShadow
            >
              <boxGeometry args={[0.62, 0.68, 0.36]} />
              <meshStandardMaterial color="#ded5c2" roughness={1} />
            </mesh>
            {/* the red band painted round every one of them */}
            <mesh position={[0, 0.14, 0]} rotation={[0, (r - 0.5) * 0.2, 0]}>
              <boxGeometry args={[0.64, 0.2, 0.38]} />
              <meshStandardMaterial color={PAINT.red} roughness={0.9} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

/**
 * The far wall of the valley: forested, far too steep to farm, with a
 * thread of white down it wherever a stream comes off the top.
 */
export function GorgeWall({ z = -58 }: { z?: number }) {
  const ridges = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const r = rand(i * 5.7 + 3)
        const r2 = rand(i * 2.9 + 8)
        return {
          x: -260 + i * 40 + (r - 0.5) * 22,
          z: z - r2 * 26,
          s: 26 + r * 18,
          h: 44 + r2 * 46,
          c: r > 0.5 ? "#2f5330" : "#28472c",
          fall: r2 > 0.62,
        }
      }),
    [z]
  )

  return (
    <group>
      {ridges.map((g, i) => (
        <group key={i} position={[g.x, -3, g.z]}>
          <mesh>
            <coneGeometry args={[g.s, g.h, 6]} />
            <meshStandardMaterial color={g.c} roughness={1} flatShading />
          </mesh>
          {/* A stream coming off it, seen from far enough away to be a
              line. It has to hang on the face rather than in front of
              it: the cone's surface at 0.45 of the base radius sits just
              above the middle, so the fall starts there and drops. */}
          {g.fall && (
            <mesh
              position={[g.s * 0.1, -g.h * 0.13, g.s * 0.45]}
              rotation={[0.12, 0, 0.05]}
            >
              <planeGeometry args={[1.2, g.h * 0.34]} />
              <meshStandardMaterial
                color="#e6f0f2"
                emissive="#b9d6dc"
                emissiveIntensity={0.25}
                roughness={0.4}
                transparent
                opacity={0.72}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}
        </group>
      ))}
    </group>
  )
}

/** The river the road is always above, and the boulders it left behind. */
export function River({ z = 108 }: { z?: number }) {
  const rocks = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => {
        const r = rand(i * 7.3 + 5)
        const r2 = rand(i * 3.1 + 19)
        return {
          x: -300 + i * 15 + (r - 0.5) * 12,
          z: z + (r2 - 0.5) * 26,
          s: 1.4 + r * 3.4,
        }
      }),
    [z]
  )

  return (
    <group>
      {/* the gravel bar either side of the water */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.04, z]}
        receiveShadow
      >
        <planeGeometry args={[620, 44]} />
        <meshStandardMaterial color="#9a9689" roughness={1} />
      </mesh>
      {/* glacier melt, which never looks like any other water */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, z]}>
        <planeGeometry args={[620, 22]} />
        <meshStandardMaterial
          color="#7fa9ad"
          roughness={0.12}
          metalness={0.35}
          envMapIntensity={1.5}
        />
      </mesh>
      {/* the white where it breaks over the bed */}
      {Array.from({ length: 22 }, (_, i) => {
        const r = rand(i * 4.7 + 2)
        return (
          <mesh
            key={i}
            rotation={[-Math.PI / 2, 0, r * 0.6]}
            position={[-280 + i * 26 + r * 12, 0.09, z + (r - 0.5) * 16]}
          >
            <planeGeometry args={[6 + r * 8, 1.6 + r * 2]} />
            <meshStandardMaterial
              color="#eef5f6"
              roughness={0.6}
              transparent
              opacity={0.65}
            />
          </mesh>
        )
      })}
      {rocks.map((b, i) => (
        <mesh
          key={i}
          position={[b.x, b.s * 0.28, b.z]}
          scale={[1, 0.6, 0.85]}
          castShadow
        >
          <dodecahedronGeometry args={[b.s, 0]} />
          <meshStandardMaterial
            color={i % 3 ? "#8b877c" : "#75726a"}
            roughness={1}
            flatShading
          />
        </mesh>
      ))}
    </group>
  )
}

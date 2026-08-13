"use client"

import { useLayoutEffect, useRef } from "react"
import * as THREE from "three"

import { PAINT, rand } from "@/components/bus/paint"
import { ScrollRow } from "@/components/bus/scroll-row"

/* ------------------------------------------------------------------ *
 * The paddy the road runs through. Flooded plots either side, mud
 * bunds between them, rice standing in rows, and the people and birds
 * that are always somewhere out in it.
 *
 * The water sheets don't move — water looks the same wherever you are
 * on it — so only the bunds, the rice and the props scroll past.
 * ------------------------------------------------------------------ */

/** Where the fields start and end on each flank of the road. */
const FIELD = {
  valley: { near: 8.4, far: 88 }, // +Z, the open side
  hill: { near: -9.2, far: -74 }, // -Z, up towards the terraces
}

function Water({
  near,
  far,
  tint,
}: {
  near: number
  far: number
  tint: string
}) {
  const depth = Math.abs(far - near)
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.02, (near + far) / 2]}
      receiveShadow
    >
      <planeGeometry args={[620, depth]} />
      <meshStandardMaterial
        color={tint}
        roughness={0.07}
        metalness={0.25}
        envMapIntensity={1.4}
      />
    </mesh>
  )
}

/** A clump of rice seedlings, drawn as one instanced mesh per patch. */
function RicePatch({
  seed,
  width,
  depth,
  count = 150,
  color,
  height = 0.5,
}: {
  seed: number
  width: number
  depth: number
  count?: number
  color: string
  height?: number
}) {
  const mesh = useRef<THREE.InstancedMesh>(null!)

  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const pos = new THREE.Vector3()
    const rot = new THREE.Quaternion()
    const scale = new THREE.Vector3()
    /* Transplanted rice stands in rows, near enough. */
    const cols = Math.max(2, Math.round(Math.sqrt((count * width) / depth)))
    const rows = Math.ceil(count / cols)
    for (let i = 0; i < count; i++) {
      const cx = i % cols
      const cz = Math.floor(i / cols)
      const r1 = rand(i * 1.7 + seed)
      const r2 = rand(i * 4.3 + seed * 2)
      pos.set(
        -width / 2 + ((cx + 0.5) / cols) * width + (r1 - 0.5) * 0.5,
        0,
        -depth / 2 + ((cz + 0.5) / rows) * depth + (r2 - 0.5) * 0.5
      )
      rot.setFromEuler(new THREE.Euler((r1 - 0.5) * 0.25, r2 * 6.28, 0))
      const s = 0.7 + r2 * 0.7
      scale.set(s, s * (0.8 + r1 * 0.5), s)
      pos.y = (height * scale.y) / 2
      m.compose(pos, rot, scale)
      mesh.current.setMatrixAt(i, m)
    }
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [count, width, depth, seed, height])

  return (
    <instancedMesh ref={mesh} args={[null!, null!, count]}>
      <coneGeometry args={[0.16, height, 5]} />
      <meshStandardMaterial color={color} roughness={0.9} flatShading />
    </instancedMesh>
  )
}

/** The mud ridge between two plots — walked on, planted right up to. */
function Bund({ length, z }: { length: number; z: number }) {
  return (
    <group position={[0, 0, z]}>
      <mesh position={[0, 0.09, 0]} receiveShadow>
        <boxGeometry args={[length, 0.18, 0.44]} />
        <meshStandardMaterial color="#7d6a4c" roughness={1} />
      </mesh>
      {/* the grass that grows along the top of every bund */}
      <mesh position={[0, 0.19, 0]}>
        <boxGeometry args={[length, 0.04, 0.38]} />
        <meshStandardMaterial color="#6d7d3f" roughness={1} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ *
 * What's out in the fields
 * ------------------------------------------------------------------ */

/** Bent double, planting — which is how you mostly see people out there. */
function Planter({ shirt, flip = 1 }: { shirt: string; flip?: number }) {
  return (
    <group rotation={[0, flip > 0 ? 0 : Math.PI, 0]}>
      {/* legs, sunk in the water */}
      {[0.09, -0.09].map((z) => (
        <mesh key={z} position={[0, 0.24, z]}>
          <cylinderGeometry args={[0.055, 0.05, 0.5, 6]} />
          <meshStandardMaterial color="#6d5138" roughness={0.9} />
        </mesh>
      ))}
      {/* folded at the waist */}
      <mesh position={[0.12, 0.56, 0]} rotation={[0, 0, 1.15]}>
        <capsuleGeometry args={[0.13, 0.34, 4, 10]} />
        <meshStandardMaterial color={shirt} roughness={0.9} />
      </mesh>
      <mesh position={[0.34, 0.4, 0]}>
        <sphereGeometry args={[0.1, 12, 10]} />
        <meshStandardMaterial color="#7d5a3c" roughness={0.8} />
      </mesh>
      {/* the shawl over the head against the sun */}
      <mesh position={[0.33, 0.45, 0]} rotation={[0, 0, -0.3]}>
        <sphereGeometry args={[0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI / 1.7]} />
        <meshStandardMaterial
          color="#e0524f"
          roughness={0.95}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* arms into the mud */}
      <mesh position={[0.3, 0.2, 0.08]} rotation={[0, 0, 0.5]}>
        <capsuleGeometry args={[0.035, 0.26, 3, 6]} />
        <meshStandardMaterial color="#7d5a3c" roughness={0.9} />
      </mesh>
    </group>
  )
}

function Egret({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 0.34, 0]} rotation={[0, 0, 0.3]}>
        <capsuleGeometry args={[0.075, 0.2, 4, 10]} />
        <meshStandardMaterial color="#fbfaf5" roughness={0.7} />
      </mesh>
      <mesh position={[0.1, 0.52, 0]} rotation={[0, 0, -0.45]}>
        <cylinderGeometry args={[0.018, 0.026, 0.22, 6]} />
        <meshStandardMaterial color="#fbfaf5" roughness={0.7} />
      </mesh>
      <mesh position={[0.16, 0.6, 0]}>
        <sphereGeometry args={[0.042, 10, 8]} />
        <meshStandardMaterial color="#fbfaf5" roughness={0.7} />
      </mesh>
      <mesh position={[0.22, 0.59, 0]} rotation={[0, 0, -1.35]}>
        <coneGeometry args={[0.016, 0.09, 6]} />
        <meshStandardMaterial color="#e8b93c" roughness={0.6} />
      </mesh>
      {[0.03, -0.03].map((z) => (
        <mesh key={z} position={[-0.02, 0.13, z]}>
          <cylinderGeometry args={[0.009, 0.009, 0.26, 5]} />
          <meshStandardMaterial color="#2c2a26" roughness={0.8} />
        </mesh>
      ))}
    </group>
  )
}

function Buffalo() {
  return (
    <group>
      <mesh position={[0, 0.72, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.42, 0.95, 6, 12]} />
        <meshStandardMaterial color="#3a3a3e" roughness={0.9} />
      </mesh>
      <mesh position={[0.8, 0.78, 0]}>
        <sphereGeometry args={[0.26, 12, 10]} />
        <meshStandardMaterial color="#33333a" roughness={0.9} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh
          key={s}
          position={[0.86, 0.98, s * 0.2]}
          rotation={[s * 0.7, 0, 0.4]}
        >
          <torusGeometry args={[0.16, 0.03, 6, 12, Math.PI * 1.1]} />
          <meshStandardMaterial color="#8d8478" roughness={0.7} />
        </mesh>
      ))}
      {[
        [0.45, 0.3],
        [0.45, -0.3],
        [-0.45, 0.3],
        [-0.45, -0.3],
      ].map(([x, z]) => (
        <mesh key={`${x}-${z}`} position={[x, 0.3, z]}>
          <cylinderGeometry args={[0.08, 0.07, 0.6, 6]} />
          <meshStandardMaterial color="#33333a" roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

/** Straw stacked round a pole, left to dry after the last harvest. */
function Haystack({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 1.0, 0]} castShadow>
        <coneGeometry args={[0.95, 2.0, 9]} />
        <meshStandardMaterial color={PAINT.straw} roughness={1} flatShading />
      </mesh>
      <mesh position={[0, 2.15, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.4, 6]} />
        <meshStandardMaterial color="#7a6742" roughness={1} />
      </mesh>
    </group>
  )
}

/** A mud house with a thatch roof, the kind at the edge of the plots. */
function FieldHut({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.0, 2.0, 2.4]} />
        <meshStandardMaterial color="#c08b5a" roughness={1} />
      </mesh>
      {/* the ochre band every mud house has round the bottom */}
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[3.04, 0.6, 2.44]} />
        <meshStandardMaterial color="#8d4a26" roughness={1} />
      </mesh>
      <mesh position={[0, 2.5, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[2.5, 1.2, 4]} />
        <meshStandardMaterial color="#a8894e" roughness={1} flatShading />
      </mesh>
      <mesh position={[0, 0.75, 1.22]}>
        <planeGeometry args={[0.7, 1.4]} />
        <meshStandardMaterial color="#4a3524" roughness={0.9} />
      </mesh>
    </group>
  )
}

function BananaClump({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.18, 1.8, 8]} />
        <meshStandardMaterial color="#6b7a45" roughness={0.9} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.5, 1.95, Math.sin(a) * 0.5]}
            rotation={[0.5 * Math.sin(a), -a, 0.6]}
          >
            <planeGeometry args={[1.5, 0.5]} />
            <meshStandardMaterial
              color={i % 2 ? "#2f7a35" : "#37913c"}
              side={THREE.DoubleSide}
              roughness={0.85}
            />
          </mesh>
        )
      })}
    </group>
  )
}

/* ------------------------------------------------------------------ *
 * The fields
 * ------------------------------------------------------------------ */

function Side({
  moving,
  near,
  far,
  seed,
  tint,
}: {
  moving: boolean
  near: number
  far: number
  seed: number
  tint: string
}) {
  const dir = Math.sign(far - near)
  const depth = Math.abs(far - near)
  /* Three bands of plots: the one you look straight down into, then two
     receding into the haze. */
  const bands = [
    { z: near + dir * depth * 0.09, d: depth * 0.16, color: PAINT.paddy },
    { z: near + dir * depth * 0.3, d: depth * 0.24, color: PAINT.paddyDeep },
    { z: near + dir * depth * 0.62, d: depth * 0.36, color: "#8fae44" },
  ]

  return (
    <group>
      <Water near={near} far={far} tint={tint} />

      {/* the mud bank where the shoulder drops into the water */}
      <mesh position={[0, 0.1, near - dir * 0.3]}>
        <boxGeometry args={[620, 0.24, 0.7]} />
        <meshStandardMaterial color={PAINT.dirt} roughness={1} />
      </mesh>

      {/* bunds running with the road, between the bands */}
      {bands.map((b) => (
        <Bund key={b.z} length={620} z={b.z + dir * (b.d / 2 + 0.4)} />
      ))}

      {/* bunds crossing the fields — these are what tell you you're moving */}
      <ScrollRow
        moving={moving}
        z={0}
        count={14}
        spacing={17}
        seed={seed}
        render={() => (
          <mesh position={[0, 0.09, (near + far) / 2]} receiveShadow>
            <boxGeometry args={[0.4, 0.18, depth * 0.75]} />
            <meshStandardMaterial color="#7d6a4c" roughness={1} />
          </mesh>
        )}
      />

      {/* rice, in patches that wrap round with everything else */}
      {bands.map((b, bi) => (
        <ScrollRow
          key={b.z}
          moving={moving}
          z={b.z}
          count={9}
          spacing={17}
          seed={seed + bi * 13}
          render={(i) => (
            <RicePatch
              seed={seed + bi * 31 + i * 7}
              width={16}
              depth={b.d}
              count={bi === 0 ? 170 : 130}
              height={bi === 0 ? 0.55 : 0.75}
              color={b.color}
            />
          )}
        />
      ))}

      {/* people, birds, and what's left of the last harvest */}
      <ScrollRow
        moving={moving}
        z={near + dir * depth * 0.1}
        count={7}
        spacing={31}
        seed={seed + 61}
        render={(i, r) => (
          <group position={[0, 0, dir * (r - 0.5) * depth * 0.14]}>
            {i % 3 === 0 ? (
              <Egret scale={0.9 + r * 0.4} />
            ) : (
              <group>
                <Planter
                  shirt={["#c9424f", "#2f5f9c", "#d98b2b"][i % 3]}
                  flip={r > 0.5 ? 1 : -1}
                />
                <group position={[1.3 + r, 0, 0.9]}>
                  <Planter shirt="#7a3d84" flip={r > 0.5 ? 1 : -1} />
                </group>
              </group>
            )}
          </group>
        )}
      />
      <ScrollRow
        moving={moving}
        z={near + dir * depth * 0.34}
        count={6}
        spacing={44}
        seed={seed + 97}
        render={(i, r) =>
          i % 3 === 0 ? (
            <Buffalo />
          ) : i % 3 === 1 ? (
            <Haystack scale={0.8 + r * 0.5} />
          ) : (
            <Egret scale={1.1} />
          )
        }
      />
      <ScrollRow
        moving={moving}
        z={near + dir * depth * 0.66}
        count={6}
        spacing={52}
        seed={seed + 131}
        render={(i, r) =>
          i % 2 === 0 ? (
            <FieldHut scale={0.9 + r * 0.4} />
          ) : (
            <BananaClump scale={1.0 + r * 0.5} />
          )
        }
      />
    </group>
  )
}

export function PaddyField({ moving }: { moving: boolean }) {
  return (
    <group>
      <Side
        moving={moving}
        near={FIELD.valley.near}
        far={FIELD.valley.far}
        seed={3}
        tint="#b3cbbd"
      />
      <Side
        moving={moving}
        near={FIELD.hill.near}
        far={FIELD.hill.far}
        seed={41}
        tint="#a2bcb0"
      />
    </group>
  )
}

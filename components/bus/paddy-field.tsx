"use client"

import { useLayoutEffect, useRef } from "react"
import * as THREE from "three"

import { Doko, PlantingLine, Villager } from "@/components/bus/folk"
import { DRESS, PAINT, rand } from "@/components/bus/paint"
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
        envMapIntensity={1.0}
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

/** Coconut palms, which is what stands over every village down here. */
export function CoconutPalm({
  scale = 1,
  seed = 0,
}: {
  scale?: number
  seed?: number
}) {
  const lean = (rand(seed * 3.7) - 0.5) * 0.3
  const h = 7.2
  return (
    <group scale={scale} rotation={[0, rand(seed) * 6.28, 0]}>
      {/* nothing about a coconut palm is upright — the whole tree leans */}
      <group rotation={[0, 0, lean]}>
        <mesh position={[0, h / 2, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.28, h, 8]} />
          <meshStandardMaterial color="#93805f" roughness={1} flatShading />
        </mesh>
        {/* the scars left where old fronds dropped off */}
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[0, 1.2 + i * 0.95, 0]}>
            <cylinderGeometry args={[0.17, 0.19, 0.09, 8]} />
            <meshStandardMaterial color="#7d6a4c" roughness={1} flatShading />
          </mesh>
        ))}

        <group position={[0, h, 0]}>
          {/* the boot the fronds all come out of */}
          <mesh castShadow>
            <sphereGeometry args={[0.32, 8, 6]} />
            <meshStandardMaterial color="#7c7a49" roughness={1} flatShading />
          </mesh>
          {/* the crown: fronds out and then down under their own weight.
              Each one a flattened cone — a blade you can still read when
              you're under the tree looking up at it edge-on. */}
          {Array.from({ length: 13 }, (_, i) => {
            const a = (i / 13) * Math.PI * 2 + rand(seed + i) * 0.3
            const droop = 0.62 + rand(seed + i * 2.3) * 0.75
            const len = 3.2 + rand(seed + i * 5.1) * 1.3
            const roll = (rand(seed + i * 7.9) - 0.5) * 0.7
            return (
              <group key={i} rotation={[0, a, 0]}>
                <group rotation={[roll, 0, -droop]}>
                  <mesh
                    position={[len / 2, 0, 0]}
                    rotation={[0, 0, -Math.PI / 2]}
                    scale={[1, 1, 0.34]}
                    castShadow
                  >
                    <coneGeometry args={[0.46, len, 4]} />
                    <meshStandardMaterial
                      color={i % 2 ? PAINT.frond : "#3d8a3f"}
                      roughness={0.9}
                      flatShading
                    />
                  </mesh>
                </group>
              </group>
            )
          })}
          {/* the nuts, bunched in under the crown */}
          {[
            [0.28, -0.3, 0.1],
            [0.14, -0.4, -0.22],
            [-0.24, -0.32, 0.14],
          ].map(([x, y, z]) => (
            <mesh key={`${x}-${z}`} position={[x, y, z]}>
              <sphereGeometry args={[0.16, 8, 6]} />
              <meshStandardMaterial color="#7d8442" roughness={0.95} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  )
}

/** A village house — whitewashed mud, terracotta pantiles, a low porch. */
function VillageHouse({
  scale = 1,
  seed = 0,
}: {
  scale?: number
  seed?: number
}) {
  const r = rand(seed * 2.9)
  return (
    <group scale={scale} rotation={[0, (r - 0.5) * 0.8, 0]}>
      <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.4, 2.7, 4.2]} />
        <meshStandardMaterial color={PAINT.whitewash} roughness={1} />
      </mesh>
      {/* the red mud skirting every house is finished with */}
      <mesh position={[0, 0.4, 0]}>
        <boxGeometry args={[5.44, 0.8, 4.24]} />
        <meshStandardMaterial color="#9c5a34" roughness={1} />
      </mesh>
      {/* hipped tile roof, well over the walls to keep the monsoon off */}
      <mesh position={[0, 3.35, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[4.4, 1.7, 4]} />
        <meshStandardMaterial color={PAINT.tile} roughness={0.95} flatShading />
      </mesh>
      <mesh position={[0, 2.66, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[4.6, 0.28, 4]} />
        <meshStandardMaterial
          color={PAINT.tileDark}
          roughness={0.95}
          flatShading
        />
      </mesh>
      {/* door and a shuttered window on the field side */}
      <mesh position={[-1.1, 0.95, 2.12]}>
        <planeGeometry args={[0.9, 1.9]} />
        <meshStandardMaterial color="#4a3524" roughness={0.9} />
      </mesh>
      <mesh position={[1.2, 1.6, 2.12]}>
        <planeGeometry args={[0.8, 0.8]} />
        <meshStandardMaterial color="#2f5f7a" roughness={0.8} />
      </mesh>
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
  busy = true,
}: {
  moving: boolean
  near: number
  far: number
  seed: number
  tint: string
  /** Full working lines out in the plots, or the thinner scatter you get
   *  on the flank you only ever see over someone's shoulder. */
  busy?: boolean
}) {
  const dir = Math.sign(far - near)
  const depth = Math.abs(far - near)
  /* Three bands of plots: the one you look straight down into, then two
     receding into the haze. */
  const bands = [
    /* the near plots are the ones being transplanted — thin, bright, half
       water still showing between the rows */
    { z: near + dir * depth * 0.09, d: depth * 0.16, color: PAINT.paddyYoung },
    { z: near + dir * depth * 0.3, d: depth * 0.24, color: PAINT.paddy },
    { z: near + dir * depth * 0.62, d: depth * 0.36, color: PAINT.paddyDeep },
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
                <PlantingLine
                  seed={seed + i * 17}
                  count={busy ? (i % 2 ? 3 : 2) : 2}
                />
                {/* someone else's line, further out in the same plot */}
                {busy && (
                  <group position={[2.2 + r * 1.4, 0, dir * (2.6 + r)]}>
                    <PlantingLine seed={seed + i * 29 + 3} count={2} />
                  </group>
                )}
              </group>
            )}
          </group>
        )}
      />
      {/* the bund path: whoever is walking back with the doko */}
      <ScrollRow
        moving={moving}
        z={near + dir * depth * 0.2}
        count={busy ? 5 : 3}
        spacing={busy ? 38 : 60}
        seed={seed + 73}
        render={(i, r) =>
          i % 2 === 0 ? (
            <group position={[0, 0.18, 0]}>
              <Villager dress={DRESS[0]} lean={0.22} flip={-1}>
                <Doko />
              </Villager>
            </group>
          ) : (
            <group position={[0, 0.18, 0]}>
              <Villager dress={DRESS[1 + Math.floor(r * 3)]} flip={1} />
              {busy && (
                <group position={[0.9 + r, 0, 0.5]}>
                  <Villager dress={DRESS[r > 0.5 ? 3 : 2]} flip={1} />
                </group>
              )}
            </group>
          )
        }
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
      {/* the village the plots run up to: tiled roofs under the palms */}
      <ScrollRow
        moving={moving}
        z={near + dir * depth * 0.66}
        count={6}
        spacing={52}
        seed={seed + 131}
        render={(i, r) =>
          i % 3 === 0 ? (
            <group>
              <VillageHouse scale={0.85 + r * 0.3} seed={seed + i} />
              <group position={[6 + r * 3, 0, dir * (3 + r * 4)]}>
                <VillageHouse scale={0.7 + r * 0.3} seed={seed + i * 7} />
              </group>
              <group position={[-5 - r * 2, 0, dir * 2]}>
                <CoconutPalm scale={0.9 + r * 0.3} seed={seed + i * 3} />
              </group>
            </group>
          ) : i % 3 === 1 ? (
            <group>
              <CoconutPalm scale={0.85 + r * 0.4} seed={seed + i} />
              <group position={[3.5 + r * 2, 0, dir * (1.5 + r * 3)]}>
                <CoconutPalm scale={0.75 + r * 0.4} seed={seed + i * 11} />
              </group>
              <group position={[-3, 0, dir * 1.5]}>
                <BananaClump scale={1.0 + r * 0.5} />
              </group>
            </group>
          ) : (
            <group>
              <FieldHut scale={0.9 + r * 0.4} />
              <group position={[4 + r * 2, 0, dir * 2]}>
                <BananaClump scale={1.0 + r * 0.4} />
              </group>
            </group>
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
        tint="#8fb2bd"
      />
      <Side
        moving={moving}
        near={FIELD.hill.near}
        far={FIELD.hill.far}
        seed={41}
        tint="#84a5b2"
        busy={false}
      />
    </group>
  )
}

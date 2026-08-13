"use client"

import * as THREE from "three"

import { type Dress, DRESS, FOLK, PAINT, rand } from "@/components/bus/paint"

/* ------------------------------------------------------------------ *
 * The people
 *
 * Everyone is dressed the way you actually see them: the men in a white
 * daura and a dhaka topi with a blue lungi wrapped up out of the water,
 * the women in a sari with the pallu pulled over the head, and whoever
 * is walking back doing it under a doko.
 *
 * They stand out in the paddy, they walk the bunds, and — since there
 * is never room inside — they ride up on the roof.
 * ------------------------------------------------------------------ */

/** Dhaka topi — flat-topped, patterned, and never worn straight. */
export function Topi({ y }: { y: number }) {
  return (
    <group position={[0, y, 0]} rotation={[0, 0, 0.14]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.108, 0.122, 0.15, 10]} />
        <meshStandardMaterial color={FOLK.topi} roughness={0.95} flatShading />
      </mesh>
      <mesh position={[0, 0.077, 0]}>
        <cylinderGeometry args={[0.108, 0.108, 0.02, 10]} />
        <meshStandardMaterial color={FOLK.topiTrim} roughness={0.95} />
      </mesh>
    </group>
  )
}

/** The pallu over the head — half the sun the women out there get. */
export function Scarf({ y, color }: { y: number; color: string }) {
  return (
    <mesh position={[0, y, 0]} rotation={[0, 0, -0.22]}>
      <sphereGeometry args={[0.125, 12, 8, 0, Math.PI * 2, 0, Math.PI / 1.6]} />
      <meshStandardMaterial
        color={color}
        roughness={0.98}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

export function Head({ y, dress }: { y: number; dress: Dress }) {
  return (
    <group>
      <mesh position={[0, y, 0]} castShadow>
        <sphereGeometry args={[0.1, 12, 10]} />
        <meshStandardMaterial color={FOLK.skin} roughness={0.85} />
      </mesh>
      {dress.topi ? (
        <Topi y={y + 0.09} />
      ) : (
        <Scarf y={y + 0.04} color={dress.head} />
      )}
    </group>
  )
}

/** The fistful of seedlings that gets split three at a time into the mud. */
export function Seedlings({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.03, 0.11, Math.sin(a) * 0.03]}
            rotation={[Math.sin(a) * 0.35, a, Math.cos(a) * 0.35]}
          >
            <coneGeometry args={[0.014, 0.24, 4]} />
            <meshStandardMaterial color={FOLK.seedling} roughness={0.9} />
          </mesh>
        )
      })}
      {/* the mud still on the roots */}
      <mesh position={[0, 0.01, 0]}>
        <sphereGeometry args={[0.045, 8, 6]} />
        <meshStandardMaterial color={PAINT.mud} roughness={1} />
      </mesh>
    </group>
  )
}

/** Bent double, planting — which is how you mostly see people out there. */
export function Planter({ dress, flip = 1 }: { dress: Dress; flip?: number }) {
  return (
    <group rotation={[0, flip > 0 ? 0 : Math.PI, 0]}>
      {/* bare legs, sunk to the shin */}
      {[0.09, -0.09].map((z) => (
        <mesh key={z} position={[0, 0.24, z]}>
          <cylinderGeometry args={[0.055, 0.05, 0.5, 6]} />
          <meshStandardMaterial color={FOLK.skinDark} roughness={0.9} />
        </mesh>
      ))}
      {/* the lungi hitched and knotted clear of the water */}
      <mesh position={[-0.03, 0.5, 0]}>
        <cylinderGeometry args={[0.15, 0.17, 0.26, 8]} />
        <meshStandardMaterial color={dress.lower} roughness={0.95} />
      </mesh>
      {/* folded at the waist */}
      <mesh position={[0.12, 0.6, 0]} rotation={[0, 0, 1.15]} castShadow>
        <capsuleGeometry args={[0.13, 0.34, 4, 10]} />
        <meshStandardMaterial color={dress.top} roughness={0.9} />
      </mesh>
      {dress.vest && (
        <mesh position={[0.06, 0.61, 0]} rotation={[0, 0, 1.15]}>
          <capsuleGeometry args={[0.135, 0.16, 4, 10]} />
          <meshStandardMaterial color={dress.vest} roughness={0.85} />
        </mesh>
      )}
      <Head y={0.44} dress={dress} />
      {/* one arm down to the mud, the other holding the bundle */}
      <mesh position={[0.3, 0.22, 0.1]} rotation={[0, 0, 0.5]}>
        <capsuleGeometry args={[0.035, 0.26, 3, 6]} />
        <meshStandardMaterial color={FOLK.skin} roughness={0.9} />
      </mesh>
      <group position={[0.3, 0.05, 0.13]} rotation={[0, 0, 0.4]}>
        <Seedlings scale={0.8} />
      </group>
      <mesh position={[0.14, 0.36, -0.14]} rotation={[0.3, 0, 0.9]}>
        <capsuleGeometry args={[0.035, 0.24, 3, 6]} />
        <meshStandardMaterial color={FOLK.skin} roughness={0.9} />
      </mesh>
      <group position={[0.24, 0.34, -0.2]}>
        <Seedlings />
      </group>
    </group>
  )
}

/** Upright, on the bund — walking the line between two plots. */
export function Villager({
  dress,
  flip = 1,
  lean = 0,
  children,
}: {
  dress: Dress
  flip?: number
  /** Tipped forward, the way you walk with weight on your back. */
  lean?: number
  children?: React.ReactNode
}) {
  return (
    <group rotation={[0, flip > 0 ? 0 : Math.PI, 0]}>
      {[0.08, -0.08].map((z, i) => (
        <mesh
          key={z}
          position={[i ? 0.06 : -0.06, 0.28, z]}
          rotation={[i ? 0.16 : -0.16, 0, 0]}
        >
          <cylinderGeometry args={[0.052, 0.046, 0.56, 6]} />
          <meshStandardMaterial color={FOLK.skinDark} roughness={0.9} />
        </mesh>
      ))}
      <group rotation={[0, 0, lean]}>
        {/* the lungi or the sari, wrapped to the calf */}
        <mesh position={[0, 0.74, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.21, 0.56, 8]} />
          <meshStandardMaterial color={dress.lower} roughness={0.95} />
        </mesh>
        <mesh position={[0, 1.18, 0]} castShadow>
          <capsuleGeometry args={[0.14, 0.28, 4, 10]} />
          <meshStandardMaterial color={dress.top} roughness={0.9} />
        </mesh>
        {dress.vest && (
          <mesh position={[0, 1.2, 0]}>
            <capsuleGeometry args={[0.145, 0.2, 4, 10]} />
            <meshStandardMaterial color={dress.vest} roughness={0.85} />
          </mesh>
        )}
        {/* arms, one swung forward */}
        {[0.17, -0.17].map((z, i) => (
          <mesh
            key={z}
            position={[i ? 0.05 : -0.05, 1.14, z]}
            rotation={[0, 0, i ? 0.22 : -0.22]}
          >
            <capsuleGeometry args={[0.034, 0.34, 3, 6]} />
            <meshStandardMaterial color={FOLK.skin} roughness={0.9} />
          </mesh>
        ))}
        <Head y={1.48} dress={dress} />
        {children}
      </group>
    </group>
  )
}

/**
 * Sat down, knees up — how you ride when the seats went at the last
 * stop and the conductor waves you up the ladder instead. Feet at y=0,
 * so it drops straight onto the roof deck.
 */
export function SeatedVillager({
  dress,
  flip = 1,
  /** Hunched over knees rather than sitting up straight. */
  hunch = 0,
}: {
  dress: Dress
  flip?: number
  hunch?: number
}) {
  return (
    <group rotation={[0, flip > 0 ? 0 : Math.PI, 0]}>
      {/* thighs along the deck, shins folded back under them */}
      {[0.11, -0.11].map((z) => (
        <group key={z}>
          <mesh position={[0.19, 0.12, z]} rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.058, 0.3, 4, 8]} />
            <meshStandardMaterial color={dress.lower} roughness={0.95} />
          </mesh>
          <mesh position={[0.36, 0.06, z]} rotation={[0, 0.5, Math.PI / 2]}>
            <capsuleGeometry args={[0.05, 0.24, 4, 8]} />
            <meshStandardMaterial color={FOLK.skinDark} roughness={0.9} />
          </mesh>
        </group>
      ))}
      <group rotation={[0, 0, hunch]}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <capsuleGeometry args={[0.145, 0.26, 4, 10]} />
          <meshStandardMaterial color={dress.top} roughness={0.9} />
        </mesh>
        {dress.vest && (
          <mesh position={[0, 0.44, 0]}>
            <capsuleGeometry args={[0.15, 0.18, 4, 10]} />
            <meshStandardMaterial color={dress.vest} roughness={0.85} />
          </mesh>
        )}
        {/* forearms over the knees, which is where they always end up */}
        {[0.17, -0.17].map((z) => (
          <mesh key={z} position={[0.13, 0.4, z]} rotation={[0, 0, 0.95]}>
            <capsuleGeometry args={[0.034, 0.3, 3, 6]} />
            <meshStandardMaterial color={FOLK.skin} roughness={0.9} />
          </mesh>
        ))}
        <Head y={0.68} dress={dress} />
      </group>
    </group>
  )
}

/** The bamboo doko, carried off a namlo across the forehead. */
export function Doko() {
  return (
    <group position={[-0.26, 1.06, 0]} rotation={[0, 0, -0.16]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.28, 0.17, 0.52, 10, 1, true]} />
        <meshStandardMaterial
          color={FOLK.doko}
          roughness={1}
          flatShading
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* the woven rim */}
      <mesh position={[0, 0.27, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.28, 0.022, 6, 14]} />
        <meshStandardMaterial color="#9a6c31" roughness={1} />
      </mesh>
      {/* cut rice heaped over the top */}
      <mesh position={[0, 0.34, 0]} scale={[1, 0.6, 1]}>
        <sphereGeometry args={[0.26, 10, 8]} />
        <meshStandardMaterial color={PAINT.straw} roughness={1} flatShading />
      </mesh>
      {/* the namlo, over the head and taking all the weight */}
      <mesh position={[0.3, 0.36, 0]} rotation={[Math.PI / 2, 0, 0.6]}>
        <torusGeometry args={[0.3, 0.014, 5, 12, Math.PI]} />
        <meshStandardMaterial color={FOLK.namlo} roughness={1} />
      </mesh>
    </group>
  )
}

/** A line of people working the same plot, the way they always are. */
export function PlantingLine({
  seed,
  count = 3,
}: {
  seed: number
  count?: number
}) {
  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const r = rand(seed + i * 5.7)
        const flip = rand(seed) > 0.5 ? 1 : -1
        return (
          <group
            key={i}
            position={[(r - 0.5) * 0.7, 0, i * 1.15 + (r - 0.5) * 0.4]}
            rotation={[0, (r - 0.5) * 0.5, 0]}
          >
            <Planter dress={DRESS[(i + Math.floor(r * 4)) % 4]} flip={flip} />
          </group>
        )
      })}
    </group>
  )
}

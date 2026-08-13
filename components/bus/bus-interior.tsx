"use client"

import * as React from "react"
import { useRef } from "react"
import { Merged, RoundedBox, type InstanceProps } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"

import { CAB, useCabinKit, type CabinKit } from "@/components/bus/cabin-kit"
import { CassetteDeck, type DeckControls } from "@/components/bus/cassette-deck"
import { CABIN, L, PAINT, PANES, rand, TextPanel } from "@/components/bus/paint"

/* ------------------------------------------------------------------ *
 * Inside the bus: a body-builder's tourist coach. Quilted 2+2 recliners,
 * a lattice ceiling lit from behind, blue cove strips down both sides
 * and a strip of amber let into the floor of the aisle — and, because
 * this is still a Nepali long-hauler, the marigolds and the tape deck
 * screwed into the dash.
 *
 * The driver sits on the flank opposite the door (-Z); the door, the
 * stepwell and the conductor are on the kerb side (+Z).
 * ------------------------------------------------------------------ */

const FLOOR = CABIN.floor
const CEIL = CABIN.ceiling
const WALL = CABIN.wall
const INNER_W = WALL * 2

/* Seating: two pairs a row, an aisle of 0.66 down the middle. */
const AISLE = 0.33 // half the walkway
const SEAT_DZ = 0.29 // each seat, either side of the pair's centre
const PAIR_Z = AISLE + SEAT_DZ + 0.265 // ...which clears the aisle by a wing
const SEAT_Y = 2.0 // cushion centre; the squab tops out at 2.06
const BACK_Y = 2.02 // where the backrest is hinged
const RECLINE = 0.14

const ROW_X = [2.62, 1.84, 1.06, 0.28, -0.5, -1.28, -2.06, -2.84, -3.62]

/** Where a curtain is bunched: both ends of the window band, and every
 *  pillar in between. */
const CURTAIN_X = [
  PANES.from + 0.07,
  ...PANES.list
    .slice(0, -1)
    .map((p) => p.x + PANES.paneW / 2 + PANES.gap / 2),
  PANES.to - 0.07,
]
const CURTAIN_AT = 3.2 // where the front curtain hangs
const REAR_X = -4.44
const REAR_Z = [-1.16, -0.58, 0, 0.58, 1.16]

/** Where a passenger can be sitting: aisle seat or window seat, a side. */
const seatZ = (side: 1 | -1, window: boolean) =>
  side * (PAIR_Z + (window ? SEAT_DZ : -SEAT_DZ))

/* ------------------------------------------------------------------ *
 * Shell — floor, the lit ceiling, the flanks and the light strips that
 * do most of the work.
 * ------------------------------------------------------------------ */

function Led({
  args,
  position,
  color = CAB.led,
  intensity = 2.4,
}: {
  args: [number, number, number]
  position: [number, number, number]
  color?: string
  intensity?: number
}) {
  return (
    <mesh position={position}>
      <boxGeometry args={args} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={intensity}
        toneMapped={false}
        roughness={0.3}
      />
    </mesh>
  )
}

function Shell({ kit }: { kit: CabinKit }) {
  return (
    <group>
      {/* carpet */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, FLOOR, 0]}
        receiveShadow
      >
        <planeGeometry args={[L - 0.4, INNER_W]} />
        <meshStandardMaterial color={CAB.carpet} roughness={0.95} />
      </mesh>
      {/* the aisle, lit from under the tread strip */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[-0.35, FLOOR + 0.006, 0]}
      >
        <planeGeometry args={[7.5, 0.62]} />
        <meshStandardMaterial
          map={kit.tex.aisle}
          emissiveMap={kit.tex.aisle}
          emissive="#ffffff"
          emissiveIntensity={0.95}
          roughness={0.3}
          metalness={0.15}
        />
      </mesh>
      {/* the alloy edging either side of it */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[-0.35, FLOOR + 0.012, s * 0.335]}>
          <boxGeometry args={[7.5, 0.016, 0.05]} />
          <meshStandardMaterial
            color={PAINT.chrome}
            metalness={0.85}
            roughness={0.3}
          />
        </mesh>
      ))}

      {/* ceiling, smoked violet */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, CEIL, 0]} receiveShadow>
        <planeGeometry args={[L - 0.4, INNER_W]} />
        <meshStandardMaterial color={CAB.ceiling} roughness={0.65} />
      </mesh>
      {/* the lattice panel down the middle, lit from behind */}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        position={[-0.3, CEIL - 0.014, 0]}
      >
        <planeGeometry args={[8.8, 1.0]} />
        <meshStandardMaterial
          map={kit.tex.lattice}
          emissiveMap={kit.tex.lattice}
          emissive="#ffffff"
          emissiveIntensity={0.85}
          roughness={0.55}
        />
      </mesh>
      {/* its chrome surround, and the blue cove either side */}
      {[1, -1].map((s) => (
        <group key={s}>
          <mesh position={[-0.3, CEIL - 0.03, s * 0.52]}>
            <boxGeometry args={[8.8, 0.05, 0.03]} />
            <meshStandardMaterial
              color={PAINT.chrome}
              metalness={0.85}
              roughness={0.28}
            />
          </mesh>
          <Led args={[8.8, 0.035, 0.06]} position={[-0.3, CEIL - 0.05, s * 0.6]} />
        </group>
      ))}
      {/* ribs across the ceiling, one a row */}
      {ROW_X.map((x) => (
        <mesh key={x} position={[x + 0.39, CEIL - 0.03, 0]}>
          <boxGeometry args={[0.04, 0.04, 1.24]} />
          <meshStandardMaterial
            color={PAINT.chrome}
            metalness={0.8}
            roughness={0.35}
          />
        </mesh>
      ))}

      {/* the flanks */}
      {[1, -1].map((s) => (
        <group key={s}>
          {/* panelling from the floor to the window sill */}
          <mesh
            position={[0, (FLOOR + CABIN.sill) / 2, s * WALL]}
            rotation={[0, s > 0 ? Math.PI : 0, 0]}
            receiveShadow
          >
            <planeGeometry args={[L - 0.4, CABIN.sill - FLOOR]} />
            <meshStandardMaterial color={CAB.wall} roughness={0.7} />
          </mesh>
          {/* a lighter band at armrest height, and the sill above it */}
          <mesh position={[0, CABIN.sill - 0.22, s * (WALL - 0.02)]}>
            <boxGeometry args={[L - 0.5, 0.16, 0.04]} />
            <meshStandardMaterial color={CAB.panel} roughness={0.6} />
          </mesh>
          <mesh position={[0, CABIN.sill, s * (WALL - 0.03)]}>
            <boxGeometry args={[L - 0.4, 0.05, 0.08]} />
            <meshStandardMaterial
              color={PAINT.chrome}
              metalness={0.75}
              roughness={0.38}
            />
          </mesh>
          {/* pillars between the panes */}
          {PANES.list.slice(0, -1).map((p, i) => (
            <mesh
              key={i}
              position={[
                p.x + PANES.paneW / 2 + PANES.gap / 2,
                (CABIN.sill + CEIL) / 2,
                s * (WALL - 0.01),
              ]}
            >
              <boxGeometry args={[PANES.gap, CEIL - CABIN.sill, 0.05]} />
              <meshStandardMaterial color={CAB.wall} roughness={0.6} />
            </mesh>
          ))}

          {/* the cornice over the windows, with its blue strip underneath */}
          <mesh position={[-0.3, CEIL - 0.12, s * (WALL - 0.11)]}>
            <boxGeometry args={[9.2, 0.24, 0.22]} />
            <meshStandardMaterial color={CAB.ceiling} roughness={0.65} />
          </mesh>
          <Led
            args={[9.2, 0.035, 0.05]}
            position={[-0.3, CEIL - 0.235, s * (WALL - 0.21)]}
          />
        </group>
      ))}

      {/* rear bulkhead */}
      <mesh
        position={[CABIN.back, (FLOOR + CABIN.sill) / 2, 0]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <planeGeometry args={[INNER_W, CABIN.sill - FLOOR]} />
        <meshStandardMaterial color={CAB.wall} roughness={0.7} />
      </mesh>
      {/* front bulkhead, below the windscreen */}
      <mesh
        position={[CABIN.front, (FLOOR + 2.57) / 2, 0]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <planeGeometry args={[INNER_W, 2.57 - FLOOR]} />
        <meshStandardMaterial color={CAB.panel} roughness={0.7} />
      </mesh>
      {/* The body shell is solid tin, so the windscreen is a lit panel set
          into the front of the cabin — the road ahead, blown out by the
          sun, which is all you ever see of it from back here. */}
      <mesh position={[5.42, 2.95, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[2.86, 0.76]} />
        <meshStandardMaterial
          color="#e2eaee"
          emissive="#bcd4e2"
          emissiveIntensity={0.45}
          roughness={0.45}
        />
      </mesh>
      {/* the pillar down the middle of it, and the frame around */}
      <mesh position={[5.4, 2.95, 0]}>
        <boxGeometry args={[0.05, 0.78, 0.1]} />
        <meshStandardMaterial color={CAB.ceiling} roughness={0.7} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh key={s} position={[5.4, 2.95, s * 1.46]}>
          <boxGeometry args={[0.05, 0.78, 0.12]} />
          <meshStandardMaterial color={CAB.ceiling} roughness={0.7} />
        </mesh>
      ))}

      {/* the stepwell inside the door */}
      <group position={[3.0, 0, 1.16]}>
        <mesh position={[0, FLOOR - 0.16, 0]}>
          <boxGeometry args={[1.1, 0.05, 0.7]} />
          <meshStandardMaterial color={CAB.trim} roughness={0.8} />
        </mesh>
        <Led
          args={[1.06, 0.012, 0.04]}
          position={[0, FLOOR - 0.132, -0.3]}
          color={CAB.glow}
          intensity={2}
        />
        <mesh position={[0, FLOOR - 0.34, 0.06]}>
          <boxGeometry args={[1.1, 0.05, 0.58]} />
          <meshStandardMaterial color={CAB.trim} roughness={0.8} />
        </mesh>
        {/* the pole everyone swings in on */}
        <mesh position={[-0.5, FLOOR + 0.78, -0.24]}>
          <cylinderGeometry args={[0.032, 0.032, 1.6, 10]} />
          <meshStandardMaterial
            color={PAINT.chrome}
            metalness={0.9}
            roughness={0.25}
          />
        </mesh>
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ *
 * Seats — one seat, drawn forty-odd times
 * ------------------------------------------------------------------ */

type Parts = Record<string, React.FC<InstanceProps>>

function Seat({ P, x, z }: { P: Parts; x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <P.Cushion position={[0.06, SEAT_Y, 0]} />
      <P.Squab position={[0.07, SEAT_Y + 0.078, 0]} />
      {/* everything above the hinge leans back together */}
      <group position={[-0.2, BACK_Y, 0]} rotation={[0, 0, RECLINE]}>
        <P.Back position={[0, 0.35, 0]} />
        <P.Facing position={[0.06, 0.34, 0]} />
        <P.Wing position={[0.015, 0.36, 0.225]} />
        <P.Wing position={[0.015, 0.36, -0.225]} />
        <P.Pocket position={[-0.077, 0.26, 0]} />
        <P.Head position={[-0.02, 0.84, 0]} />
        <P.Badge position={[-0.105, 0.85, 0]} />
        <P.Rail position={[-0.05, 1.0, 0]} />
      </group>
    </group>
  )
}

function SeatPair({ P, x, z }: { P: Parts; x: number; z: number }) {
  return (
    <group>
      <Seat P={P} x={x} z={z - SEAT_DZ} />
      <Seat P={P} x={x} z={z + SEAT_DZ} />
      {[-0.575, 0, 0.575].map((dz) => (
        <P.Arm key={dz} position={[0.04, SEAT_Y + 0.2, z + dz]} />
      ))}
      {[-0.3, 0.3].map((dz) => (
        <P.Leg key={dz} position={[0.09, FLOOR + 0.18, z + dz]} />
      ))}
    </group>
  )
}

function Seating({ kit }: { kit: CabinKit }) {
  return (
    <Merged meshes={kit.seatParts} limit={96} castShadow receiveShadow>
      {(P: Parts) => (
        <group>
          {ROW_X.map((x, i) => (
            <group key={x}>
              <SeatPair P={P} x={x} z={-PAIR_Z} />
              {/* the first kerb-side pair would stand in the stepwell */}
              {i === 0 ? null : <SeatPair P={P} x={x} z={PAIR_Z} />}
            </group>
          ))}
          {/* the back row, five across, no aisle behind it */}
          {REAR_Z.map((z) => (
            <Seat key={z} P={P} x={REAR_X} z={z} />
          ))}
          {REAR_Z.map((z) => (
            <P.Leg key={z} position={[REAR_X + 0.09, FLOOR + 0.18, z]} />
          ))}
        </group>
      )}
    </Merged>
  )
}

/* ------------------------------------------------------------------ *
 * Soft furnishing — the curtain across the front and the ones bunched
 * at every pillar.
 * ------------------------------------------------------------------ */

/** A hanging sheet, pleated along Z and facing back down the cabin. */
function useCurtainGeometry(span: number, height: number, pleats: number) {
  const geo = React.useMemo(() => {
    const g = new THREE.PlaneGeometry(span, height, pleats * 8, 1)
    g.rotateY(-Math.PI / 2)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const t = p.getZ(i) / span
      p.setX(i, p.getX(i) + Math.sin(t * Math.PI * 2 * pleats) * 0.035)
    }
    p.needsUpdate = true
    g.computeVertexNormals()
    return g
  }, [span, height, pleats])
  React.useEffect(() => () => geo.dispose(), [geo])
  return geo
}

function Curtains() {
  const sheet = useCurtainGeometry(0.84, 1.06, 5)

  return (
    <group>
      {/* Rail across the front, hung a good half-metre clear of the driver's
          seat: any closer and the inside camera's near plane (0.02) leaves
          too little depth precision out here, and the seat back punches
          through the curtain in patches. */}
      <mesh position={[CURTAIN_AT, CEIL - 0.07, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.018, 0.018, INNER_W - 0.1, 8]} />
        <meshStandardMaterial
          color={PAINT.chrome}
          metalness={0.9}
          roughness={0.25}
        />
      </mesh>
      {/* drawn back against both flanks, so the aisle still sees the front */}
      {[1, -1].map((s) => (
        <mesh key={s} geometry={sheet} position={[CURTAIN_AT, 2.8, s * 1.04]}>
          <meshStandardMaterial
            color="#c6bdae"
            roughness={0.94}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* window curtains, one bunch a pillar — the panes share their edges,
          so drawing a bunch per pane would double every one of them up */}
      {[1, -1].map((s) =>
        CURTAIN_X.map((x, i) => (
          <mesh
            key={`${s}-${i}`}
            position={[x, CABIN.sill + 0.36, s * (WALL - 0.06)]}
          >
            <cylinderGeometry args={[0.042, 0.034, 0.62, 8]} />
            <meshStandardMaterial color="#3a4680" roughness={0.9} />
          </mesh>
        ))
      )}
    </group>
  )
}

/* ------------------------------------------------------------------ *
 * Driver's corner
 * ------------------------------------------------------------------ */

function Gauge({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, -Math.PI / 2, 0]}>
      <mesh>
        <circleGeometry args={[0.075, 20]} />
        <meshStandardMaterial color="#0d0b12" roughness={0.5} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * 1.25 - (i / 8) * Math.PI * 1.5
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.056, Math.sin(a) * 0.056, 0.002]}
            rotation={[0, 0, a]}
          >
            <planeGeometry args={[0.016, 0.004]} />
            <meshBasicMaterial color="#8ec6ff" toneMapped={false} />
          </mesh>
        )
      })}
      <mesh position={[0.012, 0.02, 0.004]} rotation={[0, 0, 1.05]}>
        <planeGeometry args={[0.055, 0.006]} />
        <meshBasicMaterial color="#ff6a3c" toneMapped={false} />
      </mesh>
    </group>
  )
}

function SteeringWheel({ moving }: { moving: boolean }) {
  const wheel = useRef<THREE.Group>(null!)
  useFrame(({ clock }) => {
    // Never straight for long on that road.
    const t = clock.getElapsedTime()
    wheel.current.rotation.z = moving
      ? Math.sin(t * 0.7) * 0.22 + Math.sin(t * 2.3) * 0.05
      : 0
  })
  return (
    /* tipped back off the column, the way a bus wheel lies */
    <group position={[4.52, 2.46, -0.92]} rotation={[0, 0, 0.72]}>
      <group rotation={[0, Math.PI / 2, 0]} ref={wheel}>
        <mesh>
          <torusGeometry args={[0.21, 0.019, 8, 26]} />
          <meshStandardMaterial color="#151319" roughness={0.55} />
        </mesh>
        {[0, 2.09, 4.19].map((a) => (
          <mesh key={a} rotation={[0, 0, a]} position={[0, 0, -0.008]}>
            <boxGeometry args={[0.4, 0.026, 0.012]} />
            <meshStandardMaterial
              color="#24202c"
              roughness={0.45}
              metalness={0.35}
            />
          </mesh>
        ))}
        <mesh position={[0, 0, -0.014]}>
          <cylinderGeometry args={[0.045, 0.045, 0.03, 16]} />
          <meshStandardMaterial
            color={PAINT.chrome}
            metalness={0.9}
            roughness={0.3}
          />
        </mesh>
      </group>
      {/* column */}
      <mesh position={[0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.035, 0.045, 0.34, 10]} />
        <meshStandardMaterial color="#1c1a22" roughness={0.7} />
      </mesh>
    </group>
  )
}

function Dash({ deck, moving }: { deck: DeckControls; moving: boolean }) {
  return (
    <group>
      {/* dash top */}
      <RoundedBox
        args={[0.52, 0.08, INNER_W]}
        radius={0.03}
        smoothness={2}
        position={[4.92, 2.55, 0]}
      >
        <meshStandardMaterial color="#1d1a26" roughness={0.7} />
      </RoundedBox>
      {/* dash face, where everything is screwed in */}
      <mesh position={[5.12, 2.24, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[INNER_W, 0.66]} />
        <meshStandardMaterial color="#262231" roughness={0.7} />
      </mesh>
      {/* strip light under the lip of the dash, and the lamp over the deck
          — without it the cassette front is unreadable in here */}
      <Led
        args={[0.04, 0.03, INNER_W - 0.3]}
        position={[4.98, 2.5, 0]}
        intensity={1.8}
      />
      <pointLight
        position={[4.98, 2.6, 0.02]}
        intensity={1.0}
        distance={1.3}
        decay={1.5}
        color="#ffdcae"
      />

      {/* the engine hump beside the driver — the conductor's perch */}
      <RoundedBox
        args={[0.9, 0.62, 1.1]}
        radius={0.06}
        smoothness={3}
        position={[4.62, FLOOR + 0.31, 0.86]}
      >
        <meshStandardMaterial color="#2b2637" roughness={0.8} />
      </RoundedBox>

      {/* driver's seat */}
      <group position={[4.16, 0, -0.92]}>
        <RoundedBox
          args={[0.58, 0.16, 0.62]}
          radius={0.05}
          smoothness={2}
          position={[0, 2.02, 0]}
        >
          <meshStandardMaterial color="#211d2a" roughness={0.65} />
        </RoundedBox>
        <RoundedBox
          args={[0.14, 0.78, 0.6]}
          radius={0.05}
          smoothness={2}
          position={[-0.26, 2.48, 0]}
          rotation={[0, 0, 0.1]}
        >
          <meshStandardMaterial color="#211d2a" roughness={0.65} />
        </RoundedBox>
        <RoundedBox
          args={[0.14, 0.22, 0.34]}
          radius={0.05}
          smoothness={2}
          position={[-0.31, 2.94, 0]}
          rotation={[0, 0, 0.1]}
        >
          <meshStandardMaterial color="#211d2a" roughness={0.65} />
        </RoundedBox>
      </group>

      {/* gear lever and handbrake */}
      <group position={[4.05, 0, -0.42]}>
        <mesh position={[0.04, FLOOR + 0.3, 0]} rotation={[0, 0, -0.22]}>
          <cylinderGeometry args={[0.018, 0.024, 0.62, 8]} />
          <meshStandardMaterial
            color="#332f3b"
            metalness={0.5}
            roughness={0.5}
          />
        </mesh>
        <mesh position={[0.12, FLOOR + 0.6, 0]}>
          <sphereGeometry args={[0.045, 14, 10]} />
          <meshStandardMaterial color="#16131b" roughness={0.5} />
        </mesh>
      </group>
      <mesh
        position={[4.1, FLOOR + 0.2, -1.28]}
        rotation={[0, 0, -0.5]}
        castShadow
      >
        <cylinderGeometry args={[0.016, 0.02, 0.44, 8]} />
        <meshStandardMaterial color="#8d8477" metalness={0.6} roughness={0.5} />
      </mesh>

      <Gauge position={[5.09, 2.36, -0.92]} />
      <Gauge position={[5.09, 2.36, -0.58]} />
      <SteeringWheel moving={moving} />

      {/* the fare chart, screwed on where everyone can argue with it */}
      <TextPanel
        text="भाडा रु ३५"
        size={[0.62, 0.16]}
        fg="#2a2118"
        bg={PAINT.saffron}
        position={[5.16, 1.96, -1.02]}
        rotation={[0, -Math.PI / 2, 0]}
      />

      {/* ---- the tape deck, tilted up towards the aisle ---- */}
      <group position={[5.06, 2.28, 0.42]} rotation={[0, 0, -0.16]}>
        <group rotation={[0, -Math.PI / 2, 0]}>
          <CassetteDeck deck={deck} />
        </group>
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ *
 * Fittings — vents, speakers, signage
 * ------------------------------------------------------------------ */

function Fittings() {
  return (
    <group>
      {/* a service unit over every pair: two vents and a reading light */}
      {ROW_X.map((x) =>
        [1, -1].map((s) => (
          <group
            key={`${x}-${s}`}
            position={[x + 0.2, CEIL - 0.245, s * (WALL - 0.32)]}
          >
            <mesh>
              <boxGeometry args={[0.44, 0.05, 0.3]} />
              <meshStandardMaterial color={CAB.panel} roughness={0.6} />
            </mesh>
            {[-0.14, 0.14].map((dx) => (
              <mesh key={dx} position={[dx, -0.028, 0.06]}>
                <cylinderGeometry args={[0.028, 0.028, 0.02, 12]} />
                <meshStandardMaterial
                  color="#8d939f"
                  roughness={0.35}
                  metalness={0.65}
                />
              </mesh>
            ))}
            <mesh position={[0, -0.03, -0.08]}>
              <circleGeometry args={[0.026, 14]} />
              <meshStandardMaterial
                color="#fff0d0"
                emissive="#ffcf8a"
                emissiveIntensity={1.4}
                toneMapped={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        ))
      )}

      {/* speakers, one a corner */}
      {[1, -1].map((s) => (
        <group key={s} position={[4.45, CEIL - 0.3, s * (WALL - 0.16)]}>
          <mesh>
            <boxGeometry args={[0.22, 0.22, 0.16]} />
            <meshStandardMaterial color="#17141d" roughness={0.75} />
          </mesh>
          <mesh position={[-0.112, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <circleGeometry args={[0.075, 18]} />
            <meshStandardMaterial
              color="#0c0a10"
              roughness={0.6}
              metalness={0.3}
            />
          </mesh>
        </group>
      ))}

      {/* the board over the windscreen, and the two signs nobody reads */}
      <TextPanel
        text="काठमाडौं – बनेपा"
        size={[1.15, 0.19]}
        fg={CAB.gold}
        bg="#141527"
        position={[5.14, 3.02, 0]}
        rotation={[0, -Math.PI / 2, 0]}
      />
      <TextPanel
        text="धुम्रपान निषेध"
        size={[0.66, 0.13]}
        fg="#ff8a7a"
        bg="#161528"
        position={[2.2, CEIL - 0.12, WALL - 0.24]}
        rotation={[0, Math.PI, 0]}
      />
      <TextPanel
        text="चालकसँग कुरा नगर्नुहोस्"
        size={[0.8, 0.12]}
        fg="#9fc4ff"
        bg="#161528"
        position={[3.9, CEIL - 0.12, -(WALL - 0.24)]}
      />
    </group>
  )
}

/** Marigolds and tinsel over the windscreen, and the photo behind them. */
function WindshieldShrine() {
  return (
    <group>
      {/* garland, sagging across the header */}
      {Array.from({ length: 21 }, (_, i) => {
        const t = i / 20
        const z = -1.35 + t * 2.7
        const sag = Math.sin(t * Math.PI) * 0.1
        return (
          <mesh key={i} position={[5.0, CEIL - 0.06 - sag, z]}>
            <sphereGeometry args={[0.032, 10, 8]} />
            <meshStandardMaterial
              color={i % 3 === 0 ? "#f0c437" : "#ef7a1c"}
              roughness={0.8}
            />
          </mesh>
        )
      })}
      {/* tinsel fringe */}
      {Array.from({ length: 26 }, (_, i) => {
        const r = rand(i * 2.7 + 4)
        return (
          <mesh
            key={i}
            position={[5.04, CEIL - 0.2 - r * 0.05, -1.4 + i * 0.112]}
            rotation={[0, 0, (r - 0.5) * 0.2]}
          >
            <planeGeometry args={[0.03, 0.16 + r * 0.08]} />
            <meshStandardMaterial
              color={["#f3d84a", "#e4534a", "#4fc0d8", "#f0f0ea"][i % 4]}
              emissive={["#f3d84a", "#e4534a", "#4fc0d8", "#f0f0ea"][i % 4]}
              emissiveIntensity={0.25}
              metalness={0.2}
              roughness={0.45}
              side={THREE.DoubleSide}
            />
          </mesh>
        )
      })}
      {/* the framed photo standing on the dash, garlanded like everything */}
      <group position={[4.94, 2.73, -1.26]} rotation={[0, -Math.PI / 2, 0.04]}>
        <mesh position={[0, 0, -0.012]}>
          <planeGeometry args={[0.24, 0.28]} />
          <meshStandardMaterial
            color="#8a6a2c"
            roughness={0.6}
            metalness={0.35}
          />
        </mesh>
        <TextPanel text="ॐ" size={[0.2, 0.24]} fg={PAINT.red} bg="#f6e6c2" />
        {Array.from({ length: 9 }, (_, i) => {
          const t = i / 8
          return (
            <mesh
              key={i}
              position={[
                -0.12 + t * 0.24,
                -0.09 - Math.sin(t * Math.PI) * 0.05,
                0.02,
              ]}
            >
              <sphereGeometry args={[0.019, 8, 6]} />
              <meshStandardMaterial color="#ef8a1c" roughness={0.85} />
            </mesh>
          )
        })}
      </group>
      {/* mirror, angled at the aisle */}
      <mesh position={[4.86, CEIL - 0.16, 0.28]} rotation={[0, -0.5, 0.06]}>
        <boxGeometry args={[0.03, 0.1, 0.34]} />
        <meshStandardMaterial color="#c8ced2" metalness={0.9} roughness={0.12} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ *
 * The people on board
 * ------------------------------------------------------------------ */

const SKIN = ["#9a6f4c", "#8a6242", "#a87d58", "#78543a"]

function Head({
  y,
  x = 0,
  skin,
  hair,
  hat,
}: {
  y: number
  x?: number
  skin: string
  hair: string
  hat?: "topi" | "shawl" | "cap"
}) {
  return (
    <group position={[x, y, 0]}>
      <mesh>
        <sphereGeometry args={[0.105, 16, 12]} />
        <meshStandardMaterial color={skin} roughness={0.75} />
      </mesh>
      {/* hair, a cap over the crown */}
      {hat === "shawl" ? null : (
        <mesh position={[-0.012, 0.012, 0]}>
          <sphereGeometry
            args={[0.109, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]}
          />
          <meshStandardMaterial color={hair} roughness={0.9} />
        </mesh>
      )}
      {hat === "topi" ? (
        <mesh position={[-0.01, 0.082, 0]} rotation={[0, 0, 0.1]}>
          <cylinderGeometry args={[0.096, 0.103, 0.07, 14]} />
          <meshStandardMaterial color="#d9d3c4" roughness={0.85} />
        </mesh>
      ) : null}
      {hat === "cap" ? (
        <group position={[0, 0.07, 0]}>
          <mesh>
            <sphereGeometry
              args={[0.104, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]}
            />
            <meshStandardMaterial color="#2b3a63" roughness={0.8} />
          </mesh>
          <mesh position={[0.1, -0.01, 0]} rotation={[0, 0, -0.12]}>
            <boxGeometry args={[0.1, 0.014, 0.16]} />
            <meshStandardMaterial color="#22304f" roughness={0.8} />
          </mesh>
        </group>
      ) : null}
      {hat === "shawl" ? (
        <mesh position={[-0.015, 0.01, 0]}>
          <sphereGeometry args={[0.122, 14, 10]} />
          <meshStandardMaterial color="#b8365f" roughness={0.92} />
        </mesh>
      ) : null}
    </group>
  )
}

/** Somebody in a seat: hips on the cushion, knees into the row in front. */
function Rider({
  x,
  z,
  cloth,
  hat,
  yaw = 0,
  seed = 0,
}: {
  x: number
  z: number
  cloth: string
  hat?: "topi" | "shawl" | "cap"
  /** Turned towards the aisle, mid-conversation. */
  yaw?: number
  seed?: number
}) {
  const skin = SKIN[Math.floor(rand(seed + 1) * SKIN.length)]
  const hair = rand(seed + 2) > 0.75 ? "#4a4038" : "#1d1712"
  const hip = SEAT_Y + 0.07

  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      {/* hips */}
      <mesh position={[0.03, hip + 0.07, 0]}>
        <boxGeometry args={[0.36, 0.18, 0.4]} />
        <meshStandardMaterial color={cloth} roughness={0.9} />
      </mesh>
      {/* torso, leaning into the backrest */}
      <mesh position={[-0.05, hip + 0.34, 0]} rotation={[0, 0, 0.13]}>
        <capsuleGeometry args={[0.15, 0.28, 6, 12]} />
        <meshStandardMaterial color={cloth} roughness={0.88} />
      </mesh>
      {/* arms along the armrests */}
      {[1, -1].map((s) => (
        <mesh
          key={s}
          position={[0.02, hip + 0.3, s * 0.185]}
          rotation={[0, 0, 0.34]}
        >
          <capsuleGeometry args={[0.045, 0.26, 4, 8]} />
          <meshStandardMaterial color={cloth} roughness={0.88} />
        </mesh>
      ))}
      {/* thighs, then shins down to the floor */}
      {[1, -1].map((s) => (
        <group key={s}>
          <mesh
            position={[0.22, hip + 0.03, s * 0.115]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <capsuleGeometry args={[0.072, 0.26, 4, 8]} />
            <meshStandardMaterial color="#2c3040" roughness={0.9} />
          </mesh>
          <mesh position={[0.35, (FLOOR + hip) / 2 + 0.02, s * 0.115]}>
            <capsuleGeometry args={[0.058, 0.26, 4, 8]} />
            <meshStandardMaterial color="#2c3040" roughness={0.9} />
          </mesh>
        </group>
      ))}
      <Head x={-0.07} y={hip + 0.63} skin={skin} hair={hair} hat={hat} />
    </group>
  )
}

/** Somebody on their feet in the aisle, hanging off the rail. */
function Standing({
  x,
  z,
  cloth,
  hat,
  yaw = 0,
  seed = 0,
}: {
  x: number
  z: number
  cloth: string
  hat?: "topi" | "shawl" | "cap"
  yaw?: number
  seed?: number
}) {
  const skin = SKIN[Math.floor(rand(seed + 3) * SKIN.length)]
  return (
    <group position={[x, FLOOR, z]} rotation={[0, yaw, 0]}>
      {[1, -1].map((s) => (
        <mesh key={s} position={[0, 0.42, s * 0.1]}>
          <capsuleGeometry args={[0.072, 0.6, 4, 8]} />
          <meshStandardMaterial color="#2c3040" roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, 0.99, 0]}>
        <capsuleGeometry args={[0.16, 0.36, 6, 12]} />
        <meshStandardMaterial color={cloth} roughness={0.88} />
      </mesh>
      {/* one hand on the top of a seat back, the other on the ticket book */}
      <mesh position={[0, 1.12, 0.2]} rotation={[0.16, 0, 0.08]}>
        <capsuleGeometry args={[0.045, 0.34, 4, 8]} />
        <meshStandardMaterial color={cloth} roughness={0.88} />
      </mesh>
      <mesh position={[0.08, 1.0, -0.19]} rotation={[-0.2, 0, 0.34]}>
        <capsuleGeometry args={[0.045, 0.32, 4, 8]} />
        <meshStandardMaterial color={cloth} roughness={0.88} />
      </mesh>
      <mesh position={[0.2, 0.86, -0.19]} rotation={[0, 0.2, 0.1]}>
        <boxGeometry args={[0.11, 0.03, 0.08]} />
        <meshStandardMaterial color="#c9b489" roughness={0.9} />
      </mesh>
      <Head y={1.34} skin={skin} hair="#1d1712" hat={hat} />
    </group>
  )
}

function Crew({ moving }: { moving: boolean }) {
  const driver = useRef<THREE.Group>(null!)
  const conductor = useRef<THREE.Group>(null!)

  useFrame(({ clock }) => {
    // Everyone takes the road the same way, half a beat apart.
    const t = clock.getElapsedTime()
    const shake = moving ? Math.sin(t * 8) * 0.006 : 0
    driver.current.position.y = shake
    conductor.current.position.y = shake * 1.8
    conductor.current.rotation.z = moving ? Math.sin(t * 2.2) * 0.03 : 0
  })

  return (
    <group>
      {/* driver, hands somewhere near the wheel */}
      <group ref={driver}>
        <Rider x={4.2} z={-0.92} cloth="#33405c" hat="cap" seed={11} />
        {[-0.72, -1.12].map((z) => (
          <mesh
            key={z}
            position={[4.44, 2.44, z]}
            rotation={[0, 0, Math.PI / 2 - 0.5]}
          >
            <capsuleGeometry args={[0.038, 0.28, 4, 8]} />
            <meshStandardMaterial color="#33405c" roughness={0.85} />
          </mesh>
        ))}
      </group>

      {/* the conductor, working the aisle with the ticket book */}
      <group ref={conductor}>
        <Standing x={1.42} z={0.06} cloth="#7a5c34" yaw={1.75} seed={5} />
      </group>

      {/* and the passengers, mostly asleep by Dhulikhel */}
      <Rider
        x={1.84}
        z={seatZ(-1, false)}
        cloth="#a3452f"
        hat="shawl"
        yaw={0.34}
        seed={2}
      />
      <Rider x={1.84} z={seatZ(1, true)} cloth="#2f6b52" hat="topi" seed={3} />
      <Rider x={1.06} z={seatZ(1, false)} cloth="#4a4f8c" yaw={-0.3} seed={4} />
      <Rider x={0.28} z={seatZ(-1, true)} cloth="#8c6f2a" hat="shawl" seed={6} />
      <Rider x={-0.5} z={seatZ(1, false)} cloth="#5b6b3a" hat="topi" seed={7} />
      <Rider x={-2.06} z={seatZ(-1, false)} cloth="#7d3a63" yaw={0.28} seed={8} />
      <Rider x={-2.84} z={seatZ(1, true)} cloth="#356b7d" seed={9} />
      <Rider x={REAR_X} z={REAR_Z[1]} cloth="#6a4a2c" hat="topi" seed={10} />
    </group>
  )
}

/* ------------------------------------------------------------------ *
 * The cabin
 * ------------------------------------------------------------------ */

export function BusInterior({
  moving,
  deck,
}: {
  moving: boolean
  deck: DeckControls
}) {
  const kit = useCabinKit()

  return (
    <group>
      <Shell kit={kit} />
      <Seating kit={kit} />
      <Curtains />
      <Dash deck={deck} moving={moving} />
      <Fittings />
      <WindshieldShrine />
      <Crew moving={moving} />

      {/* The cabin lights itself: warm off the lattice, blue off the coves
          and the strip in the floor throwing amber up the seat backs.
          None of them cast shadows — nothing in here needs them. */}
      <pointLight
        position={[2.6, CEIL - 0.2, 0]}
        intensity={2.4}
        distance={6.5}
        decay={1.3}
        color="#ffd7a8"
      />
      <pointLight
        position={[-1.4, CEIL - 0.2, 0]}
        intensity={2.2}
        distance={6.5}
        decay={1.3}
        color="#ffcf9a"
      />
      <pointLight
        position={[0.8, CEIL - 0.3, 1.2]}
        intensity={2.6}
        distance={5}
        decay={1.4}
        color="#4a80ff"
      />
      <pointLight
        position={[-2.6, CEIL - 0.3, -1.2]}
        intensity={2.6}
        distance={5}
        decay={1.4}
        color="#4a80ff"
      />
      <pointLight
        position={[1.4, FLOOR + 0.34, 0]}
        intensity={1.5}
        distance={3.6}
        decay={1.5}
        color="#ffae4a"
      />
      <pointLight
        position={[-2.4, FLOOR + 0.34, 0]}
        intensity={1.5}
        distance={3.6}
        decay={1.5}
        color="#ffae4a"
      />
    </group>
  )
}

type Triple = [number, number, number]

/** Where the camera sits when you're riding inside rather than watching. */
export const CABIN_VIEWS: Record<
  "cabin" | "deck" | "aisle",
  { pos: Triple; target: Triple }
> = {
  /* stood in the aisle between two rows, looking at the dash */
  cabin: { pos: [1.98, 2.94, 0.02], target: [5.05, 2.5, -0.12] },
  /* close enough to read the index card */
  deck: { pos: [4.3, 2.52, 0.08], target: [5.05, 2.28, 0.42] },
  /* the shot from the back row, straight down the lit aisle */
  aisle: { pos: [-4.02, 2.99, 0], target: [4.4, 2.66, 0] },
}

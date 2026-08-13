"use client"

import { useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"

import { rand } from "@/components/bus/paint"

/** How fast the world slides past when the bus is rolling. */
export const SCROLL_SPEED = 17

/**
 * A row of props that slides past the bus and wraps around, so the drive
 * never runs out of road. `render` gets the index and a stable random.
 */
export function ScrollRow({
  moving,
  z,
  count,
  spacing,
  seed,
  speed = SCROLL_SPEED,
  render,
}: {
  moving: boolean
  z: number
  count: number
  spacing: number
  seed: number
  speed?: number
  render: (i: number, r: number) => React.ReactNode
}) {
  const refs = useRef<(THREE.Group | null)[]>([])
  const span = count * spacing
  const xs = useRef<number[]>(
    Array.from({ length: count }, (_, i) => -span / 2 + i * spacing)
  )

  useFrame((_, dt) => {
    for (let i = 0; i < count; i++) {
      if (moving) {
        xs.current[i] -= dt * speed
        if (xs.current[i] < -span / 2) xs.current[i] += span
      }
      const g = refs.current[i]
      if (g) g.position.x = xs.current[i]
    }
  })

  return (
    <group position={[0, 0, z]}>
      {Array.from({ length: count }, (_, i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el
          }}
        >
          {render(i, rand(i * 3.31 + seed))}
        </group>
      ))}
    </group>
  )
}

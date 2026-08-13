"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import { Loader2, Orbit, Pause, Play } from "lucide-react"

import { NostalgiaPlayer } from "@/components/bus/nostalgia-player"
import { useTapeDeck } from "@/components/bus/use-tape-deck"
import { InstallPrompt } from "@/components/pwa/install-prompt"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const BusScene = dynamic(() => import("@/components/bus/bus-scene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#f4d4a4] to-[#c9a273]">
      <div className="flex items-center gap-2 text-sm text-amber-900/70">
        <Loader2 className="size-4 animate-spin" />
        loading the bus park…
      </div>
    </div>
  ),
})

export function RideExperience() {
  const [moving, setMoving] = useState(true)
  const [orbit, setOrbit] = useState(false)
  // One deck drives both the 3D transport keys and the panel below.
  const deck = useTapeDeck()
  // ?cam=hero|side|front|rear|high|cabin|aisle|deck and ?bare=1 — where the
  // camera starts, used to render the stills. There is nothing to switch
  // once you're here: you get inside by zooming in.
  const [cam, setCam] = useState<string>("hero")
  const [bare, setBare] = useState(false)
  const [inside, setInside] = useState(false)

  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    setCam(p.get("cam") ?? "hero")
    setBare(p.get("bare") === "1")
  }, [])

  return (
    /* fixed inset-0 rather than h-dvh — dvh under-reports in some headless and
       mobile browsers, leaving a strip of background below the canvas. */
    <main className="fixed inset-0 overflow-hidden bg-[#e8c69a]">
      {/* absolute so the canvas fills the frame however dvh resolves */}
      <div className="absolute inset-0">
        {/* not keyed: the scene stays mounted, and the camera is free to
            move from the verge into the cabin without rebuilding the bus */}
        <BusScene
          moving={moving}
          orbit={orbit}
          deck={deck}
          cam={cam}
          onAboard={setInside}
        />
      </div>

      {/* warm vignette so it reads like an old photograph */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(60,30,8,0.35)_100%)]" />

      {bare ? null : (
        <>
          {/* soft scrim to keep the title legible over the road */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-[#f7e0bb]/85 via-[#f7e0bb]/35 to-transparent" />

          {/* title */}
          <div className="pointer-events-none absolute top-0 left-0 p-5 sm:p-8">
            <p className="text-[11px] tracking-[0.3em] text-amber-950/60 uppercase">
              route 3 · valley long-haul
            </p>
            <h1 className="mt-1 text-3xl font-semibold text-amber-950 drop-shadow-sm sm:text-5xl">
              अरनिको यातायात
            </h1>
            <p className="mt-1 max-w-sm text-sm text-amber-950/70">
              Kathmandu – Banepa. Roof loaded, windows half open, the same
              cassette on repeat the whole way up.
            </p>
          </div>

          {/* offer to keep it on the home screen, where it belongs */}
          <InstallPrompt />

          {/* controls */}
          <div className="absolute right-4 bottom-4 left-4 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6 sm:left-auto">
            <NostalgiaPlayer deck={deck} />

            <div className="pointer-events-auto flex gap-2 rounded-xl border border-amber-900/20 bg-[#1b1410]/70 p-1.5 backdrop-blur-md">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setMoving((v) => !v)}
                className="text-amber-100 hover:bg-amber-100/10 hover:text-amber-50"
              >
                {moving ? <Pause /> : <Play />}
                {moving ? "रोक्नु · stop" : "गुडाउनु · drive"}
              </Button>
              {/* orbiting only means anything from outside */}
              {inside ? null : (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setOrbit((v) => !v)}
                  className="text-amber-100 hover:bg-amber-100/10 hover:text-amber-50"
                >
                  <Orbit />
                  {orbit ? "orbit on" : "orbit off"}
                </Button>
              )}
            </div>

            <p
              className={cn(
                "pointer-events-none pr-1 text-[10px] transition-colors",
                inside ? "text-amber-100/80" : "text-amber-950/60"
              )}
            >
              {inside
                ? "सवार · aboard — drag to look around · scroll back out"
                : "drag to orbit · scroll in to get aboard"}
            </p>
          </div>
        </>
      )}
    </main>
  )
}

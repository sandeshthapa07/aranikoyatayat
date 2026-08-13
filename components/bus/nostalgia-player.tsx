"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import {
  ExternalLink,
  Loader2,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from "lucide-react"

import { clock, trackLabel, type TapeDeck } from "@/components/bus/use-tape-deck"

/**
 * The player panel: artwork, what's on, and the transport. The video itself
 * is clipped out of sight — this is a tape deck, you're meant to listen to
 * it — but it stays mounted at full size, because the YouTube player is
 * unreliable at a couple of pixels square, and because browsers only let
 * audio start from a real click.
 */
export function NostalgiaPlayer({
  deck: {
    hostRef,
    meter,
    loaded,
    ready,
    playing,
    error,
    toggle,
    next,
    prev,
    seekTo,
    watchUrl,
    ...track
  },
}: {
  deck: TapeDeck
}) {
  /* The counter lives in a ref so the 3D scene isn't re-rendered twice a
     second. Only this panel wants it as state, so it reads it here. */
  const [{ elapsed, duration }, setAt] = useState({ elapsed: 0, duration: 0 })

  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => setAt({ ...meter.current }), 400)
    return () => window.clearInterval(id)
  }, [playing, meter])

  const played = duration ? Math.min(1, elapsed / duration) : 0
  const title = trackLabel({ loaded, ready, ...track })
  const spooling = loaded && !ready

  return (
    <div className="pointer-events-auto relative w-[min(94vw,27rem)] rounded-[1.9rem] border border-white/10 bg-[#1b1410]/85 p-2.5 text-amber-50 shadow-2xl shadow-black/50 backdrop-blur-md">
      {/* the player itself: mounted and playing, but clipped away */}
      <div className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0">
        <div ref={hostRef} className="h-[180px] w-[320px]" />
      </div>

      <div className="flex items-center gap-3">
        {/* artwork */}
        <div className="relative size-14 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-amber-700/60 to-[#2a1a12] ring-1 ring-white/10">
          {track.id ? (
            <Image
              src={`https://i.ytimg.com/vi/${track.id}/mqdefault.jpg`}
              alt=""
              fill
              sizes="56px"
              className="object-cover"
              unoptimized
            />
          ) : (
            <Music2 className="absolute inset-0 m-auto size-5 text-amber-200/70" />
          )}
        </div>

        {/* what's on */}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] leading-tight font-semibold">
            {title}
          </p>
          <p className="mt-0.5 truncate text-xs text-amber-100/55">
            {track.author || "the tape deck up front"}
          </p>

          {/* how far in */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(elapsed)}
            aria-valuetext={`${clock(elapsed)} of ${clock(duration)}`}
            onClick={(e) => {
              const box = e.currentTarget.getBoundingClientRect()
              seekTo((e.clientX - box.left) / box.width)
            }}
            onKeyDown={(e) => {
              if (!duration) return
              if (e.key === "ArrowRight") seekTo(played + 10 / duration)
              if (e.key === "ArrowLeft") seekTo(played - 10 / duration)
            }}
            className="group mt-2 cursor-pointer py-1.5 outline-none"
          >
            <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-amber-100/80 transition-[width] duration-300 group-hover:bg-amber-300"
                style={{ width: `${played * 100}%` }}
              />
            </div>
          </div>
          <p className="text-[11px] tabular-nums text-amber-100/45">
            {clock(elapsed)} / {duration ? clock(duration) : "–:––"}
          </p>
        </div>

        {/* transport */}
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous track"
            className="grid size-8 place-items-center rounded-full text-amber-100/80 transition hover:bg-white/10 hover:text-amber-50"
          >
            <SkipBack className="size-4 fill-current" />
          </button>
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause" : "Play"}
            className="grid size-12 place-items-center rounded-full bg-white text-[#1b1410] shadow-lg shadow-black/30 transition hover:scale-105 hover:bg-amber-50 active:scale-95"
          >
            {spooling ? (
              <Loader2 className="size-5 animate-spin" />
            ) : playing ? (
              <Pause className="size-5 fill-current" />
            ) : (
              <Play className="size-5 translate-x-px fill-current" />
            )}
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next track"
            className="grid size-8 place-items-center rounded-full text-amber-100/80 transition hover:bg-white/10 hover:text-amber-50"
          >
            <SkipForward className="size-4 fill-current" />
          </button>
          <a
            href={watchUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Open the playlist on YouTube Music"
            className="grid size-8 place-items-center rounded-full text-amber-100/50 transition hover:bg-white/10 hover:text-amber-50"
          >
            <ExternalLink className="size-3.5" />
          </a>
        </div>
      </div>

      {error ? (
        <p className="mt-2 px-1 text-[11px] text-amber-300/80">{error}</p>
      ) : null}
    </div>
  )
}

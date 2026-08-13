"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/* ------------------------------------------------------------------ *
 * The tape deck: a YouTube playlist driven like a cassette player.
 *
 * The playlist is loaded through the IFrame Player API rather than a
 * plain embed, because that is what makes the transport keys real —
 * previous/next actually change the song, and the deck can report the
 * track it is on so the cassette label and the counter stay honest.
 * ------------------------------------------------------------------ */

/* The ride playlist. Loaded by id alone — with listType "playlist" the
   player picks the first track itself, so nothing here has to name it. */
const PLAYLIST_ID = "PLbykZ7ZGW9j8"

export const WATCH_URL = `https://music.youtube.com/playlist?list=${PLAYLIST_ID}`

type YTPlayer = {
  playVideo(): void
  pauseVideo(): void
  nextVideo(): void
  previousVideo(): void
  seekTo(seconds: number, allowSeekAhead: boolean): void
  getCurrentTime(): number
  getDuration(): number
  getPlaylist(): string[] | null
  getPlaylistIndex(): number
  getVideoData(): { video_id: string; title: string; author: string }
  setLoop(loop: boolean): void
  mute(): void
  unMute(): void
  destroy(): void
}

type YTEvent = { target: YTPlayer; data: number }

type YTNamespace = {
  Player: new (
    el: HTMLElement,
    opts: {
      width?: string | number
      height?: string | number
      playerVars?: Record<string, string | number>
      events?: {
        onReady?: (e: YTEvent) => void
        onStateChange?: (e: YTEvent) => void
        onError?: (e: YTEvent) => void
      }
    }
  ) => YTPlayer
}

declare global {
  interface Window {
    YT?: YTNamespace & { loaded?: number }
    onYouTubeIframeAPIReady?: () => void
  }
}

let apiPromise: Promise<YTNamespace> | null = null

/** Loads the IFrame API once per page, whenever the tape is first pressed. */
function loadApi() {
  if (apiPromise) return apiPromise
  apiPromise = new Promise<YTNamespace>((resolve, reject) => {
    if (window.YT?.Player) {
      resolve(window.YT)
      return
    }
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      if (window.YT?.Player) resolve(window.YT)
      else reject(new Error("YouTube IFrame API loaded without a Player"))
    }
    const script = document.createElement("script")
    script.src = "https://www.youtube.com/iframe_api"
    script.async = true
    script.onerror = () => reject(new Error("Could not reach YouTube"))
    document.head.appendChild(script)
  }).catch((err) => {
    apiPromise = null
    throw err
  })
  return apiPromise
}

/** Continuous values live in a ref, so the whole scene isn't re-rendered
 *  twice a second just to move a progress bar. */
export type DeckMeter = { elapsed: number; duration: number }

export type TapeDeck = ReturnType<typeof useTapeDeck>

const PLAYING = 1
const BUFFERING = 3

export function useTapeDeck() {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const playerRef = useRef<YTPlayer | null>(null)
  const meter = useRef<DeckMeter>({ elapsed: 0, duration: 0 })

  const [loaded, setLoaded] = useState(false)
  const [ready, setReady] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [track, setTrack] = useState({
    index: 0,
    count: 0,
    title: "",
    author: "",
    /** Video id of the track playing, which is also where its artwork is. */
    id: "",
  })

  const sync = useCallback((p: YTPlayer) => {
    const data = p.getVideoData?.()
    setTrack({
      index: p.getPlaylistIndex?.() ?? 0,
      count: p.getPlaylist?.()?.length ?? 0,
      title: data?.title ?? "",
      author: data?.author ?? "",
      id: data?.video_id ?? "",
    })
  }, [])

  /** Mount the player. Called from a click, so the audio is allowed to start. */
  const start = useCallback(() => {
    if (playerRef.current || !hostRef.current) return
    setLoaded(true)
    setError(null)
    const host = hostRef.current
    loadApi()
      .then((YT) => {
        if (!host.isConnected) return
        host.replaceChildren()
        const mount = document.createElement("div")
        host.appendChild(mount)
        playerRef.current = new YT.Player(mount, {
          width: "100%",
          height: "100%",
          playerVars: {
            listType: "playlist",
            list: PLAYLIST_ID,
            autoplay: 1,
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              setReady(true)
              e.target.setLoop?.(true)
              e.target.playVideo()
              sync(e.target)
            },
            onStateChange: (e) => {
              setPlaying(e.data === PLAYING || e.data === BUFFERING)
              sync(e.target)
            },
            onError: () =>
              setError("YouTube would not play that track — try the next one."),
          },
        })
      })
      .catch(() => {
        setLoaded(false)
        setError("No connection to YouTube — the tape stays silent.")
      })
  }, [sync])

  /* Tape counter. Only ticks while something is playing. */
  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => {
      const p = playerRef.current
      if (!p) return
      meter.current.elapsed = p.getCurrentTime?.() ?? 0
      meter.current.duration = p.getDuration?.() ?? 0
    }, 400)
    return () => window.clearInterval(id)
  }, [playing])

  useEffect(
    () => () => {
      playerRef.current?.destroy?.()
      playerRef.current = null
    },
    []
  )

  const play = useCallback(() => {
    if (!playerRef.current) start()
    else playerRef.current.playVideo()
  }, [start])

  const pause = useCallback(() => playerRef.current?.pauseVideo(), [])

  const toggle = useCallback(() => {
    if (!playerRef.current) start()
    else if (playing) playerRef.current.pauseVideo()
    else playerRef.current.playVideo()
  }, [playing, start])

  const next = useCallback(() => {
    if (!playerRef.current) start()
    else playerRef.current.nextVideo()
  }, [start])

  const prev = useCallback(() => {
    if (!playerRef.current) start()
    else playerRef.current.previousVideo()
  }, [start])

  /** Spooling: nudge along the current song rather than changing it. */
  const seek = useCallback((delta: number) => {
    const p = playerRef.current
    if (!p) return
    const at = Math.max(0, (p.getCurrentTime?.() ?? 0) + delta)
    p.seekTo(at, true)
    meter.current.elapsed = at
  }, [])

  /** Drop the needle somewhere in the song — 0 is the start, 1 the end. */
  const seekTo = useCallback((fraction: number) => {
    const p = playerRef.current
    const span = p?.getDuration?.() ?? 0
    if (!p || !span) return
    const at = Math.max(0, Math.min(span, span * fraction))
    p.seekTo(at, true)
    meter.current.elapsed = at
  }, [])

  const restart = useCallback(() => {
    playerRef.current?.seekTo(0, true)
    meter.current.elapsed = 0
  }, [])

  /** Pop the cassette out: tear the player down and go quiet. */
  const eject = useCallback(() => {
    playerRef.current?.destroy?.()
    playerRef.current = null
    hostRef.current?.replaceChildren()
    meter.current = { elapsed: 0, duration: 0 }
    setLoaded(false)
    setReady(false)
    setPlaying(false)
    setTrack({ index: 0, count: 0, title: "", author: "", id: "" })
  }, [])

  const toggleMute = useCallback(() => {
    const p = playerRef.current
    if (!p) return
    setMuted((m) => {
      if (m) p.unMute()
      else p.mute()
      return !m
    })
  }, [])

  return {
    hostRef,
    meter,
    loaded,
    ready,
    playing,
    muted,
    error,
    ...track,
    play,
    pause,
    toggle,
    next,
    prev,
    seek,
    seekTo,
    restart,
    eject,
    toggleMute,
    watchUrl: WATCH_URL,
  }
}

/** State labels the deck shows when there is no track title yet. */
export function trackLabel(deck: {
  loaded: boolean
  ready: boolean
  title: string
  index: number
}) {
  if (deck.title) return deck.title
  if (!deck.loaded) return "साइड A · press play"
  if (!deck.ready) return "spooling up…"
  return `track ${deck.index + 1}`
}

export function clock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, "0")}`
}

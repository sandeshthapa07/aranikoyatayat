"use client"

import { useState, useSyncExternalStore } from "react"
import { Download, Share, X } from "lucide-react"

import { Button } from "@/components/ui/button"

/** The event Chromium fires when the app is installable. Not in lib.dom. */
type InstallEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

const DISMISSED = "araniko:install-dismissed"

/* ------------------------------------------------------------------ *
 * The installability signal lives outside React on purpose.
 *
 * `beforeinstallprompt` usually fires before this component has
 * mounted, and the event is single-use — miss it and there is no way to
 * ask for it again. So it is caught at module scope and handed to React
 * through a store instead.
 * ------------------------------------------------------------------ */

let captured: InstallEvent | null = null
let installed = false
const listeners = new Set<() => void>()

function announce() {
  for (const l of listeners) l()
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    // Without this the browser shows its own bar and takes the event.
    e.preventDefault()
    captured = e as InstallEvent
    announce()
  })
  window.addEventListener("appinstalled", () => {
    captured = null
    installed = true
    announce()
  })
}

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  return () => listeners.delete(onChange)
}

/** Already running from the home screen — iOS never adopted display-mode. */
function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as { standalone?: boolean }).standalone === true
  )
}

function isIOSSafari() {
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) &&
    !/crios|fxios/i.test(navigator.userAgent)
  )
}

/**
 * Offers the ride as an installed app.
 *
 * Two platforms, two different jobs: Chromium hands over an event we can
 * turn into a real install button, and iOS has no such event at all —
 * there you can only point at where the button is. Neither shows once
 * the app is already on the home screen.
 */
export function InstallPrompt() {
  const canInstall = useSyncExternalStore(
    subscribe,
    () => captured !== null && !installed,
    () => false
  )
  const standalone = useSyncExternalStore(
    subscribe,
    () => isStandalone() || installed,
    () => true
  )
  const ios = useSyncExternalStore(subscribe, isIOSSafari, () => false)
  /* Read once rather than watched: nothing else writes it, and during
     hydration the standalone snapshot has already sent us home. */
  const [dismissed, setDismissed] = useState(
    () =>
      typeof window !== "undefined" && localStorage.getItem(DISMISSED) === "1"
  )

  const dismiss = () => {
    localStorage.setItem(DISMISSED, "1")
    setDismissed(true)
  }

  const install = async () => {
    const event = captured
    if (!event) return
    await event.prompt()
    await event.userChoice
    // Spent either way — prompting the same event twice throws.
    captured = null
    announce()
  }

  if (standalone || dismissed) return null
  if (!canInstall && !ios) return null

  return (
    <div className="pointer-events-auto absolute top-4 right-4 flex max-w-60 items-start gap-1.5 rounded-xl border border-amber-900/20 bg-[#1b1410]/70 p-1.5 backdrop-blur-md sm:top-6 sm:right-6">
      {canInstall ? (
        <Button
          size="sm"
          variant="ghost"
          onClick={install}
          className="text-amber-100 hover:bg-amber-100/10 hover:text-amber-50"
        >
          <Download />
          राख्नु · install
        </Button>
      ) : (
        <p className="px-2 py-1.5 text-[11px] leading-snug text-amber-100/80">
          <Share className="mr-1 inline size-3 align-[-2px]" />
          Share → “Add to Home Screen” to keep the ride on your phone.
        </p>
      )}
      <button
        onClick={dismiss}
        aria-label="Dismiss"
        className="rounded-md p-1.5 text-amber-100/60 hover:bg-amber-100/10 hover:text-amber-50"
      >
        <X className="size-3.5" />
      </button>
    </div>
  )
}

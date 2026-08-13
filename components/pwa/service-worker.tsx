"use client"

import { useEffect } from "react"

/**
 * Registers the worker once the page has settled. Deliberately after
 * load: the scene is doing its heaviest work in the first second, and
 * the precache would be competing with it for the same connection.
 *
 * Dev is skipped — the worker would serve yesterday's build back over
 * whatever you just changed.
 */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return
    if (!("serviceWorker" in navigator)) return

    const register = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => {
          /* No worker means no offline copy — the app is otherwise fine. */
        })
    }

    if (document.readyState === "complete") {
      register()
      return
    }
    window.addEventListener("load", register)
    return () => window.removeEventListener("load", register)
  }, [])

  return null
}

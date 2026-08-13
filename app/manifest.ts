import type { MetadataRoute } from "next"

/* ------------------------------------------------------------------ *
 * What the phone needs to treat this as an app: a name for under the
 * icon, the colours to paint round it while it boots, and where to
 * start. `id` is pinned so a later change of start_url doesn't read as
 * a different app and strand everyone's installed copy.
 * ------------------------------------------------------------------ */

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "अरनिको यातायात · Araniko Yatayat",
    // What actually fits under a home-screen icon.
    short_name: "अरनिको",
    description:
      "A 3D Nepali bus on the Kathmandu–Banepa road, with the song that made those rides.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    /* the dust the scene sits on, and the teal off the bodywork */
    background_color: "#e8c69a",
    theme_color: "#14898d",
    categories: ["entertainment", "travel", "games"],
    lang: "ne",
    dir: "ltr",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      /* full-bleed, for the launchers that crop icons to their own shape */
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    /* Long-press the installed icon and these are what you get. It is as
       close to a home-screen widget as the web platform goes on a phone. */
    shortcuts: [
      {
        name: "गुडाउनु · Ride",
        short_name: "Ride",
        description: "Straight into the drive from the verge.",
        url: "/?cam=hero",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "सवार · Aboard",
        short_name: "Aboard",
        description: "Start in the cabin with the tape deck.",
        url: "/?cam=cabin",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "तस्बिरहरू · Stills",
        short_name: "Stills",
        description: "The rendered views of the bus.",
        url: "/stills",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
    /* Android shows these on the install card instead of a bare icon. */
    screenshots: [
      {
        src: "/renders/hero.png",
        sizes: "2400x1500",
        type: "image/png",
        form_factor: "wide",
        label: "The bus on the road through the paddy",
      },
      {
        src: "/renders/side.png",
        sizes: "2400x1500",
        type: "image/png",
        form_factor: "wide",
        label: "Painted name, stripes and the loaded rack",
      },
    ],
  }
}

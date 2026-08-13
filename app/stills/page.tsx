import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Stills · अरनिको यातायात",
  description: "Rendered views of the Araniko Yatayat bus.",
}

/* Captured from the live scene at /?cam=<name>&bare=1 */
const STILLS = [
  {
    file: "hero",
    title: "तीन-चौथाई · three-quarter",
    note: "The angle you see it from as it pulls up.",
  },
  {
    file: "side",
    title: "छेउ · full profile",
    note: "Painted name, stripes, and the loaded rack.",
  },
  {
    file: "front",
    title: "अगाडि · head-on",
    note: "Route board, prayer flags, decorated bumper.",
  },
  {
    file: "rear",
    title: "पछाडि · from behind",
    note: "फेरि भेटौंला — the line on every rear panel.",
  },
  {
    file: "high",
    title: "माथिबाट · from above",
    note: "Sacks, tin trunks, the spare tyre, and everyone riding on top.",
  },
  {
    file: "paddy",
    title: "रोपाइँ · out in the plots",
    note: "Transplanting, and the walk back under a doko.",
  },
  {
    file: "cut",
    title: "पहिरो छेउ · the hill side",
    note: "The hill flank: rock cuts, the falls coming over them, terraces above.",
  },
]

export default function StillsPage() {
  return (
    <div className="min-h-dvh bg-[#f6e7cd] px-5 py-10 text-amber-950 sm:px-10">
      <header className="mx-auto max-w-5xl">
        <p className="text-[11px] tracking-[0.3em] uppercase opacity-60">
          renders · 2400 × 1500
        </p>
        <h1 className="mt-1 text-4xl font-semibold">अरनिको यातायात</h1>
        <p className="mt-2 max-w-xl text-sm opacity-70">
          Stills captured straight out of the live scene.{" "}
          <Link href="/" className="underline underline-offset-4">
            Go for the ride instead →
          </Link>
        </p>
      </header>

      <div className="mx-auto mt-10 grid max-w-5xl gap-8">
        {STILLS.map((s) => (
          <figure key={s.file}>
            <div className="overflow-hidden rounded-2xl border border-amber-900/20 shadow-lg shadow-amber-950/10">
              <Image
                src={`/renders/${s.file}.png`}
                alt={s.title}
                width={2400}
                height={1500}
                className="h-auto w-full"
                priority={s.file === "hero"}
              />
            </div>
            <figcaption className="mt-2 flex flex-wrap items-baseline gap-x-3">
              <span className="text-sm font-medium">{s.title}</span>
              <span className="text-xs opacity-60">{s.note}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}

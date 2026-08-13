import type { Metadata } from "next"

import { RideExperience } from "@/components/bus/ride-experience"

export const metadata: Metadata = {
  title: "अरनिको यातायात · Araniko Yatayat",
  description:
    "A 3D Nepali bus on the Kathmandu–Banepa road, with the song that made those rides.",
}

export default function Page() {
  return <RideExperience />
}

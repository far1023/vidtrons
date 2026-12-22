"use client"

import { AgendaPanel } from "@/components/display/agenda-panel"
import { BrandingLogos } from "@/components/display/branding-logos"
import { HeaderBar } from "@/components/display/header-bar"
import { LobbyBackground } from "@/components/display/lobby-background"
import { MakroEkonomiPanel } from "@/components/display/makro-ekonomi-panel"
import {
  MusicConfirmToast,
  MusicPlayer,
} from "@/components/display/music-player"
import { PengumumanPanel } from "@/components/display/pengumuman-panel"
import { PromoPanel } from "@/components/display/promo-panel"
import { RunningText } from "@/components/display/running-text"
import { VideoPanel } from "@/components/display/video-panel"
import { WaktuPanel } from "@/components/display/waktu-panel"
import { useDisplayData } from "@/hooks/use-display-data"
import { useMidnightRefresh } from "@/hooks/use-midnight-refresh"
import { useMusicPlayer } from "@/hooks/use-music-player"
import { usePrayerWeather } from "@/hooks/use-prayer-weather"
import { buildAirQualityAdvisory } from "@/lib/air-quality"
import { buildSkpReminder } from "@/lib/skp-reminder"
import { useMemo } from "react"

// Client component: only NEXT_PUBLIC_* env vars are available here.
const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY || ""
const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "ap1"

/** The only component that knows the grid. Panels fill their cell. */
export default function DisplayPage() {
  useMidnightRefresh()
  const { data } = useDisplayData({ pusherKey, pusherCluster })
  const prayerWeather = usePrayerWeather()
  const musicPlayer = useMusicPlayer(data?.music)
  // The page reloads at midnight, so the reminder window is re-evaluated daily.
  const skpReminder = useMemo(() => buildSkpReminder(), [])
  const pengumumanItems = useMemo(
    () =>
      skpReminder
        ? [skpReminder, ...(data?.pengumuman ?? [])]
        : data?.pengumuman,
    [skpReminder, data?.pengumuman]
  )

  return (
    <div className="relative isolate grid h-screen w-screen grid-rows-[var(--rows-screen)] overflow-hidden bg-[#fff9f4] text-[var(--c-text)]">
      {/* Background SVG Gradient from bg.html */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        role="img"
        aria-label="Untitled blend"
      >
        <LobbyBackground className="h-full w-full" />
      </div>
      <HeaderBar
        nama={data?.setting.namaInstansi}
        slogan={data?.setting.slogan}
        logoUrl="/images/logos.png"
      />

      <main className="relative isolate z-0 grid min-h-0 grid-cols-[var(--cols-main)] gap-[var(--gap)] px-[var(--pad-x)] py-[var(--gap)]">
        <section className="grid min-h-0 grid-rows-[var(--rows-left)] gap-[var(--gap)]">
          <WaktuPanel prayerWeather={prayerWeather} />
          <div className="flex min-h-0 flex-col gap-[var(--gap)]">
            <PromoPanel items={data?.promo} />
            <BrandingLogos />
          </div>
        </section>

        <section className="grid min-h-0 grid-rows-[var(--rows-center)] gap-[var(--gap)]">
          <VideoPanel playlist={data?.video} />
          <MakroEkonomiPanel
            items={data?.makroEkonomi}
            qrUrl={data?.setting.makroQrUrl}
            qrLabel={data?.setting.makroQrLabel}
          />
        </section>

        <section className="grid min-h-0 grid-rows-[var(--rows-right)] gap-[var(--gap)]">
          {/* Gray parent card (Jira-style column); announcement content = child */}
          <div className="flex min-h-0 flex-col rounded-2xl bg-white/45 p-[var(--pad)] shadow-[0_8px_30px_-12px_rgba(6,78,59,0.25)] ring-1 ring-white/70">
            <PengumumanPanel items={pengumumanItems} className="flex-1" />
          </div>
          {/* Card parent putih; isi agenda = child */}
          <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl bg-white/80 py-[var(--pad)] shadow-[0_8px_30px_-12px_rgba(6,78,59,0.25)] ring-1 ring-black/5">
            <AgendaPanel items={data?.agenda} className="flex-1" />
          </div>
        </section>
      </main>

      <RunningText
        items={data?.runningText}
        extraMessages={[buildAirQualityAdvisory(prayerWeather.airQuality)]}
        music={
          musicPlayer.activeTrack
            ? {
                title: musicPlayer.activeTitle,
                consent: musicPlayer.consent,
                isPlaying: musicPlayer.isPlaying,
                onConfirm: musicPlayer.confirm,
                onReject: musicPlayer.reject,
                onPlay: musicPlayer.tryPlay,
                onPause: musicPlayer.pause,
                onStop: musicPlayer.stop,
              }
            : null
        }
      />
      <MusicConfirmToast player={musicPlayer} />
      {musicPlayer.isConfirmed && <MusicPlayer player={musicPlayer} />}
    </div>
  )
}

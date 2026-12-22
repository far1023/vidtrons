"use client"

import { Disc3, Pause, Play, Square } from "lucide-react"
import type { MusicConsent } from "@/hooks/use-music-player"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { labels } from "@/lib/labels"
import { Marquee } from "@/components/display/marquee"
import { cn } from "@/lib/utils"

export type RunningTextMusicStatus = {
  title: string
  consent: MusicConsent
  isPlaying: boolean
  onConfirm: () => void
  onReject: () => void
  onPlay: () => void
  onPause: () => void
  onStop: () => void
}

export type RunningTextProps = {
  items?: { id?: number; isi: string }[]
  className?: string
  /** Text movement speed (px per second) */
  speed?: number
  /** Extra automatic messages (e.g. air quality info), appended after the items */
  extraMessages?: (string | null | undefined)[]
  /** Optional background music status shown on the right end of the bar */
  music?: RunningTextMusicStatus | null
}

export function RunningText({
  items,
  className,
  speed = 90,
  extraMessages,
  music,
}: RunningTextProps) {
  const base = items?.length ? items.map((item) => item.isi) : []
  const extras = (extraMessages ?? []).filter((m): m is string => Boolean(m))
  const messages = [...base, ...extras]
  if (!messages.length) messages.push(labels.runningText.placeholder)

  return (
    <div
      className={cn(
        "relative isolate z-10 flex min-h-0 items-stretch overflow-hidden whitespace-nowrap select-none",
        "bg-linear-to-r from-emerald-950 via-emerald-900 to-teal-900 text-[clamp(1.05rem,1.35vw,1.4rem)] font-medium text-white",
        className
      )}
      style={{ contain: "paint" }}
    >
      {/* Label fixed on the left */}
      <div className="relative z-10 flex shrink-0 items-center gap-2.5 bg-emerald-500 px-5 text-[clamp(0.9rem,1.1vw,1.35rem)] font-black tracking-widest uppercase shadow-[8px_0_16px_-4px_rgba(0,0,0,0.35)] sm:px-7">
        Info
      </div>

      {/*
        Setiap pesan diikuti pemisah (termasuk yang terakhir), jadi sambungan
        antar putaran terlihat sama dengan sambungan antar pesan.
      */}
      <Marquee speed={speed} className="flex-1">
        {messages.map((isi, index) => (
          <span key={index} className="flex shrink-0 items-center">
            <span>{isi}</span>
            <span className="mx-[var(--pad-x)] text-[1.1em] font-bold text-emerald-300">
              {labels.runningText.pemisah}
            </span>
          </span>
        ))}
      </Marquee>

      {music && (
        <div className="relative z-10 flex shrink-0 items-center border-l border-white/15 bg-emerald-950/80 px-4 text-[clamp(0.8rem,0.95vw,1.1rem)] shadow-[-8px_0_16px_-4px_rgba(0,0,0,0.3)] sm:px-5">
          <Popover>
            <PopoverTrigger
              aria-label="Pemutar musik"
              className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-0.5 text-emerald-100 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:outline-none"
            >
              <Disc3
                className={cn(
                  "size-[1.1em] shrink-0 text-emerald-300",
                  music.isPlaying && "animate-spin"
                )}
                style={
                  music.isPlaying ? { animationDuration: "4s" } : undefined
                }
              />
            </PopoverTrigger>
            <PopoverContent
              side="top"
              align="end"
              sideOffset={8}
              className="w-60 gap-3 p-3.5"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600/10 text-emerald-700">
                  <Disc3
                    className={cn(
                      "size-5",
                      music.isPlaying && "animate-spin"
                    )}
                    style={
                      music.isPlaying ? { animationDuration: "4s" } : undefined
                    }
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {music.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {music.consent === "accepted"
                      ? music.isPlaying
                        ? "Memainkan"
                        : "Dijeda"
                      : music.consent === "rejected"
                        ? "Ditolak"
                        : "Konfirmasi"}
                  </p>
                </div>
              </div>
              {music.consent === "accepted" ? (
                <div className="flex items-center gap-2">
                  {music.isPlaying ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={music.onPause}
                    >
                      <Pause className="mr-1.5 size-4" />
                      Jeda
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="default"
                      size="sm"
                      className="flex-1"
                      onClick={music.onPlay}
                    >
                      <Play className="mr-1.5 size-4" />
                      Putar
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={music.onStop}
                  >
                    <Square className="mr-1.5 size-4" />
                    Stop
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    className="flex-1"
                    onClick={music.onConfirm}
                  >
                    <Play className="mr-1.5 size-4" />
                    Putar
                  </Button>
                  {music.consent === "pending" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={music.onReject}
                    >
                      Tolak
                    </Button>
                  )}
                </div>
              )}
            </PopoverContent>
          </Popover>
        </div>
      )}
    </div>
  )
}

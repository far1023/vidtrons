"use client"

import { useEffect } from "react"
import { Disc3 } from "lucide-react"
import { toast } from "sonner"
import type { useMusicPlayer } from "@/hooks/use-music-player"

const AUTOPLAY_TOAST_ID = "lobby-music-autoplay"

export type MusicPlayerProps = {
  player: ReturnType<typeof useMusicPlayer>
}

/**
 * Hidden <audio> element paired with a Smart TV autoplay prompt toast.
 * When the browser blocks unmuted autoplay, a toast with a rotating disc
 * prompts for any remote key press, click, or button action to start audio.
 */
export function MusicPlayer({ player }: MusicPlayerProps) {
  const {
    audioRef,
    activeUrl,
    activeTitle,
    useElementFallback,
    isSingle,
    blockedByAutoplay,
    tryPlay,
    handleLoadedData,
    handleEnded,
    handleError,
    handlePlay,
    handlePause,
  } = player

  useEffect(() => {
    if (!blockedByAutoplay || !activeUrl) {
      toast.dismiss(AUTOPLAY_TOAST_ID)
      return
    }

    toast(activeTitle, {
      id: AUTOPLAY_TOAST_ID,
      description: "Tekan OK di remote atau klik untuk memutar.",
      duration: Infinity,
      icon: (
        <Disc3
          className="size-4 animate-spin text-emerald-600"
          style={{ animationDuration: "3s" }}
        />
      ),
      action: {
        label: "Putar",
        onClick: () => tryPlay(),
      },
    })

    return () => {
      toast.dismiss(AUTOPLAY_TOAST_ID)
    }
  }, [blockedByAutoplay, activeUrl, activeTitle, tryPlay])

  if (!activeUrl || !useElementFallback) return null

  return (
    <audio
      ref={audioRef}
      src={activeUrl}
      autoPlay
      loop={isSingle}
      preload="auto"
      tabIndex={-1}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 size-px opacity-0"
      onLoadedData={handleLoadedData}
      onPlay={handlePlay}
      onPause={handlePause}
      onEnded={handleEnded}
      onError={handleError}
    />
  )
}

"use client"

import { useEffect } from "react"
import { Disc3 } from "lucide-react"
import { toast } from "sonner"
import type { useMusicPlayer } from "@/hooks/use-music-player"

const CONFIRM_TOAST_ID = "lobby-music-confirm"

export type MusicConfirmToastProps = {
  player: ReturnType<typeof useMusicPlayer>
}

/**
 * Prompts the user to confirm before any music asset is fetched or played.
 * Dismissed automatically once the user accepts or rejects.
 */
export function MusicConfirmToast({ player }: MusicConfirmToastProps) {
  const { activeUrl, activeTitle, consent, confirm, reject } = player

  useEffect(() => {
    if (!activeUrl || consent !== "pending") {
      toast.dismiss(CONFIRM_TOAST_ID)
      return
    }

    toast(activeTitle, {
      id: CONFIRM_TOAST_ID,
      description: "Putar musik latar?",
      duration: Infinity,
      icon: <Disc3 className="size-4 text-emerald-600" />,
      action: {
        label: "Putar",
        onClick: () => confirm(),
      },
      cancel: {
        label: "Tolak",
        onClick: () => reject(),
      },
    })

    return () => {
      toast.dismiss(CONFIRM_TOAST_ID)
    }
  }, [activeUrl, activeTitle, consent, confirm, reject])

  return null
}

export type MusicPlayerProps = {
  player: ReturnType<typeof useMusicPlayer>
}

/**
 * Rendered only after user confirmation. Keeps <audio> fallback off-screen
 * without display:none so Smart TVs do not suspend it.
 */
export function MusicPlayer({ player }: MusicPlayerProps) {
  const {
    audioRef,
    activeUrl,
    isConfirmed,
    useElementFallback,
    isSingle,
    handleLoadedData,
    handleEnded,
    handleError,
    handlePlay,
    handlePause,
  } = player

  if (!isConfirmed || !activeUrl || !useElementFallback) return null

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

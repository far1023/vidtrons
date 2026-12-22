"use client"

import { useCallback, useEffect, useReducer, useRef, useState } from "react"

export type MusicItem = {
  id?: number
  judul?: string
  url: string
  urutan?: number
}

const FAILED_COOLDOWN_MS = 30_000
const EMPTY_RETRY_MS = 5_000

function titleFromUrl(url: string): string {
  try {
    const pathname = new URL(url).pathname
    const filename = decodeURIComponent(pathname.split("/").pop() || "")
    const clean = filename.replace(/\.[^.]+$/, "").trim()
    return clean || "Musik"
  } catch {
    return "Musik"
  }
}

export function useMusicPlayer(playlist?: MusicItem[]) {
  const items = (playlist ?? []).filter((item) => item.url)

  const failedRef = useRef<Record<string, number>>({})
  const [currentUrl, setCurrentUrl] = useState<string | null>(null)
  const [, rerender] = useReducer((n: number) => n + 1, 0)
  const audioRef = useRef<HTMLAudioElement>(null)
  const needsReloadRef = useRef(false)
  const manuallyPausedRef = useRef(false)
  const [blockedByAutoplay, setBlockedByAutoplay] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)

  const isPlayable = (url: string) => {
    const failedAt = failedRef.current[url]
    return failedAt === undefined || Date.now() - failedAt > FAILED_COOLDOWN_MS
  }

  const pickNext = (fromUrl: string | null): string | null => {
    if (items.length === 0) return null
    const start = fromUrl ? items.findIndex((i) => i.url === fromUrl) : -1
    for (let step = 1; step <= items.length; step++) {
      const candidate = items[(start + step + items.length) % items.length]
      if (isPlayable(candidate.url)) return candidate.url
    }
    return null
  }

  const activeUrl =
    currentUrl &&
    items.some((i) => i.url === currentUrl) &&
    isPlayable(currentUrl)
      ? currentUrl
      : pickNext(null)

  const activeTrack = activeUrl
    ? (items.find((i) => i.url === currentUrl) ??
      items.find((i) => i.url === activeUrl) ??
      null)
    : null
  const activeTitle =
    activeTrack?.judul?.trim() || (activeUrl ? titleFromUrl(activeUrl) : "Musik")

  const nextUrl = activeUrl ? pickNext(activeUrl) : null
  const isSingle = !nextUrl || nextUrl === activeUrl

  const tryPlay = useCallback(() => {
    const el = audioRef.current
    if (!el) return
    manuallyPausedRef.current = false
    const promise = el.play()
    if (promise) {
      promise
        .then(() => {
          setBlockedByAutoplay(false)
          setIsPlaying(true)
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "NotAllowedError") {
            setBlockedByAutoplay(true)
            setIsPlaying(false)
          }
        })
    }
  }, [])

  const pause = useCallback(() => {
    const el = audioRef.current
    manuallyPausedRef.current = true
    if (el) el.pause()
    setIsPlaying(false)
  }, [])

  const stop = useCallback(() => {
    const el = audioRef.current
    manuallyPausedRef.current = true
    if (el) {
      el.pause()
      el.currentTime = 0
    }
    setIsPlaying(false)
  }, [])

  const fail = (url: string) => {
    console.warn("Musik dilewati (gagal dimuat):", url)
    failedRef.current[url] = Date.now()
    needsReloadRef.current = true
    setIsPlaying(false)
    setCurrentUrl(pickNext(url))
    rerender()
  }

  // Connection restored: retry all tracks that previously failed.
  useEffect(() => {
    const handleOnline = () => {
      failedRef.current = {}
      rerender()
    }
    window.addEventListener("online", handleOnline)
    return () => window.removeEventListener("online", handleOnline)
  }, [])

  // Resume playback when tab/screen becomes visible again.
  useEffect(() => {
    const handleVisible = () => {
      if (!document.hidden && activeUrl && !manuallyPausedRef.current) tryPlay()
    }
    document.addEventListener("visibilitychange", handleVisible)
    return () => document.removeEventListener("visibilitychange", handleVisible)
  }, [activeUrl, tryPlay])

  // Unlock audio on first remote key press or pointer interaction if autoplay was blocked.
  useEffect(() => {
    if (!blockedByAutoplay || !activeUrl) return
    const unlock = () => {
      tryPlay()
    }
    window.addEventListener("pointerdown", unlock, { once: true })
    window.addEventListener("keydown", unlock, { once: true })
    return () => {
      window.removeEventListener("pointerdown", unlock)
      window.removeEventListener("keydown", unlock)
    }
  }, [blockedByAutoplay, activeUrl, tryPlay])

  // All tracks failing: re-check periodically until one is playable.
  useEffect(() => {
    if (items.length === 0 || activeUrl) return
    const timer = setTimeout(rerender, EMPTY_RETRY_MS)
    return () => clearTimeout(timer)
  })

  // Retry a previously failed track when its cooldown expires.
  useEffect(() => {
    if (!activeUrl || !needsReloadRef.current) return
    needsReloadRef.current = false
    const el = audioRef.current
    if (el) {
      el.load()
      tryPlay()
    }
  })

  // Reset playback state when playlist becomes empty.
  useEffect(() => {
    if (!activeUrl) {
      setIsPlaying(false)
      setBlockedByAutoplay(false)
    }
  }, [activeUrl])

  const handleEnded = () => {
    if (!activeUrl) return
    const next = pickNext(activeUrl)
    if (next && next !== activeUrl) {
      setCurrentUrl(next)
    } else if (audioRef.current) {
      audioRef.current.currentTime = 0
      tryPlay()
    }
  }

  return {
    audioRef,
    activeUrl,
    activeTrack,
    activeTitle,
    isSingle,
    isPlaying,
    blockedByAutoplay,
    tryPlay,
    pause,
    stop,
    handleLoadedData: () => {
      if (!manuallyPausedRef.current) tryPlay()
    },
    handleEnded,
    handleError: () => activeUrl && fail(activeUrl),
    handlePlay: () => {
      setIsPlaying(true)
      setBlockedByAutoplay(false)
    },
    handlePause: () => setIsPlaying(false),
  }
}

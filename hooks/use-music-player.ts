"use client"

import { useCallback, useEffect, useReducer, useRef, useState } from "react"

export type MusicItem = {
  id?: number
  judul?: string
  url: string
  urutan?: number
}

export type MusicConsent = "pending" | "accepted" | "rejected"

const FAILED_COOLDOWN_MS = 30_000
const EMPTY_RETRY_MS = 5_000
const PAUSE_RECOVERY_DELAY_MS = 350
const MAX_PAUSE_RECOVERIES = 5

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

type WindowWithWebkitAudio = Window & {
  webkitAudioContext?: typeof AudioContext
}

function getAudioContextClass(): typeof AudioContext | null {
  if (typeof window === "undefined") return null
  return (
    window.AudioContext ??
    (window as WindowWithWebkitAudio).webkitAudioContext ??
    null
  )
}

/**
 * Manages background music playback with explicit user confirmation.
 * No audio asset is fetched or rendered until `confirm()` is called.
 * Uses Web Audio API first (to avoid Tizen's single-HTMLMediaElement lock)
 * and falls back to <audio> if CORS blocks fetch/decode.
 */
export function useMusicPlayer(playlist?: MusicItem[]) {
  const items = (playlist ?? []).filter((item) => item.url)

  const [consent, setConsent] = useState<MusicConsent>("pending")
  const isConfirmed = consent === "accepted"

  const failedRef = useRef<Record<string, number>>({})
  const [currentUrl, setCurrentUrl] = useState<string | null>(null)
  const [, rerender] = useReducer((n: number) => n + 1, 0)

  const [useElementFallback, setUseElementFallback] = useState(false)

  // <audio> fallback refs
  const audioRef = useRef<HTMLAudioElement>(null)
  const needsReloadRef = useRef(false)
  const pauseRecoveryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pauseRecoveryCountRef = useRef(0)

  // Web Audio API refs
  const audioCtxRef = useRef<AudioContext | null>(null)
  const bufferRef = useRef<AudioBuffer | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const startedAtRef = useRef(0)
  const offsetRef = useRef(0)

  const manuallyPausedRef = useRef(false)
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
    ? (items.find((i) => i.url === activeUrl) ?? null)
    : null
  const activeTitle =
    activeTrack?.judul?.trim() || (activeUrl ? titleFromUrl(activeUrl) : "Musik")

  const nextUrl = activeUrl ? pickNext(activeUrl) : null
  const isSingle = !nextUrl || nextUrl === activeUrl

  const clearRecoveryTimer = useCallback(() => {
    if (pauseRecoveryTimerRef.current) {
      clearTimeout(pauseRecoveryTimerRef.current)
      pauseRecoveryTimerRef.current = null
    }
  }, [])

  const stopWebAudioSource = useCallback(() => {
    const src = sourceRef.current
    if (src) {
      src.onended = null
      try {
        src.stop()
      } catch {
        // ignore if already stopped
      }
      src.disconnect()
      sourceRef.current = null
    }
  }, [])

  const ensureAudioContext = useCallback((): AudioContext | null => {
    if (audioCtxRef.current) return audioCtxRef.current
    const Ctx = getAudioContextClass()
    if (!Ctx) return null
    audioCtxRef.current = new Ctx()
    return audioCtxRef.current
  }, [])

  const fail = useCallback(
    (url: string) => {
      console.warn("Musik dilewati (gagal dimuat):", url)
      failedRef.current[url] = Date.now()
      needsReloadRef.current = true
      setIsPlaying(false)
      setCurrentUrl((prev) => {
        const start = prev ? items.findIndex((i) => i.url === prev) : -1
        for (let step = 1; step <= items.length; step++) {
          const candidate = items[(start + step + items.length) % items.length]
          const failedAt = failedRef.current[candidate.url]
          if (
            failedAt === undefined ||
            Date.now() - failedAt > FAILED_COOLDOWN_MS
          ) {
            return candidate.url
          }
        }
        return null
      })
      rerender()
    },
    [items]
  )

  const startWebAudioBuffer = useCallback(
    async (url: string, buffer: AudioBuffer, offsetSeconds: number) => {
      const ctx = ensureAudioContext()
      if (!ctx) return

      if (ctx.state === "suspended") {
        try {
          await ctx.resume()
        } catch {
          // ignore
        }
      }

      if (ctx.state !== "running") {
        setIsPlaying(false)
        return
      }

      stopWebAudioSource()

      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = isSingle
      source.connect(ctx.destination)

      const safeOffset =
        buffer.duration > 0 ? offsetSeconds % buffer.duration : 0

      source.onended = () => {
        if (sourceRef.current !== source) return
        sourceRef.current = null
        if (manuallyPausedRef.current) return
        offsetRef.current = 0
        const next = pickNext(url)
        if (next && next !== url) {
          setCurrentUrl(next)
        } else if (bufferRef.current) {
          void startWebAudioBuffer(url, bufferRef.current, 0)
        }
      }

      startedAtRef.current = ctx.currentTime
      offsetRef.current = safeOffset
      sourceRef.current = source
      source.start(0, safeOffset)
      setIsPlaying(true)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ensureAudioContext, isSingle, stopWebAudioSource]
  )

  const confirm = useCallback(() => {
    manuallyPausedRef.current = false
    // Create/resume AudioContext synchronously inside the user gesture handler.
    const ctx = ensureAudioContext()
    if (ctx && ctx.state === "suspended") {
      void ctx.resume().catch(() => {})
    }
    setConsent("accepted")
  }, [ensureAudioContext])

  const reject = useCallback(() => {
    clearRecoveryTimer()
    manuallyPausedRef.current = true
    stopWebAudioSource()
    bufferRef.current = null
    offsetRef.current = 0
    setIsPlaying(false)
    setConsent("rejected")
  }, [clearRecoveryTimer, stopWebAudioSource])

  const tryPlay = useCallback(() => {
    if (!isConfirmed) {
      confirm()
      return
    }

    clearRecoveryTimer()
    manuallyPausedRef.current = false

    if (!useElementFallback) {
      if (activeUrl && bufferRef.current) {
        void startWebAudioBuffer(activeUrl, bufferRef.current, offsetRef.current)
      } else {
        const ctx = ensureAudioContext()
        if (ctx && ctx.state === "suspended") {
          void ctx.resume().catch(() => {})
        }
      }
      return
    }

    const el = audioRef.current
    if (!el) return
    const promise = el.play()
    if (promise) {
      promise
        .then(() => {
          pauseRecoveryCountRef.current = 0
          setIsPlaying(true)
        })
        .catch(() => {
          setIsPlaying(false)
        })
    }
  }, [
    activeUrl,
    clearRecoveryTimer,
    confirm,
    ensureAudioContext,
    isConfirmed,
    startWebAudioBuffer,
    useElementFallback,
  ])

  const pause = useCallback(() => {
    clearRecoveryTimer()
    manuallyPausedRef.current = true

    if (!useElementFallback) {
      const ctx = audioCtxRef.current
      if (ctx && sourceRef.current) {
        offsetRef.current += Math.max(0, ctx.currentTime - startedAtRef.current)
      }
      stopWebAudioSource()
      setIsPlaying(false)
      return
    }

    const el = audioRef.current
    if (el) el.pause()
    setIsPlaying(false)
  }, [clearRecoveryTimer, stopWebAudioSource, useElementFallback])

  const stop = useCallback(() => {
    clearRecoveryTimer()
    manuallyPausedRef.current = true
    offsetRef.current = 0

    if (!useElementFallback) {
      stopWebAudioSource()
      setIsPlaying(false)
      return
    }

    const el = audioRef.current
    if (el) {
      el.pause()
      el.currentTime = 0
    }
    setIsPlaying(false)
  }, [clearRecoveryTimer, stopWebAudioSource, useElementFallback])

  // Fetch & decode audio only AFTER user confirmation.
  useEffect(() => {
    if (!isConfirmed || useElementFallback || !activeUrl) return

    const ctx = ensureAudioContext()
    if (!ctx) {
      setUseElementFallback(true)
      return
    }

    let cancelled = false
    const controller = new AbortController()
    stopWebAudioSource()
    bufferRef.current = null
    offsetRef.current = 0

    fetch(activeUrl, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.arrayBuffer()
      })
      .then((arrayBuffer) => ctx.decodeAudioData(arrayBuffer))
      .then((decoded) => {
        if (cancelled) return
        bufferRef.current = decoded
        if (!manuallyPausedRef.current) {
          void startWebAudioBuffer(activeUrl, decoded, 0)
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (err instanceof DOMException && err.name === "AbortError") return
        console.warn(
          "Web Audio gagal memuat musik (kemungkinan CORS), beralih ke <audio>:",
          err
        )
        setUseElementFallback(true)
      })

    return () => {
      cancelled = true
      controller.abort()
      stopWebAudioSource()
    }
  }, [
    activeUrl,
    ensureAudioContext,
    isConfirmed,
    startWebAudioBuffer,
    stopWebAudioSource,
    useElementFallback,
  ])

  // Close AudioContext on unmount.
  useEffect(() => {
    return () => {
      stopWebAudioSource()
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
    }
  }, [stopWebAudioSource])

  // Disable remote playback on <audio> fallback element.
  useEffect(() => {
    const el = audioRef.current as
      | (HTMLAudioElement & { disableRemotePlayback?: boolean })
      | null
    if (el) el.disableRemotePlayback = true
  }, [activeUrl, isConfirmed, useElementFallback])

  useEffect(() => clearRecoveryTimer, [activeUrl, clearRecoveryTimer])

  // Connection restored: retry all tracks that previously failed.
  useEffect(() => {
    if (!isConfirmed) return
    const handleOnline = () => {
      failedRef.current = {}
      rerender()
    }
    window.addEventListener("online", handleOnline)
    return () => window.removeEventListener("online", handleOnline)
  }, [isConfirmed])

  // Resume playback when tab/screen becomes visible again.
  useEffect(() => {
    if (!isConfirmed) return
    const handleVisible = () => {
      if (!document.hidden && activeUrl && !manuallyPausedRef.current) tryPlay()
    }
    document.addEventListener("visibilitychange", handleVisible)
    return () => document.removeEventListener("visibilitychange", handleVisible)
  }, [activeUrl, isConfirmed, tryPlay])

  // All tracks failing: re-check periodically until one is playable.
  useEffect(() => {
    if (!isConfirmed || items.length === 0 || activeUrl) return
    const timer = setTimeout(rerender, EMPTY_RETRY_MS)
    return () => clearTimeout(timer)
  })

  // Retry a previously failed track when its cooldown expires (<audio> fallback).
  useEffect(() => {
    if (!isConfirmed || !useElementFallback || !activeUrl || !needsReloadRef.current)
      return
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
      stopWebAudioSource()
      setIsPlaying(false)
    }
  }, [activeUrl, stopWebAudioSource])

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
    consent,
    isConfirmed,
    useElementFallback,
    isSingle,
    isPlaying,
    confirm,
    reject,
    tryPlay,
    pause,
    stop,
    handleLoadedData: () => {
      if (isConfirmed && useElementFallback && !manuallyPausedRef.current)
        tryPlay()
    },
    handleEnded,
    handleError: () => activeUrl && fail(activeUrl),
    handlePlay: () => {
      clearRecoveryTimer()
      pauseRecoveryCountRef.current = 0
      setIsPlaying(true)
    },
    handlePause: () => {
      setIsPlaying(false)
      const el = audioRef.current
      if (
        !isConfirmed ||
        !useElementFallback ||
        !el ||
        el.ended ||
        manuallyPausedRef.current ||
        !activeUrl ||
        pauseRecoveryCountRef.current >= MAX_PAUSE_RECOVERIES
      ) {
        return
      }
      clearRecoveryTimer()
      pauseRecoveryCountRef.current += 1
      pauseRecoveryTimerRef.current = setTimeout(() => {
        if (!manuallyPausedRef.current) tryPlay()
      }, PAUSE_RECOVERY_DELAY_MS)
    },
  }
}

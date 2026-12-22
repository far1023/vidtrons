"use client"

import * as React from "react"
import {
  AlertCircle,
  AlertTriangle,
  ChevronDown,
  Loader2,
  Minus,
  Music,
  Plus,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

export interface MusicFormValues {
  judul: string
  url: string
  /** Stored as a string so the field can be cleared while typing. */
  urutan: string
  isActive: boolean
}

export const EMPTY_MUSIC_VALUES: MusicFormValues = {
  judul: "",
  url: "",
  urutan: "0",
  isActive: true,
}

export type MusicFormErrors = Record<string, string>

export function toMusicPayload(v: MusicFormValues) {
  const urutan = Number.parseInt(v.urutan, 10)
  return {
    judul: v.judul.trim(),
    url: v.url.trim(),
    urutan: Number.isFinite(urutan) && urutan >= 0 ? urutan : 0,
    isActive: v.isActive,
  }
}

export type UrlProblem = { level: "error" | "warning"; message: string }

/**
 * Check the audio URL before submitting. "error" blocks saving because the
 * audio cannot be played directly by the <audio> element.
 */
export function detectUrlProblem(raw: string): UrlProblem | null {
  const value = raw.trim()
  if (!value) return null

  if (!value.startsWith("https://")) {
    return { level: "error", message: "URL harus diawali dengan https://" }
  }

  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    return { level: "error", message: "Format URL tidak valid." }
  }

  const host = parsed.hostname.toLowerCase()
  const isHost = (domain: string) =>
    host === domain || host.endsWith(`.${domain}`)

  if (
    [
      "youtube.com",
      "youtu.be",
      "youtube-nocookie.com",
      "spotify.com",
      "soundcloud.com",
    ].some(isHost)
  ) {
    return {
      level: "error",
      message:
        "Tautan layanan streaming tidak bisa diputar langsung. Gunakan tautan langsung ke file audio MP3, AAC, OGG, atau WAV.",
    }
  }

  if (isHost("drive.google.com")) {
    return {
      level: "warning",
      message:
        "Google Drive sering gagal memutar audio (kuota unduhan dan halaman konfirmasi). Disarankan memakai hosting sendiri.",
    }
  }

  if (!/\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i.test(parsed.pathname)) {
    return {
      level: "warning",
      message:
        "URL tidak berakhiran ekstensi audio umum (.mp3, .aac, .ogg, .wav). Pastikan ini tautan langsung ke file audio.",
    }
  }

  return null
}

export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds)) return "tanpa durasi (siaran langsung)"
  const s = Math.round(totalSeconds)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, "0")
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`
}

export function zodIssuesToErrors(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>
): MusicFormErrors {
  const out: MusicFormErrors = {}
  for (const issue of issues) {
    const key = issue.path[0] !== undefined ? String(issue.path[0]) : ""
    if (key && !out[key]) out[key] = issue.message
  }
  return out
}

export function apiDetailsToErrors(json: unknown): MusicFormErrors {
  const out: MusicFormErrors = {}
  const j = json as { details?: unknown; error?: { details?: unknown } } | null
  const details = j?.details ?? j?.error?.details
  if (Array.isArray(details)) {
    for (const d of details as Array<{ field?: string; message?: string }>) {
      if (d?.field && d.message) out[d.field] = d.message
    }
  }
  return out
}

const PREVIEW_BOX =
  "relative flex min-h-36 w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-lg border bg-muted/40 p-4"

function PreviewAudio({ url }: { url: string }) {
  // Remounted via key={url}, so state is always fresh for a new URL.
  const [status, setStatus] = React.useState<"loading" | "ready" | "error">(
    "loading"
  )
  const [duration, setDuration] = React.useState<number | null>(null)

  return (
    <>
      <div className={PREVIEW_BOX}>
        {status === "error" ? (
          <div className="flex flex-col items-center gap-2 px-4 text-center">
            <AlertCircle className="size-6 text-destructive" />
            <p className="text-sm font-medium text-destructive">
              Audio tidak dapat diputar
            </p>
            <p className="text-xs text-muted-foreground">
              Pastikan URL langsung ke file audio (MP3/AAC/OGG/WAV) dan server
              mengizinkan akses publik.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {status === "loading" ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Memuat metadata audio...</span>
                </>
              ) : (
                <>
                  <Music className="size-4 text-primary" />
                  <span>Audio siap diputar</span>
                </>
              )}
            </div>
            <audio
              src={url}
              controls
              preload="metadata"
              className="w-full"
              onLoadedMetadata={(e) => {
                setDuration(e.currentTarget.duration)
                setStatus("ready")
              }}
              onError={() => setStatus("error")}
            />
          </>
        )}
      </div>

      {duration !== null && status === "ready" && (
        <p className="text-xs text-muted-foreground">
          Durasi {formatDuration(duration)}
        </p>
      )}
    </>
  )
}

function MusicPreview({ url, blocked }: { url: string; blocked: boolean }) {
  const trimmed = url.trim()
  const canPreview = trimmed.startsWith("https://") && !blocked

  return (
    <div className="space-y-1.5">
      <Label className="flex items-center gap-1.5">
        <Music className="size-4 text-muted-foreground" />
        Pratinjau
      </Label>
      {canPreview ? (
        <PreviewAudio key={trimmed} url={trimmed} />
      ) : (
        <div className={PREVIEW_BOX}>
          <Music className="size-8 text-muted-foreground/40" />
          <p className="text-center text-xs text-muted-foreground">
            Pemutar audio akan tampil di sini setelah Anda mengisi URL musik
            yang valid.
          </p>
        </div>
      )}
    </div>
  )
}

interface MusicFormFieldsProps {
  idPrefix: string
  values: MusicFormValues
  onChange: (patch: Partial<MusicFormValues>) => void
  errors: MusicFormErrors
  disabled?: boolean
  judulPlaceholder?: string
}

export function MusicFormFields({
  idPrefix,
  values,
  onChange,
  errors,
  disabled,
  judulPlaceholder = "Contoh: Musik Latar Instrumental",
}: MusicFormFieldsProps) {
  const id = (name: string) => `${idPrefix}-${name}`
  const problem = detectUrlProblem(values.url)
  const urlError =
    errors.url || (problem?.level === "error" ? problem.message : "")

  const urutanNumber = Number.parseInt(values.urutan, 10) || 0
  const stepUrutan = (delta: number) =>
    onChange({ urutan: String(Math.max(0, urutanNumber + delta)) })

  return (
    <div className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor={id("judul")}>
              Judul musik <span className="text-destructive">*</span>
            </Label>
            <Input
              id={id("judul")}
              placeholder={judulPlaceholder}
              value={values.judul}
              onChange={(e) => onChange({ judul: e.target.value })}
              disabled={disabled}
              autoFocus
              autoComplete="off"
              aria-invalid={!!errors.judul}
              aria-describedby={errors.judul ? id("judul-error") : undefined}
            />
            {errors.judul && (
              <p id={id("judul-error")} className="text-xs text-destructive">
                {errors.judul}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={id("url")}>
              URL musik <span className="text-destructive">*</span>
            </Label>
            <Input
              id={id("url")}
              type="url"
              inputMode="url"
              placeholder="https://contoh.go.id/audio/musik.mp3"
              value={values.url}
              onChange={(e) => onChange({ url: e.target.value })}
              onBlur={(e) => onChange({ url: e.target.value.trim() })}
              disabled={disabled}
              autoComplete="off"
              aria-invalid={!!urlError}
              aria-describedby={id("url-hint")}
            />

            <div id={id("url-hint")} className="min-h-4 text-xs">
              {urlError ? (
                <p className="flex items-start gap-1 text-destructive">
                  <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                  {urlError}
                </p>
              ) : problem?.level === "warning" ? (
                <p className="flex items-start gap-1 text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                  {problem.message}
                </p>
              ) : (
                <p className="text-muted-foreground">
                  Tautan langsung ke file MP3, AAC, OGG, atau WAV.
                </p>
              )}
            </div>

            <details className="group rounded-md border bg-muted/30 text-xs">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 font-medium [&::-webkit-details-marker]:hidden">
                Persyaratan file musik
                <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <ul className="list-disc space-y-1 border-t px-3 py-2.5 pl-7 text-muted-foreground">
                <li>
                  Format <b>MP3</b> atau <b>AAC/M4A</b> paling kompatibel di
                  semua browser.
                </li>
                <li>
                  File harus dapat diakses publik dari hosting sendiri, bukan
                  tautan YouTube atau Spotify.
                </li>
                <li>
                  Gunakan volume audio yang seimbang agar nyaman sebagai musik
                  latar lobby.
                </li>
              </ul>
            </details>
          </div>
        </div>

        <MusicPreview url={values.url} blocked={problem?.level === "error"} />
      </div>

      <div className="grid gap-4 border-t pt-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={id("urutan")}>Urutan putar</Label>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => stepUrutan(-1)}
              disabled={disabled || urutanNumber <= 0}
              aria-label="Kurangi urutan"
            >
              <Minus className="size-4" />
            </Button>
            <Input
              id={id("urutan")}
              type="number"
              inputMode="numeric"
              min={0}
              className="text-center"
              value={values.urutan}
              onChange={(e) => onChange({ urutan: e.target.value })}
              onBlur={() => onChange({ urutan: String(urutanNumber) })}
              disabled={disabled}
              aria-invalid={!!errors.urutan}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => stepUrutan(1)}
              disabled={disabled}
              aria-label="Tambah urutan"
            >
              <Plus className="size-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Angka terkecil diputar lebih dulu dalam daftar putar.
          </p>
          {errors.urutan && (
            <p className="text-xs text-destructive">{errors.urutan}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={id("isActive")}>Status tayang</Label>
          <label
            htmlFor={id("isActive")}
            className={cn(
              "flex min-h-9 cursor-pointer items-center justify-between gap-3 rounded-md border px-3 py-1.5 transition-colors",
              values.isActive
                ? "border-emerald-600/40 bg-emerald-50/70 dark:bg-emerald-950/20"
                : "bg-muted/30",
              disabled && "cursor-not-allowed opacity-60"
            )}
          >
            <span className="text-sm font-medium">
              {values.isActive ? "Aktif" : "Nonaktif"}
            </span>
            <Switch
              id={id("isActive")}
              checked={values.isActive}
              onCheckedChange={(checked) => onChange({ isActive: checked })}
              disabled={disabled}
            />
          </label>
          <p className="text-xs text-muted-foreground">
            {values.isActive
              ? "Musik ikut diputar bergantian dalam daftar putar."
              : "Musik disimpan tetapi tidak diputar."}
          </p>
        </div>
      </div>
    </div>
  )
}

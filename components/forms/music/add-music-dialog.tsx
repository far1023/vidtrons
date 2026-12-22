"use client"

import * as React from "react"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { createMusicSchema } from "@/lib/schemas/music.schema"
import {
  EMPTY_MUSIC_VALUES,
  MusicFormFields,
  apiDetailsToErrors,
  detectUrlProblem,
  toMusicPayload,
  zodIssuesToErrors,
  type MusicFormErrors,
  type MusicFormValues,
} from "@/components/forms/music/music-form-fields"

interface AddMusicDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onRefresh: () => Promise<void> | void
}

export function AddMusicDialog({
  open,
  onOpenChange,
  onRefresh,
}: AddMusicDialogProps) {
  const [values, setValues] =
    React.useState<MusicFormValues>(EMPTY_MUSIC_VALUES)
  const [errors, setErrors] = React.useState<MusicFormErrors>({})
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  React.useEffect(() => {
    if (open) {
      setValues(EMPTY_MUSIC_VALUES)
      setErrors({})
    }
  }, [open])

  const handleChange = (patch: Partial<MusicFormValues>) => {
    setValues((prev) => ({ ...prev, ...patch }))
    setErrors((prev) => {
      const next = { ...prev }
      for (const key of Object.keys(patch)) delete next[key]
      return next
    })
  }

  // Prevent the dialog from closing while data is being submitted.
  const handleOpenChange = (next: boolean) => {
    if (isSubmitting && !next) return
    onOpenChange(next)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    setErrors({})

    const problem = detectUrlProblem(values.url)
    if (problem?.level === "error") {
      setErrors({ url: problem.message })
      return
    }

    const validation = createMusicSchema.safeParse(toMusicPayload(values))
    if (!validation.success) {
      setErrors(zodIssuesToErrors(validation.error.issues))
      return
    }

    setIsSubmitting(true)
    try {
      const res = await fetch("/api/admin/music", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      })
      const json = await res.json().catch(() => null)

      if (!res.ok) {
        setErrors(apiDetailsToErrors(json))
        throw new Error(json?.error?.message || "Gagal menambahkan musik")
      }

      toast.success("Musik berhasil ditambahkan ke daftar putar")
      onOpenChange(false)
      await onRefresh()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Tambah musik</DialogTitle>
          <DialogDescription>
            Tambahkan musik latar atau audio informasi untuk daftar putar
            videotron.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <MusicFormFields
            idPrefix="add-music"
            values={values}
            onChange={handleChange}
            errors={errors}
            disabled={isSubmitting}
          />

          <DialogFooter className="gap-2 border-t pt-4 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                "Simpan musik"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

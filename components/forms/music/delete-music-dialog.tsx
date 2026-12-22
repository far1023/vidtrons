"use client"

import * as React from "react"
import { toast } from "sonner"
import { Loader2, Music } from "lucide-react"

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import type { MusicItem } from "./edit-music-dialog"

interface DeleteMusicDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: MusicItem | null
  onRefresh: () => Promise<void> | void
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname
  } catch {
    return url
  }
}

export function DeleteMusicDialog({
  open,
  onOpenChange,
  item,
  onRefresh,
}: DeleteMusicDialogProps) {
  const [isDeleting, setIsDeleting] = React.useState(false)

  const handleOpenChange = (next: boolean) => {
    if (isDeleting && !next) return
    onOpenChange(next)
  }

  const handleDelete = async () => {
    if (!item || isDeleting) return
    setIsDeleting(true)

    try {
      const res = await fetch(`/api/admin/music/${item.id}`, {
        method: "DELETE",
      })

      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error?.message || "Gagal menghapus musik")
      }

      toast.success("Musik berhasil dihapus")
      onOpenChange(false)
      await onRefresh()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan")
    } finally {
      setIsDeleting(false)
    }
  }

  if (!item) return null

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus musik ini?</AlertDialogTitle>
          <AlertDialogDescription>
            Musik akan dihapus permanen dari daftar putar dan tidak bisa
            dikembalikan. File aslinya di server hosting tidak ikut terhapus.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-md border bg-background">
            <Music className="size-5 text-muted-foreground" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <p className="line-clamp-2 text-sm font-medium">{item.judul}</p>
            <p className="truncate text-xs text-muted-foreground">
              {hostOf(item.url)}
            </p>
            <p className="text-xs text-muted-foreground">
              Urutan {item.urutan}, {item.isActive ? "aktif" : "nonaktif"}
            </p>
          </div>
        </div>

        <AlertDialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Menghapus...
              </>
            ) : (
              "Ya, hapus musik"
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

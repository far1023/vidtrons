"use client"

import * as React from "react"
import type { LegacyColumnDef } from "@tanstack/react-table/legacy"
import { ExternalLink, Music } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"

import {
  DataTable,
  createIndexColumn,
  createToggleStatusColumn,
  createDateColumn,
  createActionColumn,
  STATUS_FILTER_OPTIONS,
} from "./data-table"

import { AddMusicDialog } from "../forms/music/add-music-dialog"
import {
  EditMusicDialog,
  type MusicItem,
} from "../forms/music/edit-music-dialog"
import { DeleteMusicDialog } from "../forms/music/delete-music-dialog"

export function MusicTable() {
  const [data, setData] = React.useState<MusicItem[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isRefreshing, setIsRefreshing] = React.useState(false)

  const [searchQuery, setSearchQuery] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<
    "all" | "active" | "inactive"
  >("all")

  const [isAddOpen, setIsAddOpen] = React.useState(false)
  const [isEditOpen, setIsEditOpen] = React.useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = React.useState(false)
  const [itemToEdit, setItemToEdit] = React.useState<MusicItem | null>(null)
  const [itemToDelete, setItemToDelete] = React.useState<MusicItem | null>(null)

  const fetchData = React.useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true)
    else setIsRefreshing(true)

    try {
      const res = await fetch("/api/admin/music")
      if (!res.ok) {
        throw new Error("Gagal mengambil data musik")
      }
      const json = await res.json()
      setData(json.data || [])
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Gagal memuat data"
      toast.error(message)
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  React.useEffect(() => {
    fetchData()
  }, [fetchData])

  // Inline status toggle: optimistic update, rolled back if the request fails.
  const [pendingIds, setPendingIds] = React.useState<Set<number>>(new Set())

  const handleToggleStatus = React.useCallback(
    async (item: MusicItem, next: boolean) => {
      const setActive = (value: boolean) =>
        setData((prev) =>
          prev.map((row) =>
            row.id === item.id ? { ...row, isActive: value } : row
          )
        )
      const setPending = (value: boolean) =>
        setPendingIds((prev) => {
          const copy = new Set(prev)
          if (value) copy.add(item.id)
          else copy.delete(item.id)
          return copy
        })

      setPending(true)
      setActive(next)
      try {
        const res = await fetch(`/api/admin/music/${item.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: next }),
        })
        if (!res.ok) throw new Error("Gagal mengubah status musik")
        toast.success(next ? "Musik diaktifkan" : "Musik dinonaktifkan")
      } catch (err: unknown) {
        setActive(item.isActive)
        toast.error(
          err instanceof Error ? err.message : "Gagal mengubah status"
        )
      } finally {
        setPending(false)
      }
    },
    []
  )

  const filteredData = React.useMemo(() => {
    return data.filter((item) => {
      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase()
        const matchesJudul = item.judul.toLowerCase().includes(query)
        const matchesUrl = item.url.toLowerCase().includes(query)
        if (!matchesJudul && !matchesUrl) return false
      }

      if (statusFilter === "active" && !item.isActive) return false
      if (statusFilter === "inactive" && item.isActive) return false

      return true
    })
  }, [data, searchQuery, statusFilter])

  const hasActiveFilters = searchQuery !== "" || statusFilter !== "all"

  const resetFilters = () => {
    setSearchQuery("")
    setStatusFilter("all")
  }

  const columns = React.useMemo<LegacyColumnDef<MusicItem>[]>(
    () => [
      createIndexColumn<MusicItem>(),
      {
        accessorKey: "judul",
        header: () => <div className="font-semibold">Musik & URL</div>,
        cell: (info) => {
          const row = info.row.original
          return (
            <div className="flex items-center gap-3">
              <div className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded border bg-muted">
                <Music className="size-5 text-muted-foreground/70" />
              </div>
              <div className="min-w-0 max-w-md space-y-0.5">
                <p className="font-medium text-foreground">{row.judul}</p>
                <div className="flex items-start gap-1 text-[11px] text-muted-foreground">
                  <a
                    href={row.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-1 text-primary hover:underline"
                    title={row.url}
                  >
                    <span>{row.url}</span>
                    <ExternalLink className="size-3 shrink-0" />
                  </a>
                </div>
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: "urutan",
        header: () => <div className="text-center font-semibold">Urutan</div>,
        cell: (info) => (
          <div className="text-center">
            <Badge
              variant="outline"
              className="px-2 py-0 font-mono text-xs leading-none"
            >
              {info.getValue() as number}
            </Badge>
          </div>
        ),
      },
      createToggleStatusColumn<MusicItem>({
        accessorKey: "isActive",
        onToggle: handleToggleStatus,
        isPending: (item) => pendingIds.has(item.id),
        itemLabel: (item) => item.judul,
      }),
      createDateColumn<MusicItem>("createdAt", "Dibuat", false),
      createActionColumn<MusicItem>({
        onEdit: (item) => {
          setItemToEdit(item)
          setIsEditOpen(true)
        },
        onDelete: (item) => {
          setItemToDelete(item)
          setIsDeleteOpen(true)
        },
        editLabel: "Edit Data",
        deleteLabel: "Hapus Musik",
      }),
    ],
    [handleToggleStatus, pendingIds]
  )

  return (
    <>
      <DataTable
        title="Daftar Musik"
        description="Kelola berkas musik dan audio latar yang diputar pada layar videotron."
        data={filteredData}
        columns={columns}
        isLoading={isLoading}
        isRefreshing={isRefreshing}
        onRefresh={() => fetchData(true)}
        onAdd={() => setIsAddOpen(true)}
        addButtonLabel="Tambah Data"
        itemNoun="musik"
        emptyMessage="Belum ada data musik. Klik 'Tambah Data' untuk menambahkan musik baru."
        search={{
          value: searchQuery,
          onChange: setSearchQuery,
          placeholder: "Cari musik...",
        }}
        filters={[
          {
            key: "status",
            value: statusFilter,
            onChange: (val) =>
              setStatusFilter(val as "all" | "active" | "inactive"),
            placeholder: "Pilih status",
            options: STATUS_FILTER_OPTIONS,
          },
        ]}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
      />

      <AddMusicDialog
        open={isAddOpen}
        onOpenChange={setIsAddOpen}
        onRefresh={fetchData}
      />

      <EditMusicDialog
        item={itemToEdit}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        onRefresh={fetchData}
      />

      <DeleteMusicDialog
        item={itemToDelete}
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onRefresh={fetchData}
      />
    </>
  )
}

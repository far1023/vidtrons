import "server-only";
import type { MusicRow } from "@/server/models/music.model";

export interface MusicResourceData {
  id: number;
  judul: string;
  url: string;
  urutan: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export function toMusicResource(row: MusicRow): MusicResourceData {
  return {
    id: row.id,
    judul: row.judul,
    url: row.url,
    urutan: row.urutan,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toMusicCollection(rows: MusicRow[]): MusicResourceData[] {
  return rows.map(toMusicResource);
}

import "server-only";
import { NotFoundError } from "@/server/errors/app-error";
import { broadcastPanelUpdate } from "@/server/services/realtime.service";
import * as musicModel from "@/server/models/music.model";
import type {
  CreateMusicInput,
  UpdateMusicInput,
} from "@/lib/schemas/music.schema";

export async function getAllMusic(): Promise<musicModel.MusicRow[]> {
  return musicModel.all();
}

export async function getMusicById(id: number): Promise<musicModel.MusicRow> {
  const item = await musicModel.find(id);
  if (!item) {
    throw new NotFoundError(`Musik dengan ID ${id} tidak ditemukan`);
  }
  return item;
}

export async function createMusic(
  data: CreateMusicInput
): Promise<musicModel.MusicRow> {
  const created = await musicModel.create(data);
  await broadcastPanelUpdate("music");
  return created;
}

export async function updateMusic(
  id: number,
  data: UpdateMusicInput
): Promise<musicModel.MusicRow> {
  const existing = await musicModel.find(id);
  if (!existing) {
    throw new NotFoundError(`Musik dengan ID ${id} tidak ditemukan`);
  }

  const updated = await musicModel.update(id, data);
  if (!updated) {
    throw new NotFoundError(`Musik dengan ID ${id} tidak ditemukan`);
  }

  await broadcastPanelUpdate("music");
  return updated;
}

export async function deleteMusic(id: number): Promise<boolean> {
  const existing = await musicModel.find(id);
  if (!existing) {
    throw new NotFoundError(`Musik dengan ID ${id} tidak ditemukan`);
  }

  const deleted = await musicModel.remove(id);
  if (!deleted) {
    throw new NotFoundError(`Musik dengan ID ${id} gagal dihapus`);
  }

  await broadcastPanelUpdate("music");
  return true;
}

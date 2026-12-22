import "server-only";
import { validateJson, validateIdParam, type RouteContext } from "./base";
import {
  createMusicSchema,
  updateMusicSchema,
  type CreateMusicInput,
  type UpdateMusicInput,
} from "@/lib/schemas/music.schema";

export { validateIdParam, type RouteContext };

export async function parseStoreMusicRequest(
  request: Request
): Promise<CreateMusicInput> {
  return validateJson(request, createMusicSchema, "Validasi data musik gagal");
}

export async function parseUpdateMusicRequest(
  request: Request
): Promise<UpdateMusicInput> {
  return validateJson(request, updateMusicSchema, "Validasi pembaruan musik gagal");
}

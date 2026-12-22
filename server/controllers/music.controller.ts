import "server-only";
import { ok, created, noContent } from "@/server/http/response";
import { validateIdParam, type RouteContext } from "@/server/requests/base";
import {
  parseStoreMusicRequest,
  parseUpdateMusicRequest,
} from "@/server/requests/music.request";
import * as musicService from "@/server/services/music.service";
import {
  toMusicResource,
  toMusicCollection,
} from "@/server/resources/music.resource";

export async function index(_request: Request): Promise<Response> {
  const items = await musicService.getAllMusic();
  return ok(toMusicCollection(items));
}

export async function show(
  _request: Request,
  context: RouteContext
): Promise<Response> {
  const id = await validateIdParam(context);
  const item = await musicService.getMusicById(id);
  return ok(toMusicResource(item));
}

export async function store(request: Request): Promise<Response> {
  const input = await parseStoreMusicRequest(request);
  const createdItem = await musicService.createMusic(input);
  return created(toMusicResource(createdItem));
}

export async function update(
  request: Request,
  context: RouteContext
): Promise<Response> {
  const id = await validateIdParam(context);
  const data = await parseUpdateMusicRequest(request);
  const updatedItem = await musicService.updateMusic(id, data);
  return ok(toMusicResource(updatedItem));
}

export async function destroy(
  _request: Request,
  context: RouteContext
): Promise<Response> {
  const id = await validateIdParam(context);
  await musicService.deleteMusic(id);
  return noContent();
}

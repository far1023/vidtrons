import "server-only";
import { eq, asc, desc } from "drizzle-orm";
import { db } from "@/db";
import { music } from "@/db/schema";

export type MusicRow = typeof music.$inferSelect;
export type CreateMusicRow = typeof music.$inferInsert;

export async function active(): Promise<MusicRow[]> {
  return db
    .select()
    .from(music)
    .where(eq(music.isActive, true))
    .orderBy(asc(music.urutan), desc(music.createdAt));
}

export async function all(): Promise<MusicRow[]> {
  return db
    .select()
    .from(music)
    .orderBy(asc(music.urutan), desc(music.createdAt));
}

export async function find(id: number): Promise<MusicRow | null> {
  const rows = await db
    .select()
    .from(music)
    .where(eq(music.id, id))
    .limit(1);

  return rows[0] ?? null;
}

export async function create(data: {
  judul: string;
  url: string;
  urutan?: number;
  isActive?: boolean;
}): Promise<MusicRow> {
  const rows = await db
    .insert(music)
    .values({
      judul: data.judul,
      url: data.url,
      urutan: data.urutan ?? 0,
      isActive: data.isActive ?? true,
    })
    .returning();

  return rows[0];
}

export async function update(
  id: number,
  data: Partial<{
    judul: string;
    url: string;
    urutan: number;
    isActive: boolean;
  }>
): Promise<MusicRow | null> {
  const rows = await db
    .update(music)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(music.id, id))
    .returning();

  return rows[0] ?? null;
}

export async function remove(id: number): Promise<boolean> {
  const rows = await db
    .delete(music)
    .where(eq(music.id, id))
    .returning({ id: music.id });

  return rows.length > 0;
}

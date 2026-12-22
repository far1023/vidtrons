import { z } from "zod";

export const musicIdSchema = z.coerce
  .number({
    error: (issue) =>
      issue.input === undefined ? "ID musik wajib diisi" : "ID musik harus berupa angka",
  })
  .int("ID musik harus berupa bilangan bulat")
  .positive("ID musik harus berupa angka positif");

export const createMusicSchema = z.object({
  judul: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Judul musik wajib diisi" : "Judul musik harus berupa teks",
    })
    .trim()
    .min(1, "Judul musik tidak boleh kosong")
    .max(255, "Judul musik maksimal 255 karakter"),
  url: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "URL musik wajib diisi" : "URL musik harus berupa teks",
    })
    .trim()
    .url("Format URL musik tidak valid")
    .startsWith("https://", "URL musik harus menggunakan protokol HTTPS (https://)"),
  urutan: z.coerce
    .number()
    .int("Urutan harus berupa bilangan bulat")
    .min(0, "Urutan minimal 0")
    .default(0)
    .optional(),
  isActive: z.boolean().default(true).optional(),
});

export const updateMusicSchema = z
  .object({
    judul: z
      .string()
      .trim()
      .min(1, "Judul musik tidak boleh kosong")
      .max(255, "Judul musik maksimal 255 karakter")
      .optional(),
    url: z
      .string()
      .trim()
      .url("Format URL musik tidak valid")
      .startsWith("https://", "URL musik harus menggunakan protokol HTTPS (https://)")
      .optional(),
    urutan: z.coerce
      .number()
      .int("Urutan harus berupa bilangan bulat")
      .min(0, "Urutan minimal 0")
      .optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Setidaknya satu field harus diisi untuk memperbarui data musik",
  });

export type CreateMusicInput = z.infer<typeof createMusicSchema>;
export type UpdateMusicInput = z.infer<typeof updateMusicSchema>;

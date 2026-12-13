import { z } from "zod";

export const updateCompanyProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama bisnis wajib diisi.")
    .max(100, "Nama bisnis maksimal 100 karakter."),
});

export type UpdateCompanyProfileInput = z.infer<
  typeof updateCompanyProfileSchema
>;

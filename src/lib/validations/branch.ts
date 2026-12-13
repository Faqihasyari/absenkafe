import { z } from "zod";

const branchBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama cabang wajib diisi.")
    .max(100, "Nama cabang maksimal 100 karakter."),
  address: z
    .string()
    .trim()
    .min(1, "Alamat cabang wajib diisi.")
    .max(255, "Alamat cabang maksimal 255 karakter."),
  latitude: z.coerce
    .number({ message: "Latitude harus berupa angka." })
    .refine(
      (val) => Number.isFinite(val) && val >= -90 && val <= 90,
      "Latitude harus berada antara -90 sampai 90."
    ),
  longitude: z.coerce
    .number({ message: "Longitude harus berupa angka." })
    .refine(
      (val) => Number.isFinite(val) && val >= -180 && val <= 180,
      "Longitude harus berada antara -180 sampai 180."
    ),
  radiusMeters: z.coerce
    .number({ message: "Radius harus berupa angka." })
    .int("Radius harus berupa bilangan bulat.")
    .min(10, "Radius minimal 10 meter.")
    .max(1000, "Radius maksimal 1000 meter."),
});

export const createBranchSchema = branchBaseSchema;

export const updateBranchSchema = branchBaseSchema.extend({
  branchId: z.string().trim().min(1, "ID cabang tidak valid."),
});

export const deleteBranchSchema = z.object({
  branchId: z.string().trim().min(1, "ID cabang tidak valid."),
});

export type CreateBranchInput = z.infer<typeof createBranchSchema>;
export type UpdateBranchInput = z.infer<typeof updateBranchSchema>;

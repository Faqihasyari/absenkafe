import { z } from "zod";
import { isValidTenantCloudinaryUrl } from "@/lib/cloudinary";

export function createTenantPhotoSchema(companyId: string) {
  return z
    .string()
    .trim()
    .min(1, "Foto wajib diambil terlebih dahulu.")
    .refine(
      (url) => isValidTenantCloudinaryUrl(url, companyId),
      "Foto tidak valid. Silakan ambil ulang foto."
    );
}

export function createAttendancePayloadSchema(companyId: string) {
  return z.object({
    photoUrl: createTenantPhotoSchema(companyId),
    latitude: z
      .number({ message: "Lokasi tidak valid. Aktifkan GPS dan coba lagi." })
      .refine(
        (val) => Number.isFinite(val) && val >= -90 && val <= 90,
        "Lokasi tidak valid. Aktifkan GPS dan coba lagi."
      ),
    longitude: z
      .number({ message: "Lokasi tidak valid. Aktifkan GPS dan coba lagi." })
      .refine(
        (val) => Number.isFinite(val) && val >= -180 && val <= 180,
        "Lokasi tidak valid. Aktifkan GPS dan coba lagi."
      ),
  });
}

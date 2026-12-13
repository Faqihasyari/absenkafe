"use server";

import { revalidatePath } from "next/cache";
import { ROLE, type ActionResult } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { updateCompanyProfileSchema } from "@/lib/validations/company";

export async function updateCompanyProfile(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = updateCompanyProfileSchema.safeParse({
    name: formData.get("name"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali nama bisnis.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const updated = await prisma.company.updateMany({
      where: { id: ctx.companyId },
      data: { name: parsed.data.name },
    });

    if (updated.count === 0) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/profil");
    return { ok: true, message: "Profil bisnis berhasil diperbarui." };
  } catch (error) {
    console.error("Gagal memperbarui profil bisnis:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

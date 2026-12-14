"use server";

import { revalidatePath } from "next/cache";
import { ROLE, type ActionResult } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { savePayrollRuleSchema } from "@/lib/validations/payroll";

export async function savePayrollRule(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = savePayrollRuleSchema.safeParse({
    lateGraceMinutes: formData.get("lateGraceMinutes"),
    latePenaltyType: formData.get("latePenaltyType"),
    latePenaltyAmount: formData.get("latePenaltyAmount"),
    overtimeRatePerHour: formData.get("overtimeRatePerHour"),
    overtimeMinMinutes: formData.get("overtimeMinMinutes"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali pengaturan aturan payroll.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    await prisma.payrollRule.upsert({
      where: { companyId: ctx.companyId },
      create: {
        companyId: ctx.companyId,
        ...parsed.data,
      },
      update: parsed.data,
    });

    revalidatePath("/dashboard/payroll/aturan");
    revalidatePath("/dashboard/payroll");
    return { ok: true, message: "Aturan payroll berhasil disimpan." };
  } catch (error) {
    console.error("Gagal menyimpan aturan payroll:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

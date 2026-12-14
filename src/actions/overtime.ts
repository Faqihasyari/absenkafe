"use server";

import { revalidatePath } from "next/cache";
import {
  OVERTIME_STATUS,
  PERIOD_STATUS,
  ROLE,
  type ActionResult,
  type RequestStatus,
} from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { reviewOvertimeSchema } from "@/lib/validations/payroll";

export async function reviewOvertime(
  attendanceId: string,
  status: Extract<RequestStatus, "APPROVED" | "REJECTED">
): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }
  const companyId = ctx.companyId;

  const parsed = reviewOvertimeSchema.safeParse({ attendanceId, status });
  if (!parsed.success) {
    return { ok: false, message: "Permintaan keputusan lembur tidak valid." };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const attendance = await tx.attendance.findFirst({
        where: {
          id: parsed.data.attendanceId,
          companyId,
        },
        select: {
          id: true,
          workDate: true,
          overtimeStatus: true,
        },
      });

      if (!attendance) {
        return { ok: false as const, message: "Data tidak ditemukan." };
      }

      if (attendance.overtimeStatus !== OVERTIME_STATUS.PENDING) {
        return {
          ok: false as const,
          message: "Status lembur sudah diputuskan sebelumnya.",
        };
      }

      const finalizedPeriod = await tx.payrollPeriod.findFirst({
        where: {
          companyId,
          status: PERIOD_STATUS.FINALIZED,
          startDate: { lte: attendance.workDate },
          endDate: { gte: attendance.workDate },
        },
        select: { id: true },
      });

      if (finalizedPeriod) {
        return {
          ok: false as const,
          message:
            "Periode payroll sudah difinalisasi. Status lembur tidak dapat diubah.",
        };
      }

      const updated = await tx.attendance.updateMany({
        where: {
          id: attendance.id,
          companyId,
          overtimeStatus: OVERTIME_STATUS.PENDING,
        },
        data: {
          overtimeStatus: parsed.data.status,
        },
      });

      if (updated.count === 0) {
        return {
          ok: false as const,
          message: "Status lembur sudah diputuskan sebelumnya.",
        };
      }

      return { ok: true as const };
    });

    if (!result.ok) {
      return result;
    }

    revalidatePath("/dashboard/lembur");
    revalidatePath("/dashboard/absensi");
    revalidatePath("/dashboard");
    revalidatePath("/karyawan/riwayat");

    return {
      ok: true,
      message:
        parsed.data.status === OVERTIME_STATUS.APPROVED
          ? "Lembur berhasil disetujui."
          : "Lembur telah ditolak.",
    };
  } catch (error) {
    console.error("Gagal memproses lembur:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

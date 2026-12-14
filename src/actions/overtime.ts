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

  const parsed = reviewOvertimeSchema.safeParse({ attendanceId, status });
  if (!parsed.success) {
    return { ok: false, message: "Permintaan keputusan lembur tidak valid." };
  }

  try {
    const attendance = await prisma.attendance.findFirst({
      where: {
        id: parsed.data.attendanceId,
        companyId: ctx.companyId,
      },
      select: {
        id: true,
        workDate: true,
        overtimeStatus: true,
      },
    });

    if (!attendance) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    if (attendance.overtimeStatus !== OVERTIME_STATUS.PENDING) {
      return {
        ok: false,
        message: "Status lembur sudah diputuskan sebelumnya.",
      };
    }

    const finalizedPeriod = await prisma.payrollPeriod.findFirst({
      where: {
        companyId: ctx.companyId,
        status: PERIOD_STATUS.FINALIZED,
        startDate: { lte: attendance.workDate },
        endDate: { gte: attendance.workDate },
      },
      select: { id: true },
    });

    if (finalizedPeriod) {
      return {
        ok: false,
        message:
          "Periode payroll sudah difinalisasi. Status lembur tidak dapat diubah.",
      };
    }

    const updated = await prisma.attendance.updateMany({
      where: {
        id: attendance.id,
        companyId: ctx.companyId,
        overtimeStatus: OVERTIME_STATUS.PENDING,
      },
      data: {
        overtimeStatus: parsed.data.status,
      },
    });

    if (updated.count === 0) {
      return {
        ok: false,
        message: "Status lembur sudah diputuskan sebelumnya.",
      };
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

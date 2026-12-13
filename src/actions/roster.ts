"use server";

import { revalidatePath } from "next/cache";
import { ROLE, type ActionResult } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { assignShiftSchema, clearShiftSchema } from "@/lib/validations/roster";

export async function assignShift(input: {
  userId: string;
  shiftId: string;
  branchId: string;
  workDate: string;
}): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = assignShiftSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali pilihan shift dan cabang.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { userId, shiftId, branchId, workDate } = parsed.data;

  try {
    const [employee, shift, branch] = await Promise.all([
      prisma.user.findFirst({
        where: { id: userId, companyId: ctx.companyId, role: ROLE.EMPLOYEE },
        select: { id: true, isActive: true },
      }),
      prisma.shift.findFirst({
        where: { id: shiftId, companyId: ctx.companyId },
        select: { id: true },
      }),
      prisma.branch.findFirst({
        where: { id: branchId, companyId: ctx.companyId },
        select: { id: true },
      }),
    ]);

    if (!employee || !shift || !branch) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    if (!employee.isActive) {
      return {
        ok: false,
        message: "Karyawan nonaktif tidak dapat dijadwalkan.",
      };
    }

    const existingAttendance = await prisma.attendance.findFirst({
      where: {
        companyId: ctx.companyId,
        OR: [
          { userId, workDate },
          { shiftSchedule: { userId, workDate, companyId: ctx.companyId } },
        ],
      },
      select: { id: true },
    });

    if (existingAttendance) {
      return {
        ok: false,
        message: "Jadwal tidak dapat diubah karena sudah memiliki data absensi.",
      };
    }

    await prisma.shiftSchedule.upsert({
      where: {
        userId_workDate: { userId, workDate },
      },
      create: {
        companyId: ctx.companyId,
        userId,
        shiftId,
        branchId,
        workDate,
      },
      update: {
        shiftId,
        branchId,
      },
    });

    revalidatePath("/dashboard/jadwal");
    return { ok: true, message: "Jadwal shift berhasil disimpan." };
  } catch (error) {
    console.error("Gagal menetapkan shift:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function clearShift(input: {
  userId: string;
  workDate: string;
}): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = clearShiftSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Data jadwal tidak valid." };
  }

  const { userId, workDate } = parsed.data;

  try {
    const employee = await prisma.user.findFirst({
      where: { id: userId, companyId: ctx.companyId, role: ROLE.EMPLOYEE },
      select: { id: true },
    });

    if (!employee) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    const existingAttendance = await prisma.attendance.findFirst({
      where: {
        companyId: ctx.companyId,
        OR: [
          { userId, workDate },
          { shiftSchedule: { userId, workDate, companyId: ctx.companyId } },
        ],
      },
      select: { id: true },
    });

    if (existingAttendance) {
      return {
        ok: false,
        message: "Jadwal tidak dapat dihapus karena sudah memiliki data absensi.",
      };
    }

    await prisma.shiftSchedule.deleteMany({
      where: {
        companyId: ctx.companyId,
        userId,
        workDate,
      },
    });

    revalidatePath("/dashboard/jadwal");
    return { ok: true, message: "Jadwal shift berhasil dikosongkan." };
  } catch (error) {
    console.error("Gagal mengosongkan shift:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

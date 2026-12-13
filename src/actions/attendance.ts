"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import {
  OPEN_ATTENDANCE_WINDOW_HOURS,
  OVERTIME_STATUS,
  ROLE,
  type ActionResult,
  type OvertimeStatus,
} from "@/lib/constants";
import { toWorkDate } from "@/lib/date";
import { distanceMeters } from "@/lib/haversine";
import {
  calculateAttendanceLate,
  calculateAttendanceOvertime,
} from "@/lib/payroll-calculator";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { createAttendancePayloadSchema } from "@/lib/validations/attendance";

export interface ClockInResultData {
  workDate: string;
  clockInAt: string;
  lateMinutes: number;
  branchName: string;
}

export interface ClockOutResultData {
  workDate: string;
  clockOutAt: string;
  overtimeMinutes: number;
  overtimeStatus: OvertimeStatus;
  branchName: string;
}

export async function clockIn(input: {
  photoUrl: string;
  latitude: number;
  longitude: number;
}): Promise<ActionResult<ClockInResultData>> {
  const ctx = await requireRole([ROLE.EMPLOYEE]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = createAttendancePayloadSchema(ctx.companyId).safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    return {
      ok: false,
      message: firstIssue ?? "Data absen tidak valid.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const now = new Date();
  const workDate = toWorkDate(now);
  const windowStart = new Date(
    now.getTime() - OPEN_ATTENDANCE_WINDOW_HOURS * 60 * 60 * 1000
  );

  try {
    const [schedule, userWithBranch] = await Promise.all([
      prisma.shiftSchedule.findFirst({
        where: {
          companyId: ctx.companyId,
          userId: ctx.userId,
          workDate,
        },
        include: {
          shift: true,
          branch: true,
        },
      }),
      prisma.user.findFirst({
        where: {
          id: ctx.userId,
          companyId: ctx.companyId,
        },
        select: {
          branch: true,
        },
      }),
    ]);

    const targetBranch = schedule?.branch ?? userWithBranch?.branch ?? null;
    if (!targetBranch) {
      return {
        ok: false,
        message: "Anda belum ditetapkan ke cabang. Hubungi Owner.",
      };
    }

    const distance = distanceMeters(
      parsed.data.latitude,
      parsed.data.longitude,
      targetBranch.latitude,
      targetBranch.longitude
    );

    if (distance > targetBranch.radiusMeters) {
      const diffMeters = Math.ceil(distance - targetBranch.radiusMeters);
      return {
        ok: false,
        message: `Absen ditolak. Posisi Anda berada ${diffMeters} meter di luar radius cabang.`,
      };
    }

    const [openAttendance, sameDayAttendance] = await Promise.all([
      prisma.attendance.findFirst({
        where: {
          companyId: ctx.companyId,
          userId: ctx.userId,
          clockOutAt: null,
          clockInAt: { gte: windowStart },
        },
        select: { id: true },
      }),
      prisma.attendance.findFirst({
        where: {
          companyId: ctx.companyId,
          userId: ctx.userId,
          workDate,
        },
        select: { id: true },
      }),
    ]);

    if (openAttendance) {
      return {
        ok: false,
        message:
          "Anda masih memiliki absen masuk yang belum diselesaikan. Lakukan Absen Pulang terlebih dahulu.",
      };
    }

    if (sameDayAttendance) {
      return {
        ok: false,
        message: "Anda sudah melakukan absen masuk pada tanggal ini.",
      };
    }

    let lateMinutes = 0;
    if (schedule) {
      const rule = await prisma.payrollRule.findUnique({
        where: { companyId: ctx.companyId },
        select: { lateGraceMinutes: true },
      });

      lateMinutes = calculateAttendanceLate({
        clockInAt: now,
        workDate,
        shiftStartTime: schedule.shift.startTime,
        lateGraceMinutes: rule?.lateGraceMinutes ?? 0,
      }).lateMinutes;
    }

    await prisma.attendance.create({
      data: {
        companyId: ctx.companyId,
        userId: ctx.userId,
        branchId: targetBranch.id,
        shiftScheduleId: schedule?.id ?? null,
        workDate,
        clockInAt: now,
        clockInPhotoUrl: parsed.data.photoUrl,
        clockInLat: parsed.data.latitude,
        clockInLng: parsed.data.longitude,
        lateMinutes,
        overtimeMinutes: 0,
        overtimeStatus: OVERTIME_STATUS.NONE,
      },
    });

    revalidatePath("/karyawan");
    revalidatePath("/karyawan/absen");
    revalidatePath("/karyawan/riwayat");
    revalidatePath("/dashboard/absensi");

    return {
      ok: true,
      message: "Absen masuk berhasil dicatat.",
      data: {
        workDate,
        clockInAt: now.toISOString(),
        lateMinutes,
        branchName: targetBranch.name,
      },
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        ok: false,
        message: "Anda sudah melakukan absen masuk pada tanggal ini.",
      };
    }

    console.error("Gagal mencatat absen masuk:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function clockOut(input: {
  photoUrl: string;
  latitude: number;
  longitude: number;
}): Promise<ActionResult<ClockOutResultData>> {
  const ctx = await requireRole([ROLE.EMPLOYEE]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = createAttendancePayloadSchema(ctx.companyId).safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    return {
      ok: false,
      message: firstIssue ?? "Data absen tidak valid.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const now = new Date();
  const windowStart = new Date(
    now.getTime() - OPEN_ATTENDANCE_WINDOW_HOURS * 60 * 60 * 1000
  );

  try {
    const openAttendance = await prisma.attendance.findFirst({
      where: {
        companyId: ctx.companyId,
        userId: ctx.userId,
        clockOutAt: null,
        clockInAt: { gte: windowStart },
      },
      orderBy: { clockInAt: "desc" },
      include: {
        branch: true,
        shiftSchedule: {
          include: { shift: true },
        },
      },
    });

    if (!openAttendance) {
      return {
        ok: false,
        message:
          "Tidak ada absen masuk yang terbuka. Lakukan Absen Masuk terlebih dahulu.",
      };
    }

    const distance = distanceMeters(
      parsed.data.latitude,
      parsed.data.longitude,
      openAttendance.branch.latitude,
      openAttendance.branch.longitude
    );

    if (distance > openAttendance.branch.radiusMeters) {
      const diffMeters = Math.ceil(distance - openAttendance.branch.radiusMeters);
      return {
        ok: false,
        message: `Absen ditolak. Posisi Anda berada ${diffMeters} meter di luar radius cabang.`,
      };
    }

    let overtimeMinutes = 0;
    let overtimeStatus: OvertimeStatus = OVERTIME_STATUS.NONE;

    if (openAttendance.shiftSchedule?.shift) {
      const rule = await prisma.payrollRule.findUnique({
        where: { companyId: ctx.companyId },
        select: { overtimeMinMinutes: true },
      });

      const overtime = calculateAttendanceOvertime({
        clockOutAt: now,
        workDate: openAttendance.workDate,
        shiftEndTime: openAttendance.shiftSchedule.shift.endTime,
        isOvernight: openAttendance.shiftSchedule.shift.isOvernight,
        overtimeMinMinutes: rule?.overtimeMinMinutes ?? 30,
      });

      overtimeMinutes = overtime.overtimeMinutes;
      overtimeStatus = overtime.overtimeStatus;
    }

    const updated = await prisma.attendance.updateMany({
      where: {
        id: openAttendance.id,
        companyId: ctx.companyId,
        userId: ctx.userId,
        clockOutAt: null,
      },
      data: {
        clockOutAt: now,
        clockOutPhotoUrl: parsed.data.photoUrl,
        overtimeMinutes,
        overtimeStatus,
      },
    });

    if (updated.count === 0) {
      return { ok: false, message: "Absen pulang sudah tercatat." };
    }

    revalidatePath("/karyawan");
    revalidatePath("/karyawan/absen");
    revalidatePath("/karyawan/riwayat");
    revalidatePath("/dashboard/absensi");
    revalidatePath("/dashboard/lembur");

    return {
      ok: true,
      message: "Absen pulang berhasil dicatat.",
      data: {
        workDate: openAttendance.workDate,
        clockOutAt: now.toISOString(),
        overtimeMinutes,
        overtimeStatus,
        branchName: openAttendance.branch.name,
      },
    };
  } catch (error) {
    console.error("Gagal mencatat absen pulang:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

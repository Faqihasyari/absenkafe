"use server";

import { revalidatePath } from "next/cache";
import {
  REQUEST_STATUS,
  ROLE,
  type ActionResult,
  type RequestStatus,
} from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import {
  createSubmitLeaveSchema,
  reviewLeaveSchema,
} from "@/lib/validations/leave";

export async function submitLeave(input: {
  type: string;
  startDate: string;
  endDate: string;
  reason: string;
  attachmentUrl: string;
}): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.EMPLOYEE]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = createSubmitLeaveSchema(ctx.companyId).safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    return {
      ok: false,
      message: firstIssue ?? "Periksa kembali data pengajuan izin.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    await prisma.leaveRequest.create({
      data: {
        companyId: ctx.companyId,
        userId: ctx.userId,
        type: parsed.data.type,
        startDate: parsed.data.startDate,
        endDate: parsed.data.endDate,
        reason: parsed.data.reason,
        attachmentUrl: parsed.data.attachmentUrl,
        status: REQUEST_STATUS.PENDING,
      },
    });

    revalidatePath("/karyawan/izin");
    revalidatePath("/dashboard/izin");
    revalidatePath("/dashboard");

    return {
      ok: true,
      message: "Pengajuan izin berhasil dikirim dan menunggu persetujuan Owner.",
    };
  } catch (error) {
    console.error("Gagal mengirim pengajuan izin:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function reviewLeave(
  leaveId: string,
  status: Extract<RequestStatus, "APPROVED" | "REJECTED">
): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = reviewLeaveSchema.safeParse({ leaveId, status });
  if (!parsed.success) {
    return { ok: false, message: "Permintaan keputusan izin tidak valid." };
  }

  try {
    const updated = await prisma.leaveRequest.updateMany({
      where: {
        id: parsed.data.leaveId,
        companyId: ctx.companyId,
        status: REQUEST_STATUS.PENDING,
      },
      data: {
        status: parsed.data.status,
        reviewedBy: ctx.userId,
      },
    });

    if (updated.count === 0) {
      const existing = await prisma.leaveRequest.findFirst({
        where: {
          id: parsed.data.leaveId,
          companyId: ctx.companyId,
        },
        select: { status: true },
      });

      if (!existing) {
        return { ok: false, message: "Data tidak ditemukan." };
      }

      return {
        ok: false,
        message: "Pengajuan ini sudah diproses sebelumnya.",
      };
    }

    revalidatePath("/dashboard/izin");
    revalidatePath("/dashboard");
    revalidatePath("/karyawan/izin");

    return {
      ok: true,
      message:
        parsed.data.status === REQUEST_STATUS.APPROVED
          ? "Pengajuan izin berhasil disetujui."
          : "Pengajuan izin telah ditolak.",
    };
  } catch (error) {
    console.error("Gagal memproses pengajuan izin:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

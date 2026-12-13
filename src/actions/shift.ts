"use server";

import { revalidatePath } from "next/cache";
import { ROLE, type ActionResult } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import {
  createShiftSchema,
  deleteShiftSchema,
  updateShiftSchema,
} from "@/lib/validations/shift";

export async function createShift(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = createShiftSchema.safeParse({
    name: formData.get("name"),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
    isOvernight: formData.get("isOvernight") === "true",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali data shift.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    await prisma.shift.create({
      data: {
        companyId: ctx.companyId,
        name: parsed.data.name,
        startTime: parsed.data.startTime,
        endTime: parsed.data.endTime,
        isOvernight: parsed.data.isOvernight,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/shift");
    revalidatePath("/dashboard/jadwal");
    return { ok: true, message: "Shift berhasil ditambahkan." };
  } catch (error) {
    console.error("Gagal menambah shift:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function updateShift(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = updateShiftSchema.safeParse({
    shiftId: formData.get("shiftId"),
    name: formData.get("name"),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
    isOvernight: formData.get("isOvernight") === "true",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali data shift.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const updated = await prisma.shift.updateMany({
      where: {
        id: parsed.data.shiftId,
        companyId: ctx.companyId,
      },
      data: {
        name: parsed.data.name,
        startTime: parsed.data.startTime,
        endTime: parsed.data.endTime,
        isOvernight: parsed.data.isOvernight,
      },
    });

    if (updated.count === 0) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    revalidatePath("/dashboard/shift");
    revalidatePath("/dashboard/jadwal");
    return { ok: true, message: "Shift berhasil diperbarui." };
  } catch (error) {
    console.error("Gagal memperbarui shift:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function deleteShift(shiftId: string): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = deleteShiftSchema.safeParse({ shiftId });
  if (!parsed.success) {
    return { ok: false, message: "ID shift tidak valid." };
  }

  try {
    const shift = await prisma.shift.findFirst({
      where: {
        id: parsed.data.shiftId,
        companyId: ctx.companyId,
      },
      select: {
        id: true,
        _count: {
          select: { shiftSchedules: true },
        },
      },
    });

    if (!shift) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    if (shift._count.shiftSchedules > 0) {
      return {
        ok: false,
        message: "Shift masih digunakan pada jadwal dan tidak dapat dihapus.",
      };
    }

    const deleted = await prisma.shift.deleteMany({
      where: {
        id: parsed.data.shiftId,
        companyId: ctx.companyId,
      },
    });

    if (deleted.count === 0) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/shift");
    revalidatePath("/dashboard/jadwal");
    return { ok: true, message: "Shift berhasil dihapus." };
  } catch (error) {
    console.error("Gagal menghapus shift:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

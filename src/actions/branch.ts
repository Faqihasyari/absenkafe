"use server";

import { revalidatePath } from "next/cache";
import { ROLE, type ActionResult } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import {
  createBranchSchema,
  deleteBranchSchema,
  updateBranchSchema,
} from "@/lib/validations/branch";

export async function createBranch(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = createBranchSchema.safeParse({
    name: formData.get("name"),
    address: formData.get("address"),
    latitude: formData.get("latitude"),
    longitude: formData.get("longitude"),
    radiusMeters: formData.get("radiusMeters"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali data cabang.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    await prisma.branch.create({
      data: {
        companyId: ctx.companyId,
        name: parsed.data.name,
        address: parsed.data.address,
        latitude: parsed.data.latitude,
        longitude: parsed.data.longitude,
        radiusMeters: parsed.data.radiusMeters,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/cabang");
    revalidatePath("/dashboard/karyawan");
    revalidatePath("/dashboard/jadwal");
    return { ok: true, message: "Cabang berhasil ditambahkan." };
  } catch (error) {
    console.error("Gagal menambah cabang:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function updateBranch(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = updateBranchSchema.safeParse({
    branchId: formData.get("branchId"),
    name: formData.get("name"),
    address: formData.get("address"),
    latitude: formData.get("latitude"),
    longitude: formData.get("longitude"),
    radiusMeters: formData.get("radiusMeters"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali data cabang.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const updated = await prisma.branch.updateMany({
      where: {
        id: parsed.data.branchId,
        companyId: ctx.companyId,
      },
      data: {
        name: parsed.data.name,
        address: parsed.data.address,
        latitude: parsed.data.latitude,
        longitude: parsed.data.longitude,
        radiusMeters: parsed.data.radiusMeters,
      },
    });

    if (updated.count === 0) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    revalidatePath("/dashboard/cabang");
    revalidatePath("/dashboard/karyawan");
    revalidatePath("/dashboard/jadwal");
    return { ok: true, message: "Cabang berhasil diperbarui." };
  } catch (error) {
    console.error("Gagal memperbarui cabang:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function deleteBranch(branchId: string): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = deleteBranchSchema.safeParse({ branchId });
  if (!parsed.success) {
    return { ok: false, message: "ID cabang tidak valid." };
  }

  try {
    const branch = await prisma.branch.findFirst({
      where: {
        id: parsed.data.branchId,
        companyId: ctx.companyId,
      },
      select: {
        id: true,
        _count: {
          select: {
            users: true,
            shiftSchedules: true,
            attendances: true,
          },
        },
      },
    });

    if (!branch) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    const inUse =
      branch._count.users > 0 ||
      branch._count.shiftSchedules > 0 ||
      branch._count.attendances > 0;

    if (inUse) {
      return {
        ok: false,
        message: "Cabang masih digunakan dan tidak dapat dihapus.",
      };
    }

    const deleted = await prisma.branch.deleteMany({
      where: {
        id: parsed.data.branchId,
        companyId: ctx.companyId,
      },
    });

    if (deleted.count === 0) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/cabang");
    revalidatePath("/dashboard/karyawan");
    revalidatePath("/dashboard/jadwal");
    return { ok: true, message: "Cabang berhasil dihapus." };
  } catch (error) {
    console.error("Gagal menghapus cabang:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

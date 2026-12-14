"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import {
  COMPANY_STATUS,
  ROLE,
  type ActionResult,
  type CompanyStatus,
} from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import {
  createTenantSchema,
  deleteEmptyTenantSchema,
  resetOwnerPasswordSchema,
  setTenantStatusSchema,
  updateTenantSchema,
} from "@/lib/validations/tenant";

class DuplicateEmailError extends Error {}

export async function createTenant(
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  await requireRole([ROLE.SUPER_ADMIN]);

  const parsed = createTenantSchema.safeParse({
    businessName: formData.get("businessName"),
    ownerName: formData.get("ownerName"),
    ownerEmail: formData.get("ownerEmail"),
    ownerPassword: formData.get("ownerPassword"),
    ownerPhone: formData.get("ownerPhone") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali data bisnis dan akun Owner.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { businessName, ownerName, ownerEmail, ownerPassword, ownerPhone } =
    parsed.data;

  try {
    const passwordHash = await bcrypt.hash(ownerPassword, 10);

    const company = await prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({
        where: { email: ownerEmail },
        select: { id: true },
      });

      if (existing) {
        throw new DuplicateEmailError();
      }

      return tx.company.create({
        data: {
          name: businessName,
          status: COMPANY_STATUS.ACTIVE,
          payrollRule: {
            create: {},
          },
          users: {
            create: {
              name: ownerName,
              email: ownerEmail,
              passwordHash,
              phone: ownerPhone,
              role: ROLE.OWNER,
              isActive: true,
            },
          },
        },
        select: { id: true },
      });
    });

    revalidatePath("/super-admin");
    return {
      ok: true,
      message: "Bisnis dan akun Owner berhasil dibuat.",
      data: { id: company.id },
    };
  } catch (error) {
    if (
      error instanceof DuplicateEmailError ||
      (error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002")
    ) {
      return {
        ok: false,
        message: "Email sudah terdaftar.",
        fieldErrors: { ownerEmail: ["Email sudah terdaftar."] },
      };
    }

    console.error("Gagal membuat tenant:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function updateTenant(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  await requireRole([ROLE.SUPER_ADMIN]);

  const parsed = updateTenantSchema.safeParse({
    tenantId: formData.get("tenantId"),
    businessName: formData.get("businessName"),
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
      where: { id: parsed.data.tenantId },
      data: { name: parsed.data.businessName },
    });

    if (updated.count === 0) {
      return { ok: false, message: "Bisnis tidak ditemukan." };
    }

    revalidatePath("/super-admin");
    revalidatePath(`/super-admin/bisnis/${parsed.data.tenantId}`);
    return { ok: true, message: "Nama bisnis berhasil diperbarui." };
  } catch (error) {
    console.error("Gagal mengubah nama bisnis:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function setTenantStatus(
  tenantId: string,
  status: CompanyStatus
): Promise<ActionResult> {
  await requireRole([ROLE.SUPER_ADMIN]);

  const parsed = setTenantStatusSchema.safeParse({ tenantId, status });
  if (!parsed.success) {
    return { ok: false, message: "Permintaan perubahan status tidak valid." };
  }

  try {
    const updated = await prisma.company.updateMany({
      where: { id: parsed.data.tenantId },
      data: { status: parsed.data.status },
    });

    if (updated.count === 0) {
      return { ok: false, message: "Bisnis tidak ditemukan." };
    }

    revalidatePath("/super-admin");
    revalidatePath(`/super-admin/bisnis/${parsed.data.tenantId}`);
    return {
      ok: true,
      message:
        parsed.data.status === COMPANY_STATUS.SUSPENDED
          ? "Bisnis berhasil ditangguhkan."
          : "Bisnis berhasil diaktifkan.",
    };
  } catch (error) {
    console.error("Gagal mengubah status bisnis:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function resetOwnerPassword(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  await requireRole([ROLE.SUPER_ADMIN]);

  const parsed = resetOwnerPasswordSchema.safeParse({
    tenantId: formData.get("tenantId"),
    newPassword: formData.get("newPassword"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali password baru.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);

    const updated = await prisma.user.updateMany({
      where: {
        companyId: parsed.data.tenantId,
        role: ROLE.OWNER,
      },
      data: {
        passwordHash,
        sessionVersion: { increment: 1 },
      },
    });

    if (updated.count === 0) {
      return { ok: false, message: "Akun Owner tidak ditemukan." };
    }

    revalidatePath(`/super-admin/bisnis/${parsed.data.tenantId}`);
    return { ok: true, message: "Password Owner berhasil direset." };
  } catch (error) {
    console.error("Gagal mereset password Owner:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function deleteEmptyTenant(
  tenantId: string
): Promise<ActionResult> {
  await requireRole([ROLE.SUPER_ADMIN]);

  const parsed = deleteEmptyTenantSchema.safeParse({ tenantId });
  if (!parsed.success) {
    return { ok: false, message: "ID bisnis tidak valid." };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const company = await tx.company.findUnique({
        where: { id: parsed.data.tenantId },
        select: {
          id: true,
          _count: {
            select: {
              branches: true,
              shifts: true,
              shiftSchedules: true,
              attendances: true,
              leaveRequests: true,
              payrollPeriods: true,
              payslips: true,
            },
          },
        },
      });

      if (!company) {
        return { ok: false as const, message: "Bisnis tidak ditemukan." };
      }

      const employeeCount = await tx.user.count({
        where: {
          companyId: parsed.data.tenantId,
          role: ROLE.EMPLOYEE,
        },
      });

      const hasOperationalData =
        employeeCount > 0 ||
        company._count.branches > 0 ||
        company._count.shifts > 0 ||
        company._count.shiftSchedules > 0 ||
        company._count.attendances > 0 ||
        company._count.leaveRequests > 0 ||
        company._count.payrollPeriods > 0 ||
        company._count.payslips > 0;

      if (hasOperationalData) {
        return {
          ok: false as const,
          message:
            "Bisnis sudah memiliki cabang, karyawan, atau data operasional sehingga tidak dapat dihapus. Gunakan fitur Tangguhkan.",
        };
      }

      await tx.company.delete({
        where: { id: parsed.data.tenantId },
      });

      return { ok: true as const };
    });

    if (!result.ok) {
      return result;
    }

    revalidatePath("/super-admin");
    return { ok: true, message: "Bisnis berhasil dihapus." };
  } catch (error) {
    console.error("Gagal menghapus bisnis:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { ROLE, type ActionResult } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import {
  createEmployeeSchema,
  deleteEmployeeSchema,
  setEmployeeActiveSchema,
  updateEmployeeSchema,
} from "@/lib/validations/employee";

export async function createEmployee(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = createEmployeeSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    phone: formData.get("phone"),
    branchId: formData.get("branchId"),
    salaryType: formData.get("salaryType"),
    baseSalary: formData.get("baseSalary"),
    dailyAllowance: formData.get("dailyAllowance"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali data karyawan.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const branch = await prisma.branch.findFirst({
      where: {
        id: parsed.data.branchId,
        companyId: ctx.companyId,
      },
      select: { id: true },
    });

    if (!branch) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    const existing = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true },
    });

    if (existing) {
      return {
        ok: false,
        message: "Email sudah terdaftar.",
        fieldErrors: { email: ["Email sudah terdaftar."] },
      };
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    await prisma.user.create({
      data: {
        companyId: ctx.companyId,
        branchId: branch.id,
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash,
        phone: parsed.data.phone,
        role: ROLE.EMPLOYEE,
        salaryType: parsed.data.salaryType,
        baseSalary: parsed.data.baseSalary,
        dailyAllowance: parsed.data.dailyAllowance,
        isActive: true,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/karyawan");
    revalidatePath("/dashboard/jadwal");
    return { ok: true, message: "Karyawan berhasil ditambahkan." };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        ok: false,
        message: "Email sudah terdaftar.",
        fieldErrors: { email: ["Email sudah terdaftar."] },
      };
    }

    console.error("Gagal menambah karyawan:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function updateEmployee(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = updateEmployeeSchema.safeParse({
    employeeId: formData.get("employeeId"),
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password") ?? "",
    phone: formData.get("phone"),
    branchId: formData.get("branchId"),
    salaryType: formData.get("salaryType"),
    baseSalary: formData.get("baseSalary"),
    dailyAllowance: formData.get("dailyAllowance"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali data karyawan.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const existingEmployee = await prisma.user.findFirst({
      where: {
        id: parsed.data.employeeId,
        companyId: ctx.companyId,
        role: ROLE.EMPLOYEE,
      },
      select: { id: true },
    });

    if (!existingEmployee) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    const branch = await prisma.branch.findFirst({
      where: {
        id: parsed.data.branchId,
        companyId: ctx.companyId,
      },
      select: { id: true },
    });

    if (!branch) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    const emailOwner = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true },
    });

    if (emailOwner && emailOwner.id !== existingEmployee.id) {
      return {
        ok: false,
        message: "Email sudah terdaftar.",
        fieldErrors: { email: ["Email sudah terdaftar."] },
      };
    }

    const passwordHash = parsed.data.password
      ? await bcrypt.hash(parsed.data.password, 10)
      : undefined;

    const updated = await prisma.user.updateMany({
      where: {
        id: parsed.data.employeeId,
        companyId: ctx.companyId,
        role: ROLE.EMPLOYEE,
      },
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        branchId: branch.id,
        salaryType: parsed.data.salaryType,
        baseSalary: parsed.data.baseSalary,
        dailyAllowance: parsed.data.dailyAllowance,
        ...(passwordHash
          ? { passwordHash, sessionVersion: { increment: 1 } }
          : {}),
      },
    });

    if (updated.count === 0) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    revalidatePath("/dashboard/karyawan");
    revalidatePath("/dashboard/jadwal");
    return { ok: true, message: "Data karyawan berhasil diperbarui." };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        ok: false,
        message: "Email sudah terdaftar.",
        fieldErrors: { email: ["Email sudah terdaftar."] },
      };
    }

    console.error("Gagal memperbarui karyawan:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function setEmployeeActive(
  employeeId: string,
  isActive: boolean
): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = setEmployeeActiveSchema.safeParse({ employeeId, isActive });
  if (!parsed.success) {
    return { ok: false, message: "Permintaan tidak valid." };
  }

  try {
    const updated = await prisma.user.updateMany({
      where: {
        id: parsed.data.employeeId,
        companyId: ctx.companyId,
        role: ROLE.EMPLOYEE,
      },
      data: { isActive: parsed.data.isActive },
    });

    if (updated.count === 0) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/karyawan");
    revalidatePath("/dashboard/jadwal");
    return {
      ok: true,
      message: parsed.data.isActive
        ? "Karyawan berhasil diaktifkan."
        : "Karyawan berhasil dinonaktifkan.",
    };
  } catch (error) {
    console.error("Gagal mengubah status karyawan:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function deleteEmployee(
  employeeId: string
): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = deleteEmployeeSchema.safeParse({ employeeId });
  if (!parsed.success) {
    return { ok: false, message: "ID karyawan tidak valid." };
  }

  try {
    const employee = await prisma.user.findFirst({
      where: {
        id: parsed.data.employeeId,
        companyId: ctx.companyId,
        role: ROLE.EMPLOYEE,
      },
      select: {
        id: true,
        _count: {
          select: {
            shiftSchedules: true,
            attendances: true,
            leaveRequests: true,
            payslips: true,
          },
        },
      },
    });

    if (!employee) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    const hasHistory =
      employee._count.shiftSchedules > 0 ||
      employee._count.attendances > 0 ||
      employee._count.leaveRequests > 0 ||
      employee._count.payslips > 0;

    if (hasHistory) {
      return {
        ok: false,
        message:
          "Karyawan sudah memiliki riwayat jadwal, absensi, izin, atau slip gaji dan tidak dapat dihapus. Gunakan fitur Nonaktifkan.",
      };
    }

    const deleted = await prisma.user.deleteMany({
      where: {
        id: parsed.data.employeeId,
        companyId: ctx.companyId,
        role: ROLE.EMPLOYEE,
      },
    });

    if (deleted.count === 0) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/karyawan");
    revalidatePath("/dashboard/jadwal");
    return { ok: true, message: "Karyawan berhasil dihapus." };
  } catch (error) {
    console.error("Gagal menghapus karyawan:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

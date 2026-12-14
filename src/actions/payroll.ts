"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import {
  LATE_PENALTY_TYPE,
  PAYSLIP_ITEM_TYPE,
  PERIOD_STATUS,
  ROLE,
  type ActionResult,
  type LatePenaltyType,
  type PayslipItemType,
  type SalaryType,
} from "@/lib/constants";
import { calculatePayslip } from "@/lib/payroll-calculator";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import {
  addPayslipItemSchema,
  createPeriodSchema,
  deletePayslipItemSchema,
  periodIdSchema,
  updatePeriodSchema,
  updatePayslipItemSchema,
} from "@/lib/validations/payroll";

async function recalculatePeriodInTx(
  tx: Prisma.TransactionClient,
  companyId: string,
  period: { id: string; startDate: string; endDate: string }
) {
  const [rule, employees, attendances, existingPayslips] = await Promise.all([
    tx.payrollRule.findUnique({
      where: { companyId },
      select: {
        latePenaltyType: true,
        latePenaltyAmount: true,
        overtimeRatePerHour: true,
      },
    }),
    tx.user.findMany({
      where: {
        companyId,
        role: ROLE.EMPLOYEE,
        OR: [
          { isActive: true },
          {
            attendances: {
              some: {
                companyId,
                workDate: { gte: period.startDate, lte: period.endDate },
              },
            },
          },
          {
            payslips: {
              some: {
                companyId,
                payrollPeriodId: period.id,
              },
            },
          },
        ],
      },
      select: {
        id: true,
        salaryType: true,
        baseSalary: true,
        dailyAllowance: true,
      },
    }),
    tx.attendance.findMany({
      where: {
        companyId,
        workDate: { gte: period.startDate, lte: period.endDate },
      },
      select: {
        userId: true,
        lateMinutes: true,
        overtimeMinutes: true,
        overtimeStatus: true,
      },
    }),
    tx.payslip.findMany({
      where: {
        companyId,
        payrollPeriodId: period.id,
      },
      select: {
        userId: true,
        items: {
          select: {
            type: true,
            amount: true,
          },
        },
      },
    }),
  ]);

  const effectiveRule = {
    latePenaltyType: (rule?.latePenaltyType ??
      LATE_PENALTY_TYPE.FLAT_PER_EVENT) as LatePenaltyType,
    latePenaltyAmount: rule?.latePenaltyAmount ?? 0,
    overtimeRatePerHour: rule?.overtimeRatePerHour ?? 0,
  };

  const attendancesByUser = new Map<
    string,
    Array<{ lateMinutes: number; overtimeMinutes: number; overtimeStatus: string }>
  >();
  for (const att of attendances) {
    const list = attendancesByUser.get(att.userId) ?? [];
    list.push({
      lateMinutes: att.lateMinutes,
      overtimeMinutes: att.overtimeMinutes,
      overtimeStatus: att.overtimeStatus,
    });
    attendancesByUser.set(att.userId, list);
  }

  const itemsByUser = new Map<
    string,
    Array<{ type: PayslipItemType; amount: number }>
  >();
  for (const slip of existingPayslips) {
    itemsByUser.set(
      slip.userId,
      slip.items.map((item) => ({
        type: item.type as PayslipItemType,
        amount: item.amount,
      }))
    );
  }

  for (const emp of employees) {
    const calc = calculatePayslip({
      salaryType: emp.salaryType as SalaryType,
      baseSalary: emp.baseSalary,
      dailyAllowance: emp.dailyAllowance,
      rule: effectiveRule,
      attendances: attendancesByUser.get(emp.id) ?? [],
      items: itemsByUser.get(emp.id) ?? [],
    });

    await tx.payslip.upsert({
      where: {
        payrollPeriodId_userId: {
          payrollPeriodId: period.id,
          userId: emp.id,
        },
      },
      create: {
        companyId,
        payrollPeriodId: period.id,
        userId: emp.id,
        totalPresentDays: calc.totalPresentDays,
        basePay: calc.basePay,
        totalAllowance: calc.totalAllowance,
        totalOvertimePay: calc.totalOvertimePay,
        totalLateDeduction: calc.totalLateDeduction,
        manualAdjustment: calc.manualAdjustment,
        netPay: calc.netPay,
      },
      update: {
        totalPresentDays: calc.totalPresentDays,
        basePay: calc.basePay,
        totalAllowance: calc.totalAllowance,
        totalOvertimePay: calc.totalOvertimePay,
        totalLateDeduction: calc.totalLateDeduction,
        manualAdjustment: calc.manualAdjustment,
        netPay: calc.netPay,
      },
    });
  }
}

async function recomputePayslipAdjustmentInTx(
  tx: Prisma.TransactionClient,
  payslipId: string,
  companyId: string
) {
  const payslip = await tx.payslip.findFirst({
    where: { id: payslipId, companyId },
    select: {
      id: true,
      basePay: true,
      totalAllowance: true,
      totalOvertimePay: true,
      totalLateDeduction: true,
      items: {
        select: { type: true, amount: true },
      },
    },
  });

  if (!payslip) return;

  let manualEarnings = 0;
  let manualDeductions = 0;
  for (const item of payslip.items) {
    if (item.type === PAYSLIP_ITEM_TYPE.EARNING) {
      manualEarnings += item.amount;
    } else if (item.type === PAYSLIP_ITEM_TYPE.DEDUCTION) {
      manualDeductions += item.amount;
    }
  }

  const manualAdjustment = manualEarnings - manualDeductions;
  const netPay =
    payslip.basePay +
    payslip.totalAllowance +
    payslip.totalOvertimePay +
    manualAdjustment -
    payslip.totalLateDeduction;

  await tx.payslip.updateMany({
    where: { id: payslip.id, companyId },
    data: { manualAdjustment, netPay },
  });
}

export async function createPeriod(
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = createPeriodSchema.safeParse({
    name: formData.get("name"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali data periode payroll.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const period = await prisma.payrollPeriod.create({
      data: {
        companyId: ctx.companyId,
        name: parsed.data.name,
        startDate: parsed.data.startDate,
        endDate: parsed.data.endDate,
        status: PERIOD_STATUS.DRAFT,
      },
      select: { id: true },
    });

    revalidatePath("/dashboard/payroll");
    return {
      ok: true,
      message: "Periode payroll berhasil dibuat.",
      data: { id: period.id },
    };
  } catch (error) {
    console.error("Gagal membuat periode payroll:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function updatePeriod(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }

  const parsed = updatePeriodSchema.safeParse({
    periodId: formData.get("periodId"),
    name: formData.get("name"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali data periode payroll.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const existing = await prisma.payrollPeriod.findFirst({
      where: {
        id: parsed.data.periodId,
        companyId: ctx.companyId,
      },
      select: { id: true, status: true },
    });

    if (!existing) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    if (existing.status !== PERIOD_STATUS.DRAFT) {
      return {
        ok: false,
        message: "Periode sudah final dan tidak dapat diubah.",
      };
    }

    await prisma.payrollPeriod.updateMany({
      where: {
        id: existing.id,
        companyId: ctx.companyId,
        status: PERIOD_STATUS.DRAFT,
      },
      data: {
        name: parsed.data.name,
        startDate: parsed.data.startDate,
        endDate: parsed.data.endDate,
      },
    });

    revalidatePath("/dashboard/payroll");
    revalidatePath(`/dashboard/payroll/${existing.id}`);
    return { ok: true, message: "Periode payroll berhasil diperbarui." };
  } catch (error) {
    console.error("Gagal mengubah periode payroll:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function calculatePayroll(periodId: string): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }
  const companyId = ctx.companyId;

  const parsed = periodIdSchema.safeParse({ periodId });
  if (!parsed.success) {
    return { ok: false, message: "ID periode tidak valid." };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const period = await tx.payrollPeriod.findFirst({
        where: {
          id: parsed.data.periodId,
          companyId,
        },
        select: {
          id: true,
          startDate: true,
          endDate: true,
          status: true,
        },
      });

      if (!period) {
        return { ok: false as const, message: "Data tidak ditemukan." };
      }

      if (period.status !== PERIOD_STATUS.DRAFT) {
        return {
          ok: false as const,
          message: "Periode sudah final dan tidak dapat dihitung ulang.",
        };
      }

      await recalculatePeriodInTx(tx, companyId, period);
      return { ok: true as const };
    });

    if (!result.ok) {
      return result;
    }

    revalidatePath("/dashboard/payroll");
    revalidatePath(`/dashboard/payroll/${parsed.data.periodId}`);
    return { ok: true, message: "Perhitungan payroll berhasil diperbarui." };
  } catch (error) {
    console.error("Gagal menghitung payroll:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function addPayslipItem(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }
  const companyId = ctx.companyId;

  const parsed = addPayslipItemSchema.safeParse({
    payslipId: formData.get("payslipId"),
    label: formData.get("label"),
    type: formData.get("type"),
    amount: formData.get("amount"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali komponen manual.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const payslip = await tx.payslip.findFirst({
        where: {
          id: parsed.data.payslipId,
          companyId,
        },
        select: {
          id: true,
          payrollPeriodId: true,
          payrollPeriod: { select: { status: true } },
        },
      });

      if (!payslip) {
        return { ok: false as const, message: "Data tidak ditemukan." };
      }

      if (payslip.payrollPeriod.status !== PERIOD_STATUS.DRAFT) {
        return {
          ok: false as const,
          message: "Periode sudah final dan tidak dapat diubah.",
        };
      }

      await tx.payslipItem.create({
        data: {
          payslipId: payslip.id,
          label: parsed.data.label,
          type: parsed.data.type,
          amount: parsed.data.amount,
        },
      });

      await recomputePayslipAdjustmentInTx(tx, payslip.id, companyId);
      return { ok: true as const, periodId: payslip.payrollPeriodId };
    });

    if (!result.ok) {
      return result;
    }

    revalidatePath(`/dashboard/payroll/${result.periodId}`);
    return { ok: true, message: "Komponen manual berhasil ditambahkan." };
  } catch (error) {
    console.error("Gagal menambah komponen manual:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function updatePayslipItem(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }
  const companyId = ctx.companyId;

  const parsed = updatePayslipItemSchema.safeParse({
    itemId: formData.get("itemId"),
    label: formData.get("label"),
    type: formData.get("type"),
    amount: formData.get("amount"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali komponen manual.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const item = await tx.payslipItem.findFirst({
        where: {
          id: parsed.data.itemId,
          payslip: { companyId },
        },
        select: {
          id: true,
          payslipId: true,
          payslip: {
            select: {
              payrollPeriodId: true,
              payrollPeriod: { select: { status: true } },
            },
          },
        },
      });

      if (!item) {
        return { ok: false as const, message: "Data tidak ditemukan." };
      }

      if (item.payslip.payrollPeriod.status !== PERIOD_STATUS.DRAFT) {
        return {
          ok: false as const,
          message: "Periode sudah final dan tidak dapat diubah.",
        };
      }

      await tx.payslipItem.updateMany({
        where: {
          id: item.id,
          payslip: { companyId },
        },
        data: {
          label: parsed.data.label,
          type: parsed.data.type,
          amount: parsed.data.amount,
        },
      });

      await recomputePayslipAdjustmentInTx(tx, item.payslipId, companyId);
      return { ok: true as const, periodId: item.payslip.payrollPeriodId };
    });

    if (!result.ok) {
      return result;
    }

    revalidatePath(`/dashboard/payroll/${result.periodId}`);
    return { ok: true, message: "Komponen manual berhasil diperbarui." };
  } catch (error) {
    console.error("Gagal mengubah komponen manual:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function deletePayslipItem(itemId: string): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }
  const companyId = ctx.companyId;

  const parsed = deletePayslipItemSchema.safeParse({ itemId });
  if (!parsed.success) {
    return { ok: false, message: "ID komponen tidak valid." };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const item = await tx.payslipItem.findFirst({
        where: {
          id: parsed.data.itemId,
          payslip: { companyId },
        },
        select: {
          id: true,
          payslipId: true,
          payslip: {
            select: {
              payrollPeriodId: true,
              payrollPeriod: { select: { status: true } },
            },
          },
        },
      });

      if (!item) {
        return { ok: false as const, message: "Data tidak ditemukan." };
      }

      if (item.payslip.payrollPeriod.status !== PERIOD_STATUS.DRAFT) {
        return {
          ok: false as const,
          message: "Periode sudah final dan tidak dapat diubah.",
        };
      }

      await tx.payslipItem.deleteMany({
        where: {
          id: item.id,
          payslip: { companyId },
        },
      });

      await recomputePayslipAdjustmentInTx(tx, item.payslipId, companyId);
      return { ok: true as const, periodId: item.payslip.payrollPeriodId };
    });

    if (!result.ok) {
      return result;
    }

    revalidatePath(`/dashboard/payroll/${result.periodId}`);
    return { ok: true, message: "Komponen manual berhasil dihapus." };
  } catch (error) {
    console.error("Gagal menghapus komponen manual:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

export async function finalizePeriod(periodId: string): Promise<ActionResult> {
  const ctx = await requireRole([ROLE.OWNER]);
  if (!ctx.companyId) {
    return { ok: false, message: "Sesi tidak valid." };
  }
  const companyId = ctx.companyId;

  const parsed = periodIdSchema.safeParse({ periodId });
  if (!parsed.success) {
    return { ok: false, message: "ID periode tidak valid." };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const period = await tx.payrollPeriod.findFirst({
        where: {
          id: parsed.data.periodId,
          companyId,
        },
        select: {
          id: true,
          startDate: true,
          endDate: true,
          status: true,
          _count: { select: { payslips: true } },
        },
      });

      if (!period) {
        return { ok: false as const, message: "Data tidak ditemukan." };
      }

      if (period.status !== PERIOD_STATUS.DRAFT) {
        return {
          ok: false as const,
          message: "Periode sudah difinalisasi sebelumnya.",
        };
      }

      if (period._count.payslips === 0) {
        return {
          ok: false as const,
          message: "Hitung payroll terlebih dahulu.",
        };
      }

      await recalculatePeriodInTx(tx, companyId, period);

      await tx.payrollPeriod.updateMany({
        where: {
          id: period.id,
          companyId,
          status: PERIOD_STATUS.DRAFT,
        },
        data: { status: PERIOD_STATUS.FINALIZED },
      });

      return { ok: true as const };
    });

    if (!result.ok) {
      return result;
    }

    revalidatePath("/dashboard/payroll");
    revalidatePath(`/dashboard/payroll/${parsed.data.periodId}`);
    revalidatePath("/dashboard/lembur");
    return {
      ok: true,
      message: "Periode payroll berhasil difinalisasi dan slip gaji terkunci.",
    };
  } catch (error) {
    console.error("Gagal memfinalisasi periode payroll:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }
}

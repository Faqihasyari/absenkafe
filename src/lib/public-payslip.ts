import { z } from "zod";
import {
  PAYSLIP_ITEM_TYPE,
  PERIOD_STATUS,
  type PayslipItemType,
  type SalaryType,
} from "@/lib/constants";
import { prisma } from "@/lib/prisma";

const publicSlipTokenSchema = z.string().uuid();

export function isValidPublicSlipToken(token: string): boolean {
  return publicSlipTokenSchema.safeParse(token.trim()).success;
}

export interface PublicPayslipData {
  publicToken: string;
  companyName: string;
  periodName: string;
  startDate: string;
  endDate: string;
  employeeName: string;
  salaryType: SalaryType;
  totalPresentDays: number;
  basePay: number;
  totalAllowance: number;
  totalOvertimePay: number;
  totalLateDeduction: number;
  manualAdjustment: number;
  netPay: number;
  earningItems: Array<{ id: string; label: string; amount: number }>;
  deductionItems: Array<{ id: string; label: string; amount: number }>;
}

/**
 * Mengambil data slip gaji publik berdasarkan token. Hanya slip dari periode FINALIZED yang dikembalikan.
 * Sengaja tidak memilih companyId, userId, email, atau nomor telepon.
 */
export async function getFinalizedPayslipByToken(
  token: string
): Promise<PublicPayslipData | null> {
  const cleanToken = token.trim();
  if (!isValidPublicSlipToken(cleanToken)) return null;

  const slip = await prisma.payslip.findFirst({
    where: {
      publicToken: cleanToken,
      payrollPeriod: {
        status: PERIOD_STATUS.FINALIZED,
      },
    },
    select: {
      publicToken: true,
      totalPresentDays: true,
      basePay: true,
      totalAllowance: true,
      totalOvertimePay: true,
      totalLateDeduction: true,
      manualAdjustment: true,
      netPay: true,
      company: {
        select: { name: true },
      },
      payrollPeriod: {
        select: { name: true, startDate: true, endDate: true },
      },
      user: {
        select: { name: true, salaryType: true },
      },
      items: {
        orderBy: { id: "asc" },
        select: { id: true, label: true, type: true, amount: true },
      },
    },
  });

  if (!slip) return null;

  const earningItems: Array<{ id: string; label: string; amount: number }> =
    [];
  const deductionItems: Array<{ id: string; label: string; amount: number }> =
    [];

  for (const item of slip.items) {
    if ((item.type as PayslipItemType) === PAYSLIP_ITEM_TYPE.EARNING) {
      earningItems.push({ id: item.id, label: item.label, amount: item.amount });
    } else if (
      (item.type as PayslipItemType) === PAYSLIP_ITEM_TYPE.DEDUCTION
    ) {
      deductionItems.push({
        id: item.id,
        label: item.label,
        amount: item.amount,
      });
    }
  }

  return {
    publicToken: slip.publicToken,
    companyName: slip.company.name,
    periodName: slip.payrollPeriod.name,
    startDate: slip.payrollPeriod.startDate,
    endDate: slip.payrollPeriod.endDate,
    employeeName: slip.user.name,
    salaryType: slip.user.salaryType as SalaryType,
    totalPresentDays: slip.totalPresentDays,
    basePay: slip.basePay,
    totalAllowance: slip.totalAllowance,
    totalOvertimePay: slip.totalOvertimePay,
    totalLateDeduction: slip.totalLateDeduction,
    manualAdjustment: slip.manualAdjustment,
    netPay: slip.netPay,
    earningItems,
    deductionItems,
  };
}

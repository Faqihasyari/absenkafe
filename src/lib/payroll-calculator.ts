import {
  LATE_PENALTY_TYPE,
  OVERTIME_STATUS,
  PAYSLIP_ITEM_TYPE,
  SALARY_TYPE,
  type LatePenaltyType,
  type PayslipItemType,
  type SalaryType,
} from "@/lib/constants";
import { combineWib, diffMinutes } from "@/lib/date";

export function calculateAttendanceLate(input: {
  clockInAt: Date;
  workDate: string;
  shiftStartTime: string;
  lateGraceMinutes: number;
}): { lateMinutes: number } {
  const scheduledStart = combineWib(input.workDate, input.shiftStartTime, 0);
  const rawLate = diffMinutes(input.clockInAt, scheduledStart);
  const lateMinutes = rawLate <= input.lateGraceMinutes ? 0 : rawLate;
  return { lateMinutes };
}

export function calculateAttendanceOvertime(input: {
  clockOutAt: Date;
  workDate: string;
  shiftEndTime: string;
  isOvernight: boolean;
  overtimeMinMinutes: number;
}): {
  overtimeMinutes: number;
  overtimeStatus: typeof OVERTIME_STATUS.NONE | typeof OVERTIME_STATUS.PENDING;
} {
  const scheduledEnd = combineWib(
    input.workDate,
    input.shiftEndTime,
    input.isOvernight ? 1 : 0
  );

  if (input.clockOutAt.getTime() <= scheduledEnd.getTime()) {
    return { overtimeMinutes: 0, overtimeStatus: OVERTIME_STATUS.NONE };
  }

  const overtimeRaw = diffMinutes(input.clockOutAt, scheduledEnd);
  if (overtimeRaw > 0 && overtimeRaw >= input.overtimeMinMinutes) {
    return {
      overtimeMinutes: overtimeRaw,
      overtimeStatus: OVERTIME_STATUS.PENDING,
    };
  }

  return { overtimeMinutes: 0, overtimeStatus: OVERTIME_STATUS.NONE };
}

export function calculateOvertimePay(
  overtimeMinutes: number,
  overtimeRatePerHour: number
): number {
  if (overtimeMinutes <= 0 || overtimeRatePerHour <= 0) return 0;
  return Math.floor((overtimeMinutes * overtimeRatePerHour) / 60);
}

export interface CalculatePayslipInput {
  salaryType: SalaryType;
  baseSalary: number;
  dailyAllowance: number;
  rule: {
    latePenaltyType: LatePenaltyType;
    latePenaltyAmount: number;
    overtimeRatePerHour: number;
  };
  attendances: Array<{
    lateMinutes: number;
    overtimeMinutes: number;
    overtimeStatus: string;
  }>;
  items: Array<{
    type: PayslipItemType;
    amount: number;
  }>;
}

export interface CalculatePayslipResult {
  totalPresentDays: number;
  basePay: number;
  totalAllowance: number;
  totalOvertimePay: number;
  totalLateDeduction: number;
  totalManualEarnings: number;
  totalManualDeductions: number;
  manualAdjustment: number;
  netPay: number;
}

export function calculatePayslip(
  input: CalculatePayslipInput
): CalculatePayslipResult {
  const totalPresentDays = input.attendances.length;
  const basePay =
    input.salaryType === SALARY_TYPE.DAILY
      ? totalPresentDays * input.baseSalary
      : input.baseSalary;

  const totalAllowance = totalPresentDays * input.dailyAllowance;

  let totalLateDeduction = 0;
  if (input.rule.latePenaltyType === LATE_PENALTY_TYPE.FLAT_PER_EVENT) {
    const lateEvents = input.attendances.filter(
      (att) => att.lateMinutes > 0
    ).length;
    totalLateDeduction = lateEvents * input.rule.latePenaltyAmount;
  } else {
    const totalLateMinutes = input.attendances.reduce(
      (sum, att) => sum + Math.max(0, att.lateMinutes),
      0
    );
    totalLateDeduction = totalLateMinutes * input.rule.latePenaltyAmount;
  }

  const totalOvertimePay = input.attendances.reduce((sum, att) => {
    if (att.overtimeStatus !== OVERTIME_STATUS.APPROVED) return sum;
    return (
      sum +
      calculateOvertimePay(att.overtimeMinutes, input.rule.overtimeRatePerHour)
    );
  }, 0);

  let totalManualEarnings = 0;
  let totalManualDeductions = 0;
  for (const item of input.items) {
    if (item.type === PAYSLIP_ITEM_TYPE.EARNING) {
      totalManualEarnings += item.amount;
    } else if (item.type === PAYSLIP_ITEM_TYPE.DEDUCTION) {
      totalManualDeductions += item.amount;
    }
  }

  const manualAdjustment = totalManualEarnings - totalManualDeductions;
  const netPay =
    basePay +
    totalAllowance +
    totalOvertimePay +
    manualAdjustment -
    totalLateDeduction;

  return {
    totalPresentDays,
    basePay,
    totalAllowance,
    totalOvertimePay,
    totalLateDeduction,
    totalManualEarnings,
    totalManualDeductions,
    manualAdjustment,
    netPay,
  };
}
